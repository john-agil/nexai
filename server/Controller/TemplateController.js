import templateModel from "../DataModel/templateModel.js";

export const createTemplate = async (req, res) => {
  const {
    templateIcon,
    templateName,
    title,
    category,
    packageType,
    promptDescription,
    brandIcon,
  } = req.body;

  try {
    const packageData = await templateModel.create({
      templateIcon,
      templateName,
      title,
      category,
      packageType,
      promptDescription,
      brandIcon,
    });
    res.status(200).json({ status: "success", data: packageData });
  } catch (error) {
    res
      .status(500)
      .json({ status: "failed", message: "An error occurred", error: error });
    console.log(error);
  }
};

export const updateTemplateData = async (req, res) => {
  try {
    const {
      id,
      templateIcon,
      templateName,
      title,
      category,
      packageType,
      promptDescription,
      brandIcon,
    } = req.body;

    const updateTemplateData = {
      id: id,
      templateIcon: templateIcon,
      templateName: templateName,
      title: title,
      category: category,
      packageType: packageType,
      promptDescription: promptDescription,
      brandIcon: brandIcon,
    };
    const data = await templateModel.findByIdAndUpdate(id, updateTemplateData, {
      new: true,
    });
    res.status(200).json({ message: "success", data: data });
  } catch (error) {
    console.error("Error updating blog post:", error);
    res.status(400).json({
      status: "error",
      message: "Failed to update data",
      error: error,
    });
  }
};
export const templateListAdmin = async (req, res) => {
  try {
    const templates = await templateModel.find();

    res.status(200).json({
      status: "success",
      data: templates,
    });
  } catch (error) {
    console.error("Error fetching templates:", error.message);
    res.status(500).json({
      status: "failed",
      message: error.message,
    });
  }
};

export const showHideTemplate = async (req, res) => {
  const { id, bullionData } = req.body;
  try {
    const matchId = { _id: id };

    const updateData = await templateModel.updateOne(matchId, {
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
export const deleteTemplate = async (req, res) => {
  const id = req.params.id;
  const Query = { _id: id };
  try {
    const data = await templateModel.deleteOne(Query);
    res
      .status(200)
      .json({ status: "success", message: "Delete successfully", data: data });
  } catch (error) {
    res
      .status(400)
      .json({ status: "error", message: "Not delete data", error: error });
  }
};

export default {
  createTemplate,
  templateListAdmin,
  showHideTemplate,
  updateTemplateData,
  deleteTemplate,
};
