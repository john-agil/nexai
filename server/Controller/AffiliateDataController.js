import ModelAffiliate from "../DataModel/AffiliateModel.js";

export const SaveAffiliateData = async (req, res) => {
  const { Withdrawal, Percentage, AffiliateLink } = req.body;
  try {
    const affiliate = await ModelAffiliate.updateOne({
      Withdrawal,
      Percentage,
      AffiliateLink,
    });
    res.status(200).json({ status: "success", data: affiliate });
  } catch (error) {
    res.status(400).json({ status: "failed", data: error });
  }
};
export const getAffiliateData = async (req, res) => {
  try {
    const affiliate = await ModelAffiliate.findOne();
    res.status(200).json({ status: "success", data: affiliate });
  } catch (error) {
    res.status(400).json({ status: "failed", data: error });
  }
};

export default { SaveAffiliateData, getAffiliateData };
