import mongoose from "mongoose";

const socialMediaSchema = mongoose.Schema(
  {
    mediaLink: { type: String },
    mediaIcon: { type: String },
    active: { type: String, default: false },
    createDate: { type: Date, default: Date.now() },
  },
  {
    versionKey: false,
  }
);
const socialMediaModel = mongoose.model("socialMedia", socialMediaSchema);
export default socialMediaModel;
