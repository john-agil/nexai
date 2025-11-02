import mongoose from "mongoose";

const stripeMediaSchema = new mongoose.Schema(
  {
    email: { type: String },
    userName: { type: String },
    paymentStatus: { type: String },
    paymentProcess: { type: String },
    currency: { type: String },
    paymentPrice: { type: String },
    packageName: { type: String },
    packageDuration: { type: String },
    paymentMethod: { type: String },
    stipeIcon: { type: String },
    orderStatus: { type: String, default: "New" },
    createDate: { type: Date, default: Date.now },
  },
  {
    versionKey: false,
  }
);

const stripeMediaModel = mongoose.model("stripInformation", stripeMediaSchema);

export default stripeMediaModel;



