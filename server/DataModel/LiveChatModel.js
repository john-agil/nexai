import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ["user", "bot", "admin"],
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
  },
  { _id: false, timestamps: true }
);

const liveChatSchema = new mongoose.Schema(
  {
    userEmail: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Template",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("LiveChat", liveChatSchema);
