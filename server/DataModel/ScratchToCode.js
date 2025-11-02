
import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema({
  sender: { type: String, enum: ["user", "bot"], required: true },
  message: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  originalImage:{ type: String},
});

const chatSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    messages: [chatMessageSchema],
  },
  { versionKey: false }
);

const scratchToCodeSchemaModel = mongoose.model("scratchToCodeSchema", chatSchema);
export default scratchToCodeSchemaModel;
