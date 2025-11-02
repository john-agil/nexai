import SMTPModel from"../DataModel/SMTPModel.js";

export const createOrUpdateSmtpInfo = async (req, res) => {
  try {
    const updateFields = req.body;

    const updatedSmtpInfo = await SMTPModel.findOneAndUpdate(
      {}, 
      updateFields,
      { new: true, upsert: true } 
    );

    res.status(200).json({
      status: "success",
      message: "SMTP info updated successfully",
      data: updatedSmtpInfo,
    });
  } catch (error) {
    console.error("SMTP update failed:", error);
    res.status(500).json({
      status: "error",
      message: "Failed to update SMTP information",
      error: error.message,
    });
  }
};


export const getSmtpInfo = async (req, res) => {
  try {
    const result = await SMTPModel.findOne();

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

export default { createOrUpdateSmtpInfo, getSmtpInfo };
