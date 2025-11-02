import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  sender: String,
  text: String,
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const chatAgentSchema = new mongoose.Schema({
  userID: {
    type: String,
    required: true,
    unique: true,
  },

  email: {
    type: String,
  },
  messages: [messageSchema],
  dateTime: { type: Date, default: Date.now } 
});


const ChatMessageModel = mongoose.model("ChatAgent", chatAgentSchema);

export default ChatMessageModel 
