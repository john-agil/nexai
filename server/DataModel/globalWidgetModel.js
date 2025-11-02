import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  sender: {
    type: String,
    required: true,
    enum: ["user", "bot"],
  },
  text: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const chatAgentSchema = new mongoose.Schema({
  domain: {
    type: String,
    sparse: true,
  },

  messages: [messageSchema],

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

chatAgentSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

chatAgentSchema.index({ userID: 1 }, { sparse: true });
chatAgentSchema.index({ domain: 1, secretKey: 1 }, { sparse: true });
chatAgentSchema.index({ createdAt: -1 });
chatAgentSchema.index({ updatedAt: -1 });

const globalWidgetSchema = mongoose.model(
  "globalWidgetSchema",
  chatAgentSchema
);

export default globalWidgetSchema;
