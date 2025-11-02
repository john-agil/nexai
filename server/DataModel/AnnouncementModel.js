import mongoose from "mongoose";

const announcementSchema = new mongoose.Schema(
  {
    AnnouncementTitle: {
      type: String,
      required: true,
      maxlength: 200,
    },
    AnnouncementStatus: {
      type: String,
    },
    AnnouncementType: {
      type: String,
      default: "New",
    },
  },
  { versionKey: false, timestamps: true }
);

const AnnouncementModel = mongoose.model("Announcement", announcementSchema);
export default AnnouncementModel;
