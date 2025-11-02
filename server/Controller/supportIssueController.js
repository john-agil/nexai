import SupportIssue from '../DataModel/SupportIssue.js';

export const createIssue = async (req, res) => {
  try {
    const { from, title, ticketID, userEmail, priorityType, description, issueType, userName } = req.body;
    const attachment = req.file?.filename || null;
    const newIssue = new SupportIssue({
      from,
      ticketID,
      title,
      description,
      issueType,
      attachment,
      userEmail,
      priorityType,
      userName,

    });

    const saved = await newIssue.save();

    res.status(201).json({ status: 'success', message: 'Issue submitted', data: saved });
  } catch (err) {
    res.status(400).json({ status: 'error', message: 'Create failed', error: err.message });
  }
};

// ✅ Read All
export const getAllIssues = async (req, res) => {
  try {
    const data = await SupportIssue.find().sort({ createdAt: -1 });
    res.status(200).json({ status: 'success', data });
  } catch (err) {
    res.status(400).json({ status: 'error', error: err.message });
  }
};

export const getUserTokenList = async (req, res) => {
  const { email } = req.params;

  try {
    const matchedTokens = await SupportIssue.find({ userEmail: email });

    res.status(200).json({
      status: 'success',
      message: 'Fetched issues successfully',
      data: matchedTokens,
    });
  } catch (err) {
    res.status(400).json({
      status: 'error',
      message: 'Fetching failed',
      error: err.message,
    });
  }
};

export const updateSupportTicket = async (req, res) => {
  const { id, status } = req.body;
  try {
    const updated = await SupportIssue.findOneAndUpdate(
      { _id: id },
      { status },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ status: 'error', message: 'User issue not found' });
    }
    res.status(200).json({ status: 'success', message: 'Status updated', data: updated });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Update failed', error: err.message });
  }
};
export const deleteIssue = async (req, res) => {
  const { ticketID } = req.params;
  try {
    const deleted = await SupportIssue.findByIdAndDelete(ticketID);
    res.status(200).json({ status: 'success', message: 'Deleted', data: deleted });
  } catch (err) {
    res.status(400).json({ status: 'error', message: 'Delete failed', error: err.message });
  }
};

export default  { deleteIssue, updateSupportTicket, getAllIssues, createIssue, getUserTokenList }