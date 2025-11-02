import mongoose from "mongoose";

const vectorDataSchema = new mongoose.Schema({
  content: {
    type: String,
    required: true,
  },
  embedding: {
    type: [Number],
    required: true,
  },
  metadata: {
    source: String,
    chunkIndex: Number,
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
});

const announcementSchema = new mongoose.Schema(
  {
    AnnouncementTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    AnnouncementStatus: {
      type: Boolean,
      default: true,
    },
    fileMetadata: {
      originalName: String,
      mimeType: String,
      size: Number,
      path: String,
    },
    vectorData: [vectorDataSchema],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

announcementSchema.index({ "vectorData.embedding": 1 });

export default mongoose.model("Announcement", announcementSchema);