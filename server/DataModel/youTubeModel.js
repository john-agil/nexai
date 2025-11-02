import mongoose from "mongoose";
const youTubeAnalyses = mongoose.Schema(
  {
    text: { type: String },
    timestamp: { type: String },
    email: { type: String },
  },
  { versionKey: false }
);
const youTubeVideoAnalysesModel = mongoose.model(
  "youTubeVideoAnalyses",
  youTubeAnalyses
);
export default  youTubeVideoAnalysesModel;
