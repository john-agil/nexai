import mongoose from "mongoose";

const blogAutomationSchema = new mongoose.Schema({

  secretKey: {
    type: String,
    required: true,
  },

  domainName: {
    type: String,
    required: true,
  },
  selectedPlatform: {
    type: String,
    required: true,
  },

  isActivating: {
    type: Boolean,
    required: true,
  },




  chatbotName: {
    type: String,
    required: true,
  },
  shortTitle: {
    type: String,
    required: true,

  },
  targetPlatform: {
    type: String,
    required: true,
  },
  blogCategory: {
    type: String,
    required: true,
  },
  blogPostTone: {
    type: String,
    required: true,
  },
  frontedUrl: {
    type: String,
    required: true,
    validate: {
      validator: function (v) {
        return /^https?:\/\/.+/.test(v);
      },
      message: 'Frontend URL must be a valid URL'
    }
  },
  active: {
    type: Boolean,
    default: true
  },
  addRelatedImage: {
    type: Boolean,
    default: false
  },
  seoFriendly: {
    type: Boolean,
    default: false
  },
  relevantKeywords: {
    type: Boolean,
    default: false
  },
  postSchedule: {
    type: Boolean,
    default: false
  },
  scheduledDate: {
    type: Date,
    validate: {
      validator: function (v) {
        return !this.postSchedule || (v && v > new Date());
      },
      message: 'Scheduled date must be in the future when scheduling is enabled'
    }
  },
  imageUrl: {
    type: String,
    default: null
  },
  imagePublicId: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'scheduled'],
    default: 'draft'
  },
  publishedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

blogAutomationSchema.index({ blogCategory: 1, status: 1 });
blogAutomationSchema.index({ scheduledDate: 1, postSchedule: 1 });
blogAutomationSchema.index({ createdAt: -1 });

export default mongoose.model('blogAutomationData', blogAutomationSchema);