import GoogleMcpExcelFile from "../../DataModel/MCPSmartMailer/McpExcelModel.js";
import userModel from "../../DataModel/AuthDataModel.js";
import OpenAI from "openai";
import openAiApiModel from "../../DataModel/OpenAISettingModel.js";
import ScheduledEmail from "../../DataModel/MCPSmartMailer/ScheduledEmail.js";
import EmailHistoryModel from "../../DataModel/MCPSmartMailer/EmailHistoryModel.js";
import mongoose from "mongoose";

async function getOpenAIKey() {
  try {
    const settings = await openAiApiModel.findOne();
    if (
      settings &&
      typeof settings.openai === "object" &&
      settings.openai.key
    ) {
      return settings.openai.key;
    }
    if (typeof settings.openai === "string") {
      return settings.openai;
    }
    return null;
  } catch (error) {
    console.error("Error fetching OpenAI API key:", error);
    return null;
  }
}

export const AIEmailGenerate = async (req, res) => {
  const { subject, emailInfo, userId } = req.body;
  const email = req.headers.email;

  if (!subject || !subject.trim()) {
    return res
      .status(400)
      .json({ success: false, message: "Subject is required" });
  }

  if (!emailInfo || !emailInfo.trim()) {
    return res
      .status(400)
      .json({ success: false, message: "Email information is required" });
  }

  if (!userId) {
    return res
      .status(400)
      .json({ success: false, message: "Email header is required" });
  }

  const apiKey = await getOpenAIKey();
  if (!apiKey) {
    return res
      .status(500)
      .json({ success: false, message: "OpenAI API key not configured" });
  }

  const openai = new OpenAI({ apiKey });

  try {
    const user = await userModel.findOne({ _id: userId });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }

    // Create email generation prompt
    const prompt = `Generate a professional email based on the following details:
    
Subject: ${subject.trim()}
Email Information: ${emailInfo.trim()}

Please create a well-structured, professional email that addresses the subject and incorporates the provided information. The email should be clear, concise, and appropriate for business communication.`;

    // 🤖 GPT Response
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a professional email writing assistant. Generate clean, well-formatted emails that are professional and appropriate for business communication. Return only the email content without any markdown formatting or code blocks.`,
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 1500,
      temperature: 0.7,
      frequency_penalty: 0.4,
      presence_penalty: 0.3,
    });

    const generatedContent = response.choices[0].message.content.trim();

    // ✅ Send Response in the format expected by frontend
    res.status(200).json({
      success: true,
      message: "Email generated successfully",
      data: {
        generatedContent: generatedContent,
        content: generatedContent,
      },
    });
  } catch (err) {
    console.error(
      "AI Email Generation Error:",
      err.response?.data || err.message
    );
    res.status(500).json({
      success: false,
      message: "Failed to generate email content",
      error: err.message,
    });
  }
};

// @route: POST /smart-mailer-schedule
export const saveSmartMailerSchedule = async (req, res) => {
  try {
    const {
      content,
      range,
      sendType,
      scheduleDate,
      scheduleTime,
      status,
      userId,
    } = req.body;

    // Basic validation
    if (!content || !range || !scheduleDate || !scheduleTime) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required." });
    }

    // Create & save scheduled email
    const newSchedule = new ScheduledEmail({
      content,
      range,
      sendType,
      scheduleDate,
      scheduleTime,
      status,
      userId,
    });

    await newSchedule.save();

    return res.status(200).json({
      success: true,
      message: "Email scheduled successfully",
      data: newSchedule,
    });
  } catch (error) {
    console.error("❌ Schedule save error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const getSmartMailerSchedule = async (req, res) => {
  const { id } = req.params;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid or missing user ID" });
  }

  try {
    const scheduleData = await ScheduledEmail.find({ 
      userId: id,
      status: false
    });

    res.status(200).json(scheduleData);
  } catch (error) {
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};


export const mailerUpdateScheduleDatetime = async (req, res) => {
  const { id } = req.params;
  const { scheduleDate, scheduleTime } = req.body;

  // Validate ID
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ 
      error: "Invalid or missing schedule ID",
      status: "error" 
    });
  }

  // Validate required fields
  if (!scheduleDate || !scheduleTime) {
    return res.status(400).json({ 
      error: "Schedule date and time are required",
      status: "error" 
    });
  }

  // Validate date format (YYYY-MM-DD)
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(scheduleDate)) {
    return res.status(400).json({ 
      error: "Invalid date format. Use YYYY-MM-DD",
      status: "error" 
    });
  }

  // Validate time format (HH:MM AM/PM)
  const timeRegex = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM|am|pm)$/;
  if (!timeRegex.test(scheduleTime)) {
    return res.status(400).json({ 
      error: "Invalid time format. Use HH:MM AM/PM (e.g., 02:30 PM)",
      status: "error" 
    });
  }

  try {
    // Find and update the scheduled email
    const updatedSchedule = await ScheduledEmail.findByIdAndUpdate(
      id,
      { 
        scheduleDate: scheduleDate,
        scheduleTime: scheduleTime 
      },
      { 
        new: true, // Return updated document
        runValidators: true // Run schema validators
      }
    );

    if (!updatedSchedule) {
      return res.status(404).json({ 
        error: "Scheduled email not found",
        status: "error" 
      });
    }

    res.status(200).json({
      status: "success",
      message: "Schedule updated successfully",
      data: updatedSchedule
    });

  } catch (error) {
    console.error("Update schedule error:", error);
    res.status(500).json({ 
      error: "Server Error", 
      details: error.message,
      status: "error" 
    });
  }
};


// Smart Mailer google Excel file manage controller
export const saveSmartMailerMCPGoogleDocIds = async (req, res) => {
  try {
    const { googleExcelIds } = req.body;
    const email = req.headers.email;
    const user = await userModel.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    if (
      !googleExcelIds ||
      !Array.isArray(googleExcelIds) ||
      googleExcelIds.length === 0
    ) {
      return res.status(400).json({ error: "Google Doc IDs are required." });
    }

    const isValid = googleExcelIds.every((id) =>
      /^[a-zA-Z0-9-_]{25,}$/.test(id)
    );
    if (!isValid) {
      return res
        .status(400)
        .json({ error: "One or more Google Doc IDs are invalid." });
    }

    let existingEntry = await GoogleMcpExcelFile.findOne({ userId: user._id });
    if (existingEntry) {
      const newUniqueIds = googleExcelIds.filter(
        (id) => !existingEntry.googleExcelIds.includes(id)
      );

      if (existingEntry.googleExcelIds.length + newUniqueIds.length > 5) {
        return res
          .status(400)
          .json({ error: "Cannot add more than 5 Google Doc IDs." });
      }

      existingEntry.googleExcelIds.push(...newUniqueIds);
      const updated = await existingEntry.save();

      return res.status(200).json({
        message: "Google Doc IDs updated successfully.",
        data: updated,
      });
    } else {
      if (googleExcelIds.length > 5) {
        return res
          .status(400)
          .json({ error: "Maximum 5 Google Doc IDs allowed." });
      }

      const newEntry = new GoogleMcpExcelFile({
        userId: user._id.toString(),
        userEmail: user.email,
        googleExcelIds,
      });

      const savedEntry = await newEntry.save();

      return res.status(201).json({
        message: "Google Doc IDs saved successfully.",
        data: savedEntry,
      });
    }
  } catch (error) {
    console.error("Error saving Google Doc IDs:", error);
    return res.status(500).json({
      error: "Server error while saving Google Doc IDs.",
    });
  }
};

export const getSmartMailerMCPGoogleDocIds = async (req, res) => {
  try {
    const email = req.headers.email;

    if (!email) {
      return res
        .status(400)
        .json({ error: "User email is required in headers." });
    }

    const data = await GoogleMcpExcelFile.find({ userEmail: email }).sort({
      createdAt: -1,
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

export const updateSmartMailerMCPGoogleDocIds = async (req, res) => {
  try {
    const email = req.headers.email;
    const { googleDocId, index } = req.body;

    if (!googleDocId || index === undefined) {
      return res.status(400).json({ error: "Missing googleDocId or index." });
    }

    const userDoc = await GoogleMcpExcelFile.findOne({ userEmail: email });
    if (!userDoc) return res.status(404).json({ error: "Document not found." });

    if (index < 0 || index >= userDoc.googleExcelIds.length) {
      return res.status(400).json({ error: "Invalid index." });
    }

    // Update the specific index
    userDoc.googleExcelIds[index] = googleDocId;
    await userDoc.save();

    res.status(200).json({
      message: "Google Doc ID updated successfully.",
      data: userDoc,
    });
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ error: "Server error." });
  }
};

export const deleteSmartMailerMCPGoogleDocIds = async (req, res) => {
  try {
    const email = req.headers.email;
    const { googleDocId } = req.body;

    if (!googleDocId) {
      return res.status(400).json({ error: "Missing Google Doc ID." });
    }

    const userDoc = await GoogleMcpExcelFile.findOne({ userEmail: email });
    if (!userDoc) {
      return res.status(404).json({ error: "User document not found." });
    }

    // 🔍 Find the index by matching value
    const indexToDelete = userDoc.googleExcelIds.findIndex(
      (id) => id.trim() === googleDocId.trim()
    );

    if (indexToDelete === -1) {
      return res.status(400).json({ error: "Google Doc ID not found." });
    }

    // 🗑️ Remove the matching ID
    userDoc.googleExcelIds.splice(indexToDelete, 1);
    await userDoc.save();

    res.status(200).json({
      message: "Google Doc ID deleted successfully.",
      data: userDoc,
    });
  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ error: "Server error." });
  }
};

// history get api 
export const getSmartMailerHistory = async (req, res) => {
  const { id } = req.params;
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid or missing user ID" });
  }

  try {
    const scheduleData = await EmailHistoryModel.find({ userId: id });
    res.status(200).json(scheduleData);
  } catch (error) {
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};

// Route: DELETE /delete-email-history/:id
export const deleteEmailHistory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: "Missing ID in params." });
    }

    const deletedDoc = await EmailHistoryModel.findByIdAndDelete(id);

    if (!deletedDoc) {
      return res.status(404).json({ error: "Email history not found." });
    }

    return res.status(200).json({
      message: "Email history deleted successfully.",
      data: deletedDoc,
    });
  } catch (error) {
    console.error("❌ Delete error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

export default {
  AIEmailGenerate,
  saveSmartMailerSchedule,
  getSmartMailerSchedule,
  saveSmartMailerMCPGoogleDocIds,
  getSmartMailerMCPGoogleDocIds,
  updateSmartMailerMCPGoogleDocIds,
  deleteSmartMailerMCPGoogleDocIds,
  getSmartMailerHistory,
  mailerUpdateScheduleDatetime,
  deleteEmailHistory
};
