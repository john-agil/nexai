import mongoose from "mongoose";

const pluginSchema = new mongoose.Schema(
  {
    agentId: {
      type: String,
      required: true,
    },
    targetPlatform: {
      type: String,
      required: true,
    },
    userEmail: {
      type: String,
      required: true,
    },
    userId: {
      type: String,
      required: true,
    },
    agentTrainedData: [
      {
        chatbotName: {
          type: String,
          required: true,
          trim: true,
        },
        domainName: {
          type: String,
          required: true,
          trim: true,
        },
        targetPlatform: {
          type: String,
          required: true,
        },
        active: {
          type: Boolean,
          default: true,
        },
        createDate: {
          type: Date,
          default: Date.now,
        },
        hasDomain: {
          type: String,
        },
        googleDocIds: {
          type: [String],
          default: [],
        },
        lastUpdated: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    versionKey: false,
    timestamps: true,
  }
);

const pluginDownloadDataModel = mongoose.model("pluginDownloadData", pluginSchema);
export default pluginDownloadDataModel;

