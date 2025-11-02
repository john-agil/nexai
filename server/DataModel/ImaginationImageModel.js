import mongoose from "mongoose";

const imaginationImageSchema = new mongoose.Schema(
  {
    email: { type: String, required: true },
    sender: { type: String, enum: ["user", "bot"], required: true },
    generatedImg: { type: String },
    timestamp: { type: Date, default: Date.now },
    originalImage: { type: String },
    instructionText: { type: String },
  },
  { versionKey: false }
);

const imaginationImageModel = mongoose.model(
  "imaginationImageData",
  imaginationImageSchema
);
export default imaginationImageModel;
