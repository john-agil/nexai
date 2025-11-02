import mongoose from "mongoose";

const visitorTrackingSchema = new mongoose.Schema({
    pluginId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PluginAgent',
        required: true
    },
    sessionId: {
        type: String,
        required: true,
        index: true
    },
    visitorIP: {
        type: String,
        required: true
    },
    eventType: {
        type: String,
    },
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    },
    timeSpent: {
        type: Number, 
        default: 0
    },
    totalTimeSpent: {
        type: Number, 
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },

    userAgent: String,
    language: String,
    platform: String,
    screenResolution: String,
    timezone: String,
    referrer: String,
    currentUrl: String,
    domain: String,
    country: String,
    countryCode: String,
    city: String,
    region: String
}, {
    timestamps: true
});


visitorTrackingSchema.index({ pluginId: 1, timestamp: -1 });
visitorTrackingSchema.index({ pluginId: 1, visitorIP: 1 });
visitorTrackingSchema.index({ sessionId: 1, timestamp: -1 });

const VisitorTracking = mongoose.model('VisitorTracking', visitorTrackingSchema);

export default VisitorTracking;