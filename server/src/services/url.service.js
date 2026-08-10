import Url from "../models/Url.js";
import generateShortCode from "../utils/generateShortCode.js";

const createShortUrl = async (originalUrl) => {
  const shortCode = generateShortCode();

  const url = await Url.create({
    originalUrl,
    shortCode,
  });

  return url;
};

const getOriginalUrl = async (shortCode) => {
  const url = await Url.findOne({ shortCode });

  return url;
};

export {
  createShortUrl,
  getOriginalUrl,
};