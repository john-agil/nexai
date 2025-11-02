import mongoose from "mongoose";

const aiImageData = mongoose.Schema(
  {
    url: { type: String },
    email: { type: String },
    size: { type: Number },
    createDate: { type: Date, default: Date.now() },
  },
  { versionKey: false }
);
const aiImageDataModel = mongoose.model("image", aiImageData);
export default aiImageDataModel;
