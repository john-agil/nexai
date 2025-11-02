import mongoose from "mongoose";
const faqSchema = mongoose.Schema(
  {
    faqQuestion: { type: String },
    faqAnswer: { type: String },
    active: { type: String, default: false },
    createDate: { type: Date, default: Date.now() },
  },
  {
    versionKye: false,
  }
);
const faqSchemaModel = mongoose.model("FaqData", faqSchema);
export default faqSchemaModel;
