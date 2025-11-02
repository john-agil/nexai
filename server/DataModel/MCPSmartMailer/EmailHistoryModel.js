
import mongoose from 'mongoose';
const emailHistorySchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  emailTopic: {
    type: String,
    required: true
  },
  selectedRange: {
    type: String,
    required: true
  },
  totalEmails: {
    type: Number,
    required: true
  },
  successfulEmails: {
    type: Number,
    required: true
  },
  failedEmails: {
    type: Number,
    required: true
  },
  emailResults: [{
    success: { type: Boolean, required: true },
    email: { type: String, required: true },
    name: { type: String, required: true },
    messageId: { type: String },
    error: { type: String },
    rowNumber: { type: Number, required: true }
  }],
  sentAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
emailHistorySchema.index({ userId: 1, sentAt: -1 });

const EmailHistoryModel = mongoose.model('EmailHistory', emailHistorySchema);

export default EmailHistoryModel;