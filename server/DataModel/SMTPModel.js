import mongoose from "mongoose";

const smtpSchema = mongoose.Schema(
  {
    smtpHost: { type: String, default: "demo@gmail.com" },
    smtpPort: { type: Number, default: 402 },
    smtpUserName: { type: String, default: "demo@gmail.com" },
    smtpPassword: { type: String, default: "demo1234" },
    smtpSenderEmail: { type: String, default: "demo@gmail.com" },
    smtpSenderName: { type: String, default: "rondel" },
    smtpEncryption: { type: String },
  },
  { versionKey: false }
);

const smtpSchemaDataModel = mongoose.model("smtpSchemaData", smtpSchema);
export default smtpSchemaDataModel;

