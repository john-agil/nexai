
import mongoose from "mongoose";

const ScheduledEmailSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true,
  },
  status: {
    type: Boolean,
    default: false,
    index: true,
  },
  content: {
    type: String,
    required: true,
  },
  range: {
    type: String,
    required: true,
  },
  sendType: {
    type: String,
    default: 'scheduled'
  },
  scheduleDate: {
    type: String,
    required: true,
    index: true,
  },
  scheduleTime: {
    type: String,
    required: true,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  sentAt: {
    type: Date,
    default: null,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  lastAttempt: {
    type: Date,
    default: null,
  }
});


ScheduledEmailSchema.index({
  status: 1,
  scheduleDate: 1,
  scheduleTime: 1,
});

ScheduledEmailSchema.index({
  userId: 1,
  createdAt: -1,
});

export default mongoose.model("ScheduledEmail", ScheduledEmailSchema);
