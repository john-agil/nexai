import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ["user", "assistant"],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const chatSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      ref: "User",
      required: true,
    },
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    messages: [messageSchema],
    metadata: {
      sourcesUsed: [String],
      relevanceScore: Number,
    },
  },
  {
    timestamps: true,
  }
);

chatSchema.index({ userId: 1, sessionId: 1 });
chatSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2592000 });

export default mongoose.model("aiAgentChatModel", chatSchema);
