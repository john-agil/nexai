import mongoose from "mongoose";

const supportIssueSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    userEmail: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    issueType: {
      type: String,
    
    },
    attachment: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      default: "Pending",
    },
    ticketID:{
      type: String,
    },
    prioryType: {
      type: String,
    },
    createDate: { type: Date, default: Date.now() },
  },
  { timestamps: true }
);

const supportIssueModel = mongoose.model("SupportIssue", supportIssueSchema);
export default supportIssueModel;
