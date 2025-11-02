import packageModel from "../DataModel/packageModel.js";

export const getPackageListAdmin = async (req, res) => {
  try {
    const data = await packageModel.find();
    const monthlyData = data.filter(
      (item) => item.packageDuration === "Monthly"
    );
    const yearlyData = data.filter((item) => item.packageDuration === "Yearly");
    const lifeTimeData = data.filter(
      (item) => item.packageDuration === "Life-Time"
    );

    res.status(200).json({
      status: "success",
      data: {
        plans: data,
        monthlyData,
        yearlyData,
        lifeTimeData,
        totalPackage: data.length,
      },
    });
  } catch (error) {
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const showHidePackage = async (req, res) => {
  const { id, active } = req.body;
  try {
    const matchId = { _id: id };
    const updateData = await packageModel.updateOne(matchId, {
      $set: { active },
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

export const createPackage = async (req, res) => {
  try {
    const {
      title,
      premiumAssistant,
      packageType,
      packageDuration,
      packageCurrency,
      price,
      textToImageLimit,
      imageLimit,
      imageCaptionLimit,
      aiChatLimit,
      imageToAudioLimit,
      scratchToCodeLimit,
      grammarCheckingLimit,
      textToParaphraserLimit,
      aiChatAssistantLimit,
      aiTemplateLimit,
      ttsAudioLimit,
      videoToTextLimit,
      aiVisionLimit,
      webScriptingLimit,
      aiRewriterLimit,
      speechToTextLimit,
      aiVoiceoverLimit,
      aiCodeGenerateLimit,
      aiMcpSmartMailerLimit,
      personalDataAnalyzeLimit,
      vipAssistant,
      createdBy,
    } = req.body;

    // Check if package with same title already exists
    const existingPackage = await packageModel.findOne({
      title: title.trim(),
    });

    if (existingPackage) {
      return res.status(400).json({
        success: false,
        message: "Package with this title already exists",
      });
    }

    // Create new package
    const newPackage = new packageModel({
      title: title.trim(),
      premiumAssistant: premiumAssistant || [],
      vipAssistant: vipAssistant || [],
      packageType,
      packageDuration,
      packageCurrency,
      price: parseFloat(price),
      textToImageLimit: parseInt(textToImageLimit) || 0,
      imageLimit: parseInt(imageLimit) || 0,
      imageCaptionLimit: parseInt(imageCaptionLimit) || 0,
      aiChatLimit: parseInt(aiChatLimit) || 0,
      imageToAudioLimit: parseInt(imageToAudioLimit) || 0,
      scratchToCodeLimit: parseInt(scratchToCodeLimit) || 0,
      grammarCheckingLimit: parseInt(grammarCheckingLimit) || 0,
      textToParaphraserLimit: parseInt(textToParaphraserLimit) || 0,
      aiChatAssistantLimit: parseInt(aiChatAssistantLimit) || 0,
      aiTemplateLimit: parseInt(aiTemplateLimit) || 0,
      ttsAudioLimit: parseInt(ttsAudioLimit) || 0,
      videoToTextLimit: parseInt(videoToTextLimit) || 0,
      aiVisionLimit: parseInt(aiVisionLimit) || 0,
      webScriptingLimit: parseInt(webScriptingLimit) || 0,
      aiRewriterLimit: parseInt(aiRewriterLimit) || 0,
      speechToTextLimit: parseInt(speechToTextLimit) || 0,
      aiVoiceoverLimit: parseInt(aiVoiceoverLimit) || 0,
      aiCodeGenerateLimit: parseInt(aiCodeGenerateLimit) || 0,
      aiMcpSmartMailerLimit: parseInt(aiMcpSmartMailerLimit) || 0,
      personalDataAnalyzeLimit: parseInt(personalDataAnalyzeLimit) || 0,
      createdBy: createdBy || req.user?.id,
    });

    const savedPackage = await newPackage.save();

    res.status(201).json({
      success: true,
      message: "Package created successfully",
      data: savedPackage,
    });
  } catch (error) {
    console.error("Error creating package:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

//Get All Packages
export const getAllPackages = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      packageType,
      packageDuration,
      active,
      search,
    } = req.query;

    // Build query
    const query = { isDeleted: false };

    if (packageType) query.packageType = packageType;
    if (packageDuration) query.packageDuration = packageDuration;
    if (active !== undefined) query.active = active === "true";
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { packageType: { $regex: search, $options: "i" } },
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query with population
    const packages = await packageModel
      .find(query)
      .populate(
        "premiumAssistant",
        "assistantName assistantIcon assistantCategory"
      )
      .populate("vipAssistant", "assistantName assistantIcon assistantCategory")
      .sort({ createDate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const totalCount = await packageModel.countDocuments(query);

    res.status(200).json({
      success: true,
      data: packages,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalItems: totalCount,
        itemsPerPage: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching packages:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

// Update Package
export const updatePackage = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Check if package exists
    const existingPackage = await packageModel.findById(id);
    if (!existingPackage) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    // Check for duplicate title
    if (updateData.title) {
      const duplicate = await packageModel.findOne({
        title: updateData.title.trim(),
        _id: { $ne: id },
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: "Package with this title already exists",
        });
      }
    }

    // Convert numeric fields
    const limitFields = [
      "textToImageLimit",
      "imageLimit",
      "imageCaptionLimit",
      "aiChatLimit",
      "imageToAudioLimit",
      "scratchToCodeLimit",
      "grammarCheckingLimit",
      "textToParaphraserLimit",
      "aiChatAssistantLimit",
      "aiTemplateLimit",
      "ttsAudioLimit",
      "videoToTextLimit",
      "aiVisionLimit",
      "webScriptingLimit",
      "aiRewriterLimit",
      "speechToTextLimit",
      "aiVoiceoverLimit",
      "aiCodeGenerateLimit",
      "aiMcpSmartMailerLimit",
      "personalDataAnalyzeLimit",

    ];

    limitFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        updateData[field] = parseInt(updateData[field]) || 0;
      }
    });

    if (updateData.price !== undefined) {
      updateData.price = parseFloat(updateData.price) || 0;
    }

    // Update package
    const updatedPackage = await packageModel.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "Package updated successfully",
      data: updatedPackage,
    });
  } catch (error) {
    console.error("Error updating package:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const createPackageList = async (req, res) => {
  try {
    const data = await packageModel.find({ active: "true" });
    const MonthlyData = data.filter(
      (item) => item.packageDuration === "Monthly"
    );
    const YarelyData = data.filter((item) => item.packageDuration === "Yearly");
    const lifeTimeData = data.filter(
      (item) => item.packageDuration === "Life-Time"
    );
    const totalPackage = data.length;
    res.status(200).json({
      status: "success",
      data,
      MonthlyData,
      YarelyData,
      lifeTimeData,
      totalPackage,
    });
  } catch (error) {
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const packageDelete = async (req, res) => {
  const id = req.params.id;
  console.log(id);
  const Query = { _id: id };
  try {
    const data = await packageModel.deleteOne(Query);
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
  createPackage,
  createPackageList,
  packageDelete,
  showHidePackage,
  getPackageListAdmin,
  updatePackage,
};
