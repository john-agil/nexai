import crypto from "crypto";
import globalWidgetSchema from "../DataModel/globalWidgetModel.js";
import pluginDownloadDataModel from "../DataModel/pluginDownloadAgent.js";

const WIDGET_SECRET = process.env.WIDGET_SECRET || "default_secret";

const hashDomain = (domain) => {
  return crypto
    .createHmac("sha256", WIDGET_SECRET)
    .update(domain)
    .digest("hex");
};

export const getChatHistory = async (req, res) => {
  try {
    const { domain } = req.query;

    if (!domain) {
      return res.status(400).json({
        success: false,
        message: "Domain is required",
      });
    }

    const hashed = hashDomain(domain);

    const isAllowed = await pluginDownloadDataModel.findOne({
      agentTrainedData: {
        $elemMatch: { hasDomain: hashed },
      },
    });

    if (!isAllowed) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized domain",
      });
    }

    const chat = await globalWidgetSchema.findOne({ domain });

    if (!chat) {
      return res.status(200).json({
        success: true,
        data: {
          domain,
          messages: [],
          createdAt: new Date(),
        },
      });
    }

    res.status(200).json({
      success: true,
      data: {
        _id: chat._id,
        domain: chat.domain,
        messages: chat.messages,
        createdAt: chat.createdAt,
        updatedAt: chat.updatedAt,
      },
    });
  } catch (error) {
    console.error("❌ Error fetching chat history:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch chat history",
    });
  }
};

export default { getChatHistory };
