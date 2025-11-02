import ChatbotTheme from "../DataModel/WidgetChatbotTheme.js";

export const createOrUpdateTheme = async (req, res) => {
  try {
    const {
      userId,
      domainOption,
      headerColor,
      headerText,
      footerColor,
      footerTextColor,
      bodyColor,
      poweredByText,
      userMessageBg,
      botMessageBg,
      userMessageText,
      botMessageText,
      inputBgColor,
      chatLauncherIconBg,
    } = req.body;

    let logoUrl = null;
    let chatLauncherIcon = null;

    if (req.files?.logo?.[0]) {
      logoUrl = req.files.logo[0].path;
    }
    if (req.files?.chatLauncherIcon?.[0]) {
      chatLauncherIcon = req.files.chatLauncherIcon[0].path;
    }

    const updateData = {
      domainOption,
      headerColor,
      headerText,
      footerColor,
      footerTextColor,
      bodyColor,
      poweredByText,
      userMessageBg,
      botMessageBg,
      userMessageText,
      botMessageText,
      inputBgColor,
      chatLauncherIconBg,
      chatLauncherIcon,
      logoUrl,
    };

    const updated = await ChatbotTheme.findOneAndUpdate(
      { userId },
      updateData,
      { upsert: true, new: true }
    );

    res.status(200).json(updated);
  } catch (err) {
    console.error("❌ Theme Save Error:", err.message);
    res.status(500).json({ message: "Failed to save chatbot theme" });
  }
};

export const getWidgetUserTheme = async (req, res) => {
  try {
    const { userId } = req.params;
    const theme = await ChatbotTheme.findOne({ id: userId });

    if (!theme) {
      return res.status(404).json({ message: "Theme not found" });
    }

    res.status(200).json(theme);
  } catch (err) {
    console.error("❌ Theme Fetch Error:", err.message);
    res.status(500).json({ message: "Failed to fetch theme" });
  }
};

export const getGlobalWidgetUserTheme = async (req, res) => {
  try {
    const { domain } = req.params;

    const theme = await ChatbotTheme.findOne({ domainOption: domain });

    if (!theme) {
      return res
        .status(404)
        .json({ success: false, message: "Theme not found" });
    }

    res.status(200).json({
      success: true,
      data: theme,
    });
  } catch (err) {
    console.error("❌ Theme Fetch Error:", err.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch theme",
    });
  }
};

export default {
  createOrUpdateTheme,
  getWidgetUserTheme,
  getGlobalWidgetUserTheme,
};
