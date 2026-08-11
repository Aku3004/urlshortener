import {
  createShortUrl as createShortUrlService,
  getOriginalUrl,
  getUserUrls as getUserUrlsService,
  getUserUrlById,
  deleteUserUrl,
  recordUrlClick,
} from "../services/url.service.js";
import { deleteCache } from "../services/cache.service.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import recordClick from "../services/click.service.js";
import getUrlAnalytics from "../services/analytics.service.js";
import Url from "../models/Url.js";
import {
  getCache,
  setCache,
} from "../services/cache.service.js";
import clickQueue from "../queue/click.queue.js";
import logger from "../config/logger.js";

const createShortUrlController = asyncHandler(
  async (req, res) => {
    const { originalUrl, expiresAt } = req.body;

    const url = await createShortUrlService(
      originalUrl,
      req.user._id,
      expiresAt
    );

    const shortUrl = `${process.env.BASE_URL}/${url.shortCode}`;

    return res.status(201).json({
      success: true,
      data: {
        id: url._id,
        originalUrl: url.originalUrl,
        shortCode: url.shortCode,
        shortUrl,
        expiresAt: url.expiresAt,
      },
    });
  }
);

const redirectToOriginalUrl = asyncHandler(
  async (req, res) => {
    const { shortCode } = req.params;

    const cacheKey = `url:${shortCode}`;

    let url = null;

    // --------------------------------------------------
    // 1. Try Redis
    // --------------------------------------------------

    try {
      url = await getCache(cacheKey);

      if (url) {
        logger.info(
          { shortCode },
          "Redis cache hit"
        );
      } else {
        logger.info(
          { shortCode },
          "Redis cache miss"
        );
      }
    } catch (error) {
      logger.error(
        {
          error,
          shortCode,
        },
        "Redis cache error"
      );

      // Redis failure should NOT break the application.
      // We will continue to MongoDB.
      url = null;
    }

    // --------------------------------------------------
    // 2. Cache miss OR Redis failure → MongoDB
    // --------------------------------------------------

    if (!url) {
      url = await getOriginalUrl(shortCode);

      if (!url) {
        throw new ApiError(
          404,
          "Short URL not found"
        );
      }

      // ------------------------------------------------
      // 3. Calculate Redis TTL
      // ------------------------------------------------

      let ttl = 3600; // default: 1 hour

      if (url.expiresAt) {
        const remainingSeconds = Math.floor(
          (new Date(url.expiresAt).getTime() -
            Date.now()) /
            1000
        );

        // URL has already expired
        if (remainingSeconds <= 0) {
          throw new ApiError(
            410,
            "This short URL has expired"
          );
        }

        // Redis should never outlive MongoDB expiration
        ttl = Math.min(
          3600,
          remainingSeconds
        );
      }

      // ------------------------------------------------
      // 4. Store in Redis
      // ------------------------------------------------

      try {
        await setCache(
          cacheKey,
          url,
          ttl
        );

        logger.info(
          {
            shortCode,
            ttl,
          },
          "URL cached successfully"
        );
      } catch (error) {
        logger.error(
          {
            error,
            shortCode,
            ttl,
          },
          "Redis set cache error"
        );

        // Redis failure should not break redirect.
      }
    }

    // --------------------------------------------------
    // 5. Check expiration
    // --------------------------------------------------

    if (
      url.expiresAt &&
      new Date(url.expiresAt) <= new Date()
    ) {
      throw new ApiError(
        410,
        "This short URL has expired"
      );
    }

    // --------------------------------------------------
    // 6. Add click processing job
    // --------------------------------------------------

    await clickQueue.add(
      "process-click",
      {
        urlId: url._id.toString(),
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
        referrer: req.get("referer"),
      },
      {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 1000,
        },
      }
    );

    // --------------------------------------------------
    // 7. Redirect
    // --------------------------------------------------

    return res.redirect(url.originalUrl);
  }
);

const getUserUrls = asyncHandler(
  async (req, res) => {
    const page = Math.max(
      parseInt(req.query.page) || 1,
      1
    );

    const limit = Math.min(
      Math.max(
        parseInt(req.query.limit) || 10,
        1
      ),
      100
    );

    const skip = (page - 1) * limit;

    const [urls, totalUrls] =
      await Promise.all([
        Url.find({
          user: req.user._id,
        })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),

        Url.countDocuments({
          user: req.user._id,
        }),
      ]);

    const totalPages = Math.ceil(
      totalUrls / limit
    );

    return res.status(200).json({
      success: true,
      data: {
        urls,
        pagination: {
          page,
          limit,
          totalUrls,
          totalPages,
        },
      },
    });
  }
);

const getUserUrlByIdController =
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const url = await getUserUrlById(
      id,
      req.user._id
    );

    if (!url) {
      throw new ApiError(
        404,
        "URL not found"
      );
    }

    return res.status(200).json({
      success: true,
      data: {
        url,
      },
    });
  });

const deleteUserUrlController = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    const deletedUrl = await deleteUserUrl(
      id,
      req.user._id
    );

    if (!deletedUrl) {
      throw new ApiError(
        404,
        "URL not found"
      );
    }

    // Remove the deleted URL from Redis cache
    const cacheKey = `url:${deletedUrl.shortCode}`;

    try {
      await deleteCache(cacheKey);

      logger.info(
        {
          urlId: id,
          shortCode: deletedUrl.shortCode,
        },
        "URL removed from Redis cache"
      );
    } catch (error) {
      logger.error(
        {
          error,
          urlId: id,
          shortCode: deletedUrl.shortCode,
        },
        "Redis cache invalidation failed"
      );

      // MongoDB deletion was already successful.
      // Redis failure should not make the API request fail.
    }

    return res.status(200).json({
      success: true,
      message: "URL deleted successfully",
    });
  }
);

const getUrlAnalyticsController =
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    logger.debug(
      {
        urlId: id,
        userId: req.user._id,
      },
      "Fetching URL analytics"
    );

    const urlById = await Url.findById(id);

    logger.debug(
      {
        urlId: id,
        found: Boolean(urlById),
      },
      "URL lookup completed"
    );

    if (!urlById) {
      throw new ApiError(
        404,
        "URL does not exist"
      );
    }

    logger.debug(
      {
        urlId: id,
        ownerId: urlById.user,
        requestingUserId: req.user._id,
      },
      "Checking URL ownership"
    );

    const isOwner =
      urlById.user.toString() ===
      req.user._id.toString();

    logger.debug(
      {
        urlId: id,
        isOwner,
      },
      "URL ownership check completed"
    );

    const url = await Url.findOne({
      _id: id,
      user: req.user._id,
    });

    logger.debug(
      {
        urlId: id,
        ownershipQueryMatched: Boolean(url),
      },
      "URL ownership query completed"
    );

    if (!url) {
      throw new ApiError(
        404,
        "URL ownership mismatch"
      );
    }

    const analytics =
      await getUrlAnalytics(id);

    return res.status(200).json({
      success: true,
      data: {
        analytics: {
          ...analytics,
          lastClickedAt:
            url.lastClickedAt,
        },
      },
    });
  });

export {
  createShortUrlController,
  redirectToOriginalUrl,
  getUserUrls,
  getUserUrlByIdController,
  deleteUserUrlController,
  getUrlAnalyticsController,
};