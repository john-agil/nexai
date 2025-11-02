import mongoose from "mongoose";

const articleGenerate = mongoose.Schema(
  {
    text: { type: String },
    timestamp: { type: String },
    email: { type: String },
  },
  { versionKey: false }
);
const articleGenerateModel = mongoose.model("articleGenerate", articleGenerate);
export default articleGenerateModel;
