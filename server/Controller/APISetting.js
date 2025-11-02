import openAiModel from "../DataModel/OpenAISettingModel.js";

export const createOpenAPI = async (req, res) => {
  const { apiKey, isActive, keyword } = req.body;

  if (!apiKey || !keyword) {
    return res
      .status(400)
      .json({ message: "API key and keyword are required." });
  }

  if (!["openai", "gemini", "deepseek"].includes(keyword)) {
    return res.status(400).json({ message: "Invalid API provider keyword." });
  }

  try {
    let settings = await openAiModel.findOne();

    if (!settings) {
      settings = new openAiModel({});
    }

    if (isActive) {
      const otherActive = ["openai", "gemini", "deepseek"].find(
        (provider) => provider !== keyword && settings[provider]?.active
      );

      if (otherActive) {
        return res.status(400).json({
          message: `(${otherActive}) API is already active. Please deactivate it first.`,
        });
      }
    }

    settings[keyword].key = apiKey;
    settings[keyword].active = isActive;

    if (!isActive) {
    }

    await settings.save();

    res.status(200).json({ message: "API settings updated successfully." });
  } catch (error) {
    console.error("Error updating API settings:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

export const getActiveAPIAdmin = async (req, res) => {
  try {
    const settings = await openAiModel.findOne();

    if (!settings) {
      return res.status(200).json({ activeProvider: null, isActive: false });
    }

    const { openai, gemini, deepseek } = settings;

    if (openai?.active) {
      return res
        .status(200)
        .json({ activeProvider: "openai", isActive: true });
    } else if (gemini?.active) {
      return res
        .status(200)
        .json({ activeProvider: "gemini", isActive: true });
    } else if (deepseek?.active) {
      return res
        .status(200)
        .json({ activeProvider: "deepseek", isActive: true });
    } else {
      return res.status(200).json({ activeProvider: null, isActive: false });
    }
  } catch (error) {
    console.error("Error checking active API:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const getOpenAPIAdmin = async (req, res) => {
  try {
    const documents = await openAiModel.find();
    if (documents.length > 0) {
      res
        .status(200)
        .json({ message: "Documents retrieved successfully", data: documents });
    } else {
      res.status(404).json({ message: "No documents found" });
    }
  } catch (error) {
    console.error("Error retrieving documents:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const updateApiStatusAdmin = async (req, res) => {
  const { isActive, keyword } = req.body;

  if (typeof isActive !== "boolean" || !keyword) {
    return res.status(400).json({ message: "Invalid request payload." });
  }

  if (!["openai", "gemini", "deepseek"].includes(keyword)) {
    return res.status(400).json({ message: "Invalid provider keyword." });
  }

  try {
    let settings = await openAiModel.findOne();

    if (!settings) {
      settings = new openAiModel({});
    }

    // If activating this provider, ensure others are deactivated
    if (isActive) {
      const otherActive = ["openai", "gemini", "deepseek"].find(
        (provider) => provider !== keyword && settings[provider]?.active
      );

      if (otherActive) {
        return res.status(400).json({
          message: `${otherActive} is already active. Please deactivate it first.`,
        });
      }
    }

    // Update only the active status
    settings[keyword].active = isActive;
    await settings.save();

    return res.status(200).json({ message: "API status updated successfully." });
  } catch (error) {
    console.error("Error updating API status:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};



export default { createOpenAPI, getOpenAPIAdmin,getActiveAPIAdmin, updateApiStatusAdmin};
