import mongoose from "mongoose";
const optData = mongoose.Schema(
  {
    email: { type: String },
    OTP: { type: String },
    status: { type: Number, default: 0 },
    createDate: { type: Date, default: Date.now() },
  },
  { versionKey: false }
);
const OTPModel = mongoose.model("OTPInfo", optData);
export default OTPModel;
