import mongoose from "mongoose";
const paypalSettingMediaSchema = mongoose.Schema(
  {
    paypalClientKey: { type: String, default: "hello" },
    paypalSignature: { type: String, default: "hello" },
    paypalSecretKey: { type: String, default: "hello" },
    paypalSuccessURL: { type: String, default: "hello" },
    paypalCancelURL: { type: String, default: "hello" },
    paypalMode: { type: String, default: "hello" },
    createDate: { type: Date, default: Date.now() },
  },
  {
    versionKey: false,
  }
);
const paypalSettingMediaModel = mongoose.model(
  "paypalSettingData",
  paypalSettingMediaSchema
);
export default paypalSettingMediaModel;
