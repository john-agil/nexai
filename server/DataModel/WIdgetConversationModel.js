import mongoose from 'mongoose';

const userDataSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  message: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], default: 'user' },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  domainName: { type: String, required: true, unique: true },
  userData: { type: [userDataSchema], default: [] }
}, {
  versionKey: false,
  timestamps: true
});

// Indexes for better performance

conversationSchema.index({ 'userData.userId': 1 });
conversationSchema.index({ 'userData.createdAt': 1 });

const ConversationModel = mongoose.model('globalChatData', conversationSchema);
export default ConversationModel;
