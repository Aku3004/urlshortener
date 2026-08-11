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
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    expiresAt: {
      type: Date,
      default: null,
    },

    // Cached analytics summary
    clickCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastClickedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Same user cannot create multiple
// short URLs for the same original URL
urlSchema.index(
  { user: 1, originalUrl: 1 },
  { unique: true }
);

const Url = mongoose.model("Url", urlSchema);

export default Url;