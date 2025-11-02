import mongoose from "mongoose";

const affiliateModel = new mongoose.Schema(
    {
        userId: {
            type: String,
            default: null,
            require: true
        },
        googleServiceAccount: {
            type: Object,
            default: null,
        },

    },
    { versionKey: false }
);

const McpServerSettingModel = mongoose.model("mcpServerSettingData", affiliateModel);
export default McpServerSettingModel;
