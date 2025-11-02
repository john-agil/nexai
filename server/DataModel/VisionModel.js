import mongoose from "mongoose";
const vision = mongoose.Schema(
  {
    text: { type: String },
    timestamp: { type: String },
    email: { type: String },
  },
  { versionKey: false }
);
const visionModel = mongoose.model("visionData", vision);
export default visionModel;
