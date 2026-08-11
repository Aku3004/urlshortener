import mongoose from "mongoose";

const clickSchema = new mongoose.Schema(
  {
    url: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Url",
      required: true,
      index: true,
    },

    clickedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },

    ipAddress: {
      type: String,
      default: null,
    },

    userAgent: {
      type: String,
      default: null,
    },

    referrer: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Click = mongoose.model("Click", clickSchema);

export default Click;