import mongoose from "mongoose";
const AudioToText = mongoose.Schema(
  {
    email: { type: String },
    text: { type: String },
    createDate: { type: String, default: () => new Date().toISOString() },
  },
  { versionKey: false }
);

const audioDataModel = mongoose.model("Video", AudioToText);
export default audioDataModel;