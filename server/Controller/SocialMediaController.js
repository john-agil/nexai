import socialMediaModel from "../DataModel/SocialMediaModel.js";

export const socialMediaCreate = async (req, res) => {
  try {
    const { mediaLink, mediaIcon } = req.body;

    const carateData = await socialMediaModel.create({ mediaLink, mediaIcon });
    res.status(200).json({
      message: "SMTP information updated successfully",
      data: carateData,
    });
  } catch (error) {
    console.error("Error creating or updating SMTP information:", error);
    res.status(400).json({
      status: "error",
      message: "Failed to create or update SMTP information",
      error: error.message,
    });
  }
};

export const getSmtpInfo = async (req, res) => {
  try {
    const result = await socialMediaModel.findOne();

    if (!result) {
      return res.status(404).json({
        status: "error",
        message: "SMTP information not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "SMTP information retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error("Error retrieving SMTP information:", error);
    res.status(500).json({
      status: "error",
      message: "Failed to retrieve SMTP information",
      error: error.message,
    });
  }
};

export const readSocialMediaAdmin = async (req, res) => {
  try {
    const SocialMediaList = await socialMediaModel.find();

    res.status(200).json({
      status: "success",
      data: { SocialMediaList },
    });
  } catch (error) {
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const showHideSocialMedia = async (req, res) => {
  const { id, bullionData } = req.body;
  try {
    const matchId = { _id: id };

    const updateData = await socialMediaModel.updateOne(matchId, {
      $set: { active: bullionData },
    });
    if (updateData.nModified === 0) {
      return res.status(404).json({
        status: "failed",
        message: "User not found or no changes applied",
      });
    }
    res.status(200).json({ message: "Update successful" });
  } catch (error) {
    console.error("Error updating data:", error);
    res.status(500).json({
      status: "error",
      message: "An error occurred during data update",
    });
  }
};

export const getAllSocialMedia = async (req, res) => {
  try {
    const data = await socialMediaModel.find({ active: true });
    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("Error in getAllAssistantUser:", error);
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

export const deleteSocialMedia = async (req, res) => {
  const id = req.params.ticketID;
  const Query = { _id: id };
  try {
    const data = await socialMediaModel.deleteOne(Query);
    res
      .status(200)
      .json({ status: "success", message: "Delete successfully", data: data });
  } catch (error) {
    res
      .status(400)
      .json({ status: "error", message: "Not delete data", error: error });
  }
};

export const updateSocialMediaAdmin = async (req, res) => {
  const { mediaLink, mediaIcon, id } = req.body;

  try {
    const updateData = {
      mediaLink,
      mediaIcon,
    };

    const result = await socialMediaModel.updateOne({ _id: id }, updateData);

    res.status(200).json({
      status: "success",
      message: "Update attempt completed",
      result: result,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error updating social media data",
      error: error.message,
    });
  }
};

export default {
  socialMediaCreate,
  getSmtpInfo,
  readSocialMediaAdmin,
  showHideSocialMedia,
  deleteSocialMedia,
  getAllSocialMedia,
  updateSocialMediaAdmin,
};
