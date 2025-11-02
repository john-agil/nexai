import EmailConfigModel from "../../DataModel/MCPSmartMailer/EmailConfigModel.js";
class EmailConfigController {
  static async createOrUpdateEmailConfig(req, res) {
    try {
      const {
        userId,
        smtpHost,
        smtpPort,
        senderEmail,
        senderName,
        smtpPassword,
        smtpEncryption,
      } = req.body;

      if (
        !userId ||
        !smtpHost ||
        !senderEmail ||
        !senderName ||
        !smtpPassword
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Missing required fields: userId, smtpHost, senderEmail, senderName, and smtpPassword are required",
        });
      }

      const existingConfig = await EmailConfigModel.findOne({ userId });

      if (existingConfig) {
        existingConfig.smtpHost = smtpHost;
        existingConfig.smtpPort = smtpPort || 587;
        existingConfig.senderEmail = senderEmail;
        existingConfig.senderName = senderName;
        existingConfig.smtpPassword = smtpPassword;
        existingConfig.smtpEncryption = smtpEncryption || "tls";

        const updatedConfig = await existingConfig.save();

        const responseConfig = updatedConfig.toObject();
        delete responseConfig.smtpPassword;

        return res.status(200).json({
          success: true,
          message: "Email configuration updated successfully",
          data: responseConfig,
          action: "updated",
        });
      } else {
        const newConfig = new EmailConfigModel({
          userId,
          smtpHost,
          smtpPort: smtpPort || 587,
          senderEmail,
          senderName,
          smtpPassword,
          smtpEncryption: smtpEncryption || "tls",
        });

        const savedConfig = await newConfig.save();

        const responseConfig = savedConfig.toObject();
        delete responseConfig.smtpPassword;

        return res.status(201).json({
          success: true,
          message: "Email configuration created successfully",
          data: responseConfig,
          action: "created",
        });
      }
    } catch (error) {
      console.error("Error in createOrUpdateEmailConfig:", error);

      if (error.name === "ValidationError") {
        const validationErrors = Object.values(error.errors).map(
          (err) => err.message
        );
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: validationErrors,
        });
      }

      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }

  // Get email configuration by userId
  static async getEmailConfig(req, res) {
    try {
      const { userId } = req.params;

      const config = await EmailConfigModel.findOne({ userId }).select(
        "-smtpPassword"
      );

      if (!config) {
        return res.status(404).json({
          success: false,
          message: "Email configuration not found for this user",
        });
      }

      res.status(200).json({
        success: true,
        message: "Email configuration retrieved successfully",
        data: config,
      });
    } catch (error) {
      console.error("Error in getEmailConfig:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }

}

export default EmailConfigController;
