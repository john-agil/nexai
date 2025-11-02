import mongoose from "mongoose";

const emailConfigSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
    },
    smtpHost: {
      type: String,
      required: true,
    },
    smtpPort: {
      type: Number,
      required: true,
      default: 587,
    },
    smtpPassword: {
      type: String,
      required: true,
    },
    senderEmail: {
      type: String,
      required: true,
    },
    senderName: {
      type: String,
      required: true,
    },
    smtpEncryption: {
      type: String,
      required: true,
      enum: ["tls", "ssl", "none"],
      default: "tls",
    },
  },
  {
    timestamps: true,
  }
);

const EmailConfigModel = mongoose.model("mcpEmailConfig", emailConfigSchema);

export default EmailConfigModel;
