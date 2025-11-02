import mongoose from "mongoose";

const visitorTrackingSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    visitorIP: {
      type: String,
      required: true,
    },
    eventType: {
      type: String,
      default: "page_view",
    },

    // Time tracking
    timestamp: {
      type: Date,
      default: Date.now,
    },
    timeSpent: {
      type: Number,
      default: 0,
    },
    totalTimeSpent: {
      type: Number,
      default: 0,
    },
    sessionStartTime: {
      type: Date,
      default: Date.now,
    },
    pageLoadTime: {
      type: Number,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
    isReturningUser: {
      type: Boolean,
      default: false,
    },
    visitCount: {
      type: Number,
      default: 1,
    },

    url: {
      type: String,
      required: true,
    },
    domain: {
      type: String,
      required: true,
    },
    pathname: {
      type: String,
    },
    title: {
      type: String,
    },
    referrer: {
      type: String,
      default: "direct",
    },

    userAgent: {
      type: String,
      required: true,
    },
    language: {
      type: String,
    },
    platform: {
      type: String,
    },
    screenResolution: {
      type: String,
    },
    deviceType: {
      type: String,
      enum: ["Mobile", "Desktop", "Tablet"],
    },
    operatingSystem: {
      type: String,
    },
    browserName: {
      type: String,
    },
    browserVersion: {
      type: String,
    },

    deviceMemory: {
      type: Number,
    },
    hardwareConcurrency: {
      type: Number,
    },

    connectionType: {
      type: String,
    },
    cookiesEnabled: {
      type: Boolean,
    },
    onlineStatus: {
      type: Boolean,
    },

    country: {
      type: String,
    },
    countryCode: {
      type: String,
    },
    city: {
      type: String,
    },
    region: {
      type: String,
    },
    latitude: {
      type: Number,
    },
    longitude: {
      type: Number,
    },
    timezone: {
      type: String,
    },
    isp: {
      type: String,
    },
    postal: {
      type: String,
    },

    // Marketing tracking
    utmSource: {
      type: String,
    },
    utmMedium: {
      type: String,
    },
    utmCampaign: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
visitorTrackingSchema.index({ userId: 1, sessionId: 1, timestamp: -1 });
visitorTrackingSchema.index({ visitorIP: 1, timestamp: -1 });
visitorTrackingSchema.index({ country: 1, deviceType: 1 });
visitorTrackingSchema.index({ isReturningUser: 1, visitCount: 1 });
visitorTrackingSchema.index(
  { timestamp: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60 }
);
const VisitorTracking = mongoose.model(
  "MainSideVisitorTracking",
  visitorTrackingSchema
);
export default VisitorTracking;
