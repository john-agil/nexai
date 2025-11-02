import TrainingData from "../DataModel/TrainingData.model.js";
import { FileService } from "../services/file.service.js";
import { cleanupFile } from "../Utility/fileExtractor.util.js";

export const createTrainingData = async (req, res) => {

  try {
    const { TrainingDataStatus } = req.body;
    const file = req.file;



    if (!file) {
      return res.status(400).json({
        success: false,
        message: "File is required",
      });
    }

    const { vectorData, fileMetadata } = await FileService.processFile(file);

    
    const trainingData = new TrainingData({
      TrainingDataTitle: file.originalname,
      TrainingDataStatus: TrainingDataStatus,
      fileMetadata: fileMetadata,
      vectorData: vectorData,
      createdBy: req.user?._id,
    });

    await trainingData.save();

    await cleanupFile(file.path);

    res.status(201).json({
      success: true,
      message: "Training data created successfully",
      data: {
        id: trainingData._id,
        title: trainingData.TrainingDataTitle,
        status: trainingData.TrainingDataStatus,
        vectorCount: vectorData.length,
      },
    });
  } catch (error) {
    console.error("Create training data error:", error);
    
    if (req.file) {
      await cleanupFile(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: error.message || "Failed to create training data",
    });
  }
};

export const updateTrainingData = async (req, res) => {
  try {
    const { id } = req.params;
    const { TrainingDataStatus } = req.body;
    const file = req.file;

    const trainingData = await TrainingData.findById(id);

    if (!trainingData) {
      return res.status(404).json({
        success: false,
        message: "Training data not found",
      });
    }

    if (file) {
      const { vectorData, fileMetadata } = await FileService.processFile(file);
      
      trainingData.fileMetadata = fileMetadata;
      trainingData.vectorData = vectorData;
      trainingData.TrainingDataTitle = file.originalname;
      
      await cleanupFile(file.path);
    }

    if (TrainingDataStatus !== undefined) {
      trainingData.TrainingDataStatus = TrainingDataStatus === "true";
    }

    await trainingData.save();

    res.status(200).json({
      success: true,
      message: "Training data updated successfully",
      data: trainingData,
    });
  } catch (error) {
    console.error("Update training data error:", error);
    
    if (req.file) {
      await cleanupFile(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: error.message || "Failed to update training data",
    });
  }
};

// Get all training data (Admin view)
export const getAllTrainingData = async (req, res) => {
  try {
    const trainingDataList = await TrainingData.find()
      .select("-vectorData")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "Training data retrieved successfully",
      data: trainingDataList,
    });
  } catch (error) {
    console.error("Get all training data error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve training data",
    });
  }
};

// Get only active training data (Public facing)
export const getActiveTrainingData = async (req, res) => {
  try {
    const trainingDataList = await TrainingData.find({ 
      TrainingDataStatus: true 
    })
      .select("-vectorData")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "Active training data retrieved successfully",
      data: trainingDataList,
    });
  } catch (error) {
    console.error("Get active training data error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve active training data",
    });
  }
};

// Toggle training data status (Active/Inactive)
export const toggleTrinedStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { TrainingDataStatus } = req.body;

    const trainingData = await TrainingData.findById(id);

    if (!trainingData) {
      return res.status(404).json({
        success: false,
        message: "Training data not found",
      });
    }

    // Update status from request body or toggle if not provided
    if (TrainingDataStatus !== undefined) {
      trainingData.TrainingDataStatus = TrainingDataStatus;
    } else {
      trainingData.TrainingDataStatus = !trainingData.TrainingDataStatus;
    }
    
    await trainingData.save();

    res.status(200).json({
      success: true,
      message: `Training data ${trainingData.TrainingDataStatus ? 'activated' : 'deactivated'} successfully`,
      data: {
        id: trainingData._id,
        title: trainingData.TrainingDataTitle,
        status: trainingData.TrainingDataStatus,
      },
    });
  } catch (error) {
    console.error("Toggle training data status error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to toggle training data status",
    });
  }
};

export const deleteTrainingData = async (req, res) => {
  try {
    const { id } = req.params;

    const trainingData = await TrainingData.findById(id);

    if (!trainingData) {
      return res.status(404).json({
        success: false,
        message: "Training data not found",
      });
    }

    await TrainingData.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Training data deleted successfully",
      data: {
        id: trainingData._id,
        title: trainingData.TrainingDataTitle,
      },
    });
  } catch (error) {
    console.error("Delete training data error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to delete training data",
    });
  }
};

export const getAllOriginalFileNames = async (req, res) => {
  try {
    
    const files = await TrainingData.find({}, { "fileMetadata.originalName": 1 })
      .sort({ createdAt: -1 });
    const fileNames = files
      .map((f) => f?.fileMetadata?.originalName)
      .filter(Boolean); 

    res.status(200).json({
      success: true,
      message: "Original file names fetched successfully",
      data: fileNames,
    });
  } catch (error) {
    console.error("Get original file names error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to get original file names",
    });
  }
};
