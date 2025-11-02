import mongoose from "mongoose";

const blogAutomationPluginSchema = new mongoose.Schema({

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
    pluginCreator: {
        type: String,
        required: true,
    },
    isActivating: {
        type: Boolean,
        default: true,
    },

}, {
    timestamps: true
});

blogAutomationPluginSchema.index({ blogCategory: 1, status: 1 });
blogAutomationPluginSchema.index({ scheduledDate: 1, postSchedule: 1 });
blogAutomationPluginSchema.index({ createdAt: -1 });

const blogAutomationPlugin = mongoose.model('blogAutomationPlugin', blogAutomationPluginSchema);

export default blogAutomationPlugin;
