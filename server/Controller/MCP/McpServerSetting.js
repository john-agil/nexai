import McpServerSettingModel from "../../DataModel/MCPServerSetting/McpServerSettingModel.js";
import userModel from "../../DataModel/AuthDataModel.js";

export const GoogleServiceAccount = async (req, res) => {
  try {
    const { id, googleServiceAccount } = req.body;

    if (!id || !googleServiceAccount) {
      return res.status(400).json({
        success: false,
        message: "Both userId (id) and googleServiceAccount are required",
      });
    }

    let existingDoc = await McpServerSettingModel.findOne({ userId: id });

    let result;
    if (existingDoc) {
      existingDoc.googleServiceAccount = googleServiceAccount;
      result = await existingDoc.save();
    } else {
      result = await McpServerSettingModel.create({
        userId: id,
        googleServiceAccount,
      });
    }

    return res.status(200).json({
      success: true,
      message: existingDoc ? "Updated successfully" : "Created successfully",
      data: result,
    });
  } catch (error) {
    console.error("Error in GoogleServiceAccount:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process Google Service Account",
      error: error.message,
    });
  }
};

export const getMcpServiceAccountInfo = async (req, res) => {
  try {
    const email = req.headers.email;

    if (!email) {
      return res
        .status(400)
        .json({ error: "User email is required in headers." });
    }
    const user = await userModel.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const data = await McpServerSettingModel.findOne({
      userId: user._id.toString(),
    });

    return res.status(200).json({
      message: "Google Doc IDs fetched successfully.",
      data: data,
    });
  } catch (error) {
    console.error("Error fetching Google Doc IDs:", error);
    return res.status(500).json({
      error: "Server error while fetching Google Doc IDs.",
    });
  }
};

export default { GoogleServiceAccount, getMcpServiceAccountInfo };
