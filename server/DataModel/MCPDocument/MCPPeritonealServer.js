import mongoose from "mongoose";

const googlePersonalIdSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    userEmail: {
      type: String,
    },
  
    googleDocIds: {
      type: [String],
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

const GoogleMcpPersonalDocIdModel = mongoose.model(
  "googleMcpPersonalDocId",
  googlePersonalIdSchema
);

export default GoogleMcpPersonalDocIdModel;

