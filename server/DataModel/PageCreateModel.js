import mongoose from "mongoose";
const pageSchema = mongoose.Schema(
  {
    pageName: { type: String },
    pageTitle: { type: String },
    pageDescription: { type: String },
    metaDescription: { type: String },
  },
  {
    versionKye: false,
  }
);

const pagesModel = mongoose.model("pageSchemaData", pageSchema);
export default pagesModel;
