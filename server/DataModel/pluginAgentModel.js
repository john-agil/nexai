
import mongoose from "mongoose";

const pluginSchema = new mongoose.Schema(
  {
    frontedUrl: String,
    backendUrl: String,
    chatbotName: String,
    shortTitle: String,
    targetPlatform: String,
    active: Boolean,
    imageUrl: String,
    iconData: String,

    downloadPlugin: {
      type: Number,
      default: 0,
    },
    likePlugin: {
      type: Number,
      default: 0,
    },
    likedBy: {
      type: [String],
      default: [],
    },
    downloadHistory: {
      type: Map,
      of: Number,
      default: {},
    }
  },
  {
    timestamps: true,
  }
);
const pluginAgentModel = mongoose.model("PluginAgentData", pluginSchema);
export default pluginAgentModel;




