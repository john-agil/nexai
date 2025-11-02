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
    googleExcelIds: {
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
  "googleMcpExcelFile",
  googlePersonalIdSchema
);

export default GoogleMcpPersonalDocIdModel;

