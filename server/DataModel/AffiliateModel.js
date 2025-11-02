import mongoose from "mongoose";

const affiliateModel = new mongoose.Schema(
  {
    Withdrawal: {
      type: Number,
    },
    Percentage: {
      type: Number,
    },
    AffiliateLink: {
      type: String,
    },
  },
  { versionKey: false }
);

const ModelAffiliate = mongoose.model("affiliateData", affiliateModel);
export default  ModelAffiliate;
