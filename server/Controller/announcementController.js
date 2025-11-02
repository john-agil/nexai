import AnnouncementModel from "../DataModel/AnnouncementModel.js";

export const createAnnouncement = async (req, res) => {
  try {
    const { AnnouncementTitle, AnnouncementStatus, AnnouncementType } =
      req.body;

    const newAnnouncement = await AnnouncementModel.create({
      AnnouncementTitle,
      AnnouncementStatus,
      AnnouncementType,
    });

    res.status(201).json(newAnnouncement);
  } catch (error) {
    console.error("Create error:", error);
    res.status(500).json({ message: "Failed to create announcement" });
  }
};

// READ (All)
export const getAllAnnouncements = async (req, res) => {
  try {
    const announcements = await AnnouncementModel.find().sort({
      createdAt: -1,
    });
    res.status(200).json(announcements);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch announcements" });
  }
};

// READ (Single)
export const getAnnouncementActive = async (req, res) => {
  try {
    const announcement = await AnnouncementModel.find({
      AnnouncementStatus: "true",
    });
    if (!announcement) return res.status(404).json({ message: "Not found" });
    res.status(200).json(announcement);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch announcement" });
  }
};

// UPDATE
export const updateAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const { AnnouncementTitle, AnnouncementStatus, AnnouncementType } =
      req.body;

    const updated = await AnnouncementModel.findByIdAndUpdate(
      id,
      {
        AnnouncementTitle,
        AnnouncementStatus,
        AnnouncementType,
      },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: "Not found" });

    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: "Update failed" });
  }
};

// DELETE
export const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await AnnouncementModel.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Not found" });

    res.status(200).json({ message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Delete failed" });
  }
};

export const publicAnnouncement = async (req, res) => {
  try {
    const { id, bullionData } = req.body;

    if (!id || !bullionData) {
      return res.status(400).json({
        message:
          "Invalid request. 'id' (string) and 'bullionData' (boolean) are required.",
      });
    }

    const updated = await AnnouncementModel.findByIdAndUpdate(
      id,
      { AnnouncementStatus: bullionData },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    return res.status(200).json({
      message: "Announcement status updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Error in publicAnnouncement:", error);
    return res
      .status(500)
      .json({ message: "Failed to update status", error: error.message });
  }
};

export default {
  createAnnouncement,
  deleteAnnouncement,
  updateAnnouncement,
  getAnnouncementActive,
  getAllAnnouncements,
  publicAnnouncement,
};
