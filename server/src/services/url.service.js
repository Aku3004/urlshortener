import Url from "../models/Url.js";
import generateShortCode from "../utils/generateShortCode.js";
import isValidExpirationDate from "../utils/isValidExpirationDate.js";
import ApiError from "../utils/ApiError.js";

const createShortUrl = async (
  originalUrl,
  userId,
  expiresAt = null
) => {
  // Validate expiration business rule
  if (expiresAt && !isValidExpirationDate(expiresAt)) {
    throw new ApiError(
      400,
      "Expiration date must be a valid future date"
    );
  }

  const existingUrl = await Url.findOne({
    originalUrl,
    user: userId,
  });

  if (existingUrl) {
    const isExpired =
      existingUrl.expiresAt &&
      existingUrl.expiresAt <= new Date();

    if (!isExpired) {
      return existingUrl;
    }
  }

  const shortCode = generateShortCode();

  const url = await Url.create({
    originalUrl,
    shortCode,
    user: userId,
    expiresAt,
  });

  return url;
};

const getOriginalUrl = async (shortCode) => {
  const url = await Url.findOne({ shortCode });

  return url;
};


const getUserUrls = async (userId) => {
  const urls = await Url.find({
    user: userId,
  })
    .select("-user")
    .sort({ createdAt: -1 });

  return urls;
};

const getUserUrlById = async (urlId, userId) => {
  const url = await Url.findOne({
    _id: urlId,
    user: userId,
  }).select("-user");

  return url;
};

const deleteUserUrl = async (urlId, userId) => {
  const deletedUrl = await Url.findOneAndDelete({
    _id: urlId,
    user: userId,
  });

  return deletedUrl;
};



const recordUrlClick = async (urlId) => {
  const updatedUrl = await Url.findByIdAndUpdate(
    urlId,
    {
      $inc: {
        clickCount: 1,
      },
      $set: {
        lastClickedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    }
  );

  return updatedUrl;
};

export {
  createShortUrl,
  getOriginalUrl,
  getUserUrls,
  getUserUrlById,
  deleteUserUrl,
  recordUrlClick,
};