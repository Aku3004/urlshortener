import {
  createShortUrl as createShortUrlService,
  getOriginalUrl,
} from "../services/url.service.js";
import isValidUrl from "../utils/isVaildUrl.js";


const createShortUrl = async (req, res) => {
  try {
    const { originalUrl } = req.body;

    if (!originalUrl) {
      return res.status(400).json({
        success: false,
        message: "Original URL is required",
      });
    }

    if (!isValidUrl(originalUrl)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid HTTP or HTTPS URL",
      });
    }

    const url = await createShortUrlService(originalUrl);

    const shortUrl = `${process.env.BASE_URL}/${url.shortCode}`;

    return res.status(201).json({
      success: true,
      data: {
        originalUrl: url.originalUrl,
        shortCode: url.shortCode,
        shortUrl,
      },
    });
  } catch (error) {
    console.error("Create short URL error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create short URL",
    });
  }
};

const redirectToOriginalUrl = async (req, res) => {
  try {
    const { shortCode } = req.params;

    const url = await getOriginalUrl(shortCode);

    if (!url) {
      return res.status(404).json({
        success: false,
        message: "Short URL not found",
      });
    }

    return res.redirect(url.originalUrl);
  } catch (error) {
    console.error("Redirect error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to redirect",
    });
  }
};

export {
  createShortUrl,
  redirectToOriginalUrl,
};