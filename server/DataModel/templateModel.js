import mongoose from "mongoose";
const AiTemplate = mongoose.Schema(
  {
    templateIcon: { type: String },
    templateName: { type: String },
    title: { type: String },
    packageType: { type: String },
    category: { type: String },
    promptDescription: { type: String },
    brandIcon: { type: String },
    active: { type: String, default: false },
    favorite: { type: String, default: "dislike" },
    createDate: { type: Date, default: Date.now() },
  },
  { versionKey: false }
);

const templateModel = mongoose.model("AiTemplate", AiTemplate);
export default templateModel;
