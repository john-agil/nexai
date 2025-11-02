import GooglePersonalId from "../../DataModel/MCPDocument/MCPPeritonealServer.js";
import userModel from "../../DataModel/AuthDataModel.js";

export const savePersonalMCPGoogleDocIds = async (req, res) => {
  try {
    const { googleDocIds } = req.body;
    const email = req.headers.email;

    const user = await userModel.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    if (
      !googleDocIds ||
      !Array.isArray(googleDocIds) ||
      googleDocIds.length === 0
    ) {
      return res.status(400).json({ error: "Google Doc IDs are required." });
    }

    const isValid = googleDocIds.every((id) => /^[a-zA-Z0-9-_]{25,}$/.test(id));
    if (!isValid) {
      return res
        .status(400)
        .json({ error: "One or more Google Doc IDs are invalid." });
    }

    let existingEntry = await GooglePersonalId.findOne({ userId: user._id });

    if (existingEntry) {
      const newUniqueIds = googleDocIds.filter(
        (id) => !existingEntry.googleDocIds.includes(id)
      );

      if (existingEntry.googleDocIds.length + newUniqueIds.length > 5) {
        return res
          .status(400)
          .json({ error: "Cannot add more than 5 Google Doc IDs." });
      }

      existingEntry.googleDocIds.push(...newUniqueIds);
      const updated = await existingEntry.save();

      return res.status(200).json({
        message: "Google Doc IDs updated successfully.",
        data: updated,
      });
    } else {
      if (googleDocIds.length > 5) {
        return res
          .status(400)
          .json({ error: "Maximum 5 Google Doc IDs allowed." });
      }

      const newEntry = new GooglePersonalId({
        userId: user._id.toString(),
        userEmail: user.email,
        googleDocIds,
      });

      const savedEntry = await newEntry.save();

      return res.status(201).json({
        message: "Google Doc IDs saved successfully.",
        data: savedEntry,
      });
    }
  } catch (error) {
    console.error("Error saving Google Doc IDs:", error);
    return res.status(500).json({
      error: "Server error while saving Google Doc IDs.",
    });
  }
};

export const getPersonalMCPGoogleDocIds = async (req, res) => {
  try {
    const email = req.headers.email;

    if (!email) {
      return res
        .status(400)
        .json({ error: "User email is required in headers." });
    }

    const data = await GooglePersonalId.find({ userEmail: email }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      message: "Google Doc IDs fetched successfully.",
      data: data,
    });
  } catch (error) {
    console.error("Error fetching Google Doc IDs:", error);
    return res.status(500).json({
      error: "Server error while fetching Google Doc IDs.",
    });
  }
};

export const updatePersonalMCPGoogleDocIds = async (req, res) => {
  try {
    const email = req.headers.email;
    const { googleDocId, index } = req.body;

    if (!googleDocId || index === undefined) {
      return res.status(400).json({ error: "Missing googleDocId or index." });
    }

    const userDoc = await GooglePersonalId.findOne({ userEmail: email });
    if (!userDoc) return res.status(404).json({ error: "Document not found." });

    if (index < 0 || index >= userDoc.googleDocIds.length) {
      return res.status(400).json({ error: "Invalid index." });
    }

    // Update the specific index
    userDoc.googleDocIds[index] = googleDocId;
    await userDoc.save();

    res.status(200).json({
      message: "Google Doc ID updated successfully.",
      data: userDoc,
    });
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ error: "Server error." });
  }
};

export const deletePersonalMCPGoogleDocIds = async (req, res) => {
  try {
    const email = req.headers.email;
    const { googleDocId } = req.body;

    if (!googleDocId) {
      return res.status(400).json({ error: "Missing Google Doc ID." });
    }

    const userDoc = await GooglePersonalId.findOne({ userEmail: email });
    if (!userDoc) {
      return res.status(404).json({ error: "User document not found." });
    }

    // 🔍 Find the index by matching value
    const indexToDelete = userDoc.googleDocIds.findIndex(
      (id) => id.trim() === googleDocId.trim()
    );

    if (indexToDelete === -1) {
      return res.status(400).json({ error: "Google Doc ID not found." });
    }

    // 🗑️ Remove the matching ID
    userDoc.googleDocIds.splice(indexToDelete, 1);
    await userDoc.save();

    res.status(200).json({
      message: "Google Doc ID deleted successfully.",
      data: userDoc,
    });
  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ error: "Server error." });
  }
};

export default {
  savePersonalMCPGoogleDocIds,
  getPersonalMCPGoogleDocIds,
  updatePersonalMCPGoogleDocIds,
  deletePersonalMCPGoogleDocIds,
};
