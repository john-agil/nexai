import mongoose from "mongoose";
const AudioToText = mongoose.Schema(
  {
    email: { type: String },
    Text: { type: String },
    createDate: { type: String, default: () => new Date().toISOString() },
  },
  { versionKey: false }
);

const audioDataModel = mongoose.model("Text", AudioToText);
export default audioDataModel;
