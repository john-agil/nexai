import mongoose from "mongoose";
const BlogData = mongoose.Schema(
  {
    title: { type: String },
    thumbnail: { type: String },
    coverImage: { type: String },
    category: { type: String },
    description: { type: String },
    tag: { type: String },
    postCreate: { type: String },
    active: { type: String, default: false },
    createDate: { type: Date, default: Date.now() },
  },
  { versionKey: false }
);

const BlogDataModel = mongoose.model("BlogInfo", BlogData);
export default BlogDataModel;
