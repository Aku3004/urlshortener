import mongoose from "mongoose";

const urlSchema = new mongoose.Schema(
  {
    originalUrl: {
      type: String,
      required: true,
      trim: true,
    },

    shortCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },
  }
);

const Url = mongoose.model("Url", urlSchema);

export default Url;