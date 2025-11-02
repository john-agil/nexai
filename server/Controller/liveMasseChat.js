import ChatMessageModel from "../DataModel/ChatMessage.js";
import userModel from "../DataModel/AuthDataModel.js";

export const adminOpenChatAgent = async (req, res) => {
  try {
    const { email } = req.body;
    const chatHistory = await ChatMessageModel.findOne({ email });
    if (chatHistory) {
      return res.status(200).json({ success: true, data: chatHistory });
    }
    const userInfo = await userModel.findOne({ email });
    if (!userInfo) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const { _id: userID, image, name: senderName } = userInfo;
    const newChat = await ChatMessageModel.create({
      userID,
      email,
      senderName,
      image,
      messages: [],
    });

    return res.status(201).json({ success: true, data: newChat });
  } catch (error) {
    console.error("adminOpenChatAgent error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const LiveChatAgentList = async (req, res) => {
  try {
    const allMessages = await ChatMessageModel.find().sort({ dateTime: -1 });

    return res.status(200).json({
      success: true,
      message: "All chat messages retrieved successfully",
      data: allMessages,
    });
  } catch (error) {
    console.error("Error retrieving messages:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching messages",
      error: error.message,
    });
  }
};

export const singleLiveChatAgent = async (req, res) => {
  try {
    const { userID } = req.query;

    if (!userID) {
      return res.status(400).json({
        success: false,
        message: "userID is required",
      });
    }

    const userMessages = await ChatMessageModel.findOne({ userID });

    return res.status(200).json({
      success: true,
      message: "Chat messages retrieved successfully",
      data: userMessages,
    });
  } catch (error) {
    console.error("Error retrieving messages:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching messages",
      error: error.message,
    });
  }
};

export const deleteChatAgentByID = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedAgent = await ChatMessageModel.findOneAndDelete({ _id: id });

    if (!deletedAgent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Agent deleted successfully",
      data: deletedAgent,
    });
  } catch (error) {
    console.error("Error deleting agent:", error);
    return res.status(500).json({
      success: false,
      message: "Error deleting agent",
      error: error.message,
    });
  }
};

export const deleteSingleMessageByID = async (req, res) => {
  try {
    const { messageId } = req.params;

    const updatedAgent = await ChatMessageModel.findOneAndUpdate(
      { "messages._id": messageId },
      { $pull: { messages: { _id: messageId } } },
      { new: true }
    );

    if (!updatedAgent) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Message deleted successfully",
      data: updatedAgent,
    });
  } catch (error) {
    console.error("Error deleting message:", error);
    return res.status(500).json({
      success: false,
      message: "Error deleting message",
      error: error.message,
    });
  }
};

export default {
  singleLiveChatAgent,
  LiveChatAgentList,
  deleteChatAgentByID,
  deleteSingleMessageByID,
  adminOpenChatAgent,
};
