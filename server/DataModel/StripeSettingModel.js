import mongoose from "mongoose";
const stripeSettingMediaSchema = mongoose.Schema(
  {
    stripeClientKey: { type: String, default: "hello" },
    stripeSignature: { type: String, default: "hello" },
    stripeSecretKey: { type: String, default: "hello" },
    stripeSuccessURL: { type: String, default: "hello" },
    stripeCancelURL: { type: String, default: "hello" },
    createDate: { type: Date, default: Date.now() },
  },
  {
    versionKey: false,
  }
);
const stripeSettingMediaModel = mongoose.model(
  "stripSettingData",
  stripeSettingMediaSchema
);
export default stripeSettingMediaModel;
