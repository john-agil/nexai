import BlogAutomationModel from "../DataModel/blogAutomationPlugin.js";
import userModel from "../DataModel/AuthDataModel.js";

export const activateBlogPlugin = async (req, res) => {
  try {
    const { secretKey, domainName, selectedPlatform, activatedAt, email } =
      req.body;
    let user = await userModel.findOne({ email });

    if (!user) {
      return res.status(400).json({ error: "Not Found user Email" });
    }
    if (!secretKey || !domainName || !selectedPlatform || !activatedAt) {
      return res.status(400).json({ error: "All fields are required." });
    }
    const newActivation = new BlogAutomationModel({
      secretKey,
      domainName,
      selectedPlatform,
      activatedAt,
      pluginCreator: user.email,
    });

    await newActivation.save();

    return res.status(201).json({
      message: "Plugin activated successfully.",
      activationId: newActivation._id,
    });
  } catch (error) {
    console.error("Activation error:", error);
    return res
      .status(500)
      .json({ error: "Server error. Could not activate plugin." });
  }
};

export default { activateBlogPlugin };
