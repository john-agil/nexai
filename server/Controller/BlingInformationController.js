import BlingDataModel from "../DataModel/StripeDataModel.js";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";

export const orderList = async (req, res) => {
  try {
    const searchValue = req.params.searchKeyword || "0";
    const searchRgx = { $regex: searchValue, $options: "i" };

    const searchQuery =
      searchValue !== "0"
        ? {
            $or: [
              { orderId: searchRgx },
              { packageId: searchRgx },
              { name: searchRgx },
              { phone: searchRgx },
              { emailVal: searchRgx },
              { countryVal: searchRgx },
              { createDate: searchRgx },
              { packageTime: searchRgx },
              { packageType: searchRgx },
            ],
          }
        : {};

    const receiveOderList = await BlingDataModel.find(searchQuery).sort({
      createdAt: -1,
    });
    const totalCount = receiveOderList.length;
    res.status(200).json({
      status: "success",
      data: { receiveOderList, totalCount },
    });
  } catch (error) {
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const updateConformData = async (req, res) => {
  const { email, packageTime, packageData, orderStatus } = req.body;

  try {
    const updatedOrder = await BlingDataModel.findOneAndUpdate(
      { email },
      { orderStatus },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(404).json({
        status: "failed",
        message: "Order not found with the specified email",
      });
    }

    const user = await userModel.findOne({ email });

    if (!user) {
      return res.status(404).json({
        status: "failed",
        message: "User not found with the specified email",
      });
    }

    const packageDetailsDoc = await packageModel.findOne({
      packageDuration: packageTime,
      packageType: packageData,
    });

    if (!packageDetailsDoc) {
      return res.status(404).json({
        status: "failed",
        message: "Package not found with the specified details",
      });
    }
    const packageDetails = packageDetailsDoc.toObject();

    user.plan = packageDetails.packageType;
    user.packageTime = packageDetails.packageDuration;
    user.price = packageDetails.price;
    user.apiUsageImage = packageDetails.textToImage;
    user.apiUseImagination = packageDetails.imagination;
    user.apiUseFree = packageDetails.freeLimit;
    user.apiUseCaptionImage = packageDetails.imageCaption;
    user.selectedVIPAssistant = packageDetails.selectedVIP;
    user.selectedPremiumAssistant = packageDetails.selectedPremium;

    // Save the updated user data
    const savedUser = await user.save();

    res.status(200).json({
      message: "Update successful",
      data: savedUser,
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Error updating user data:", error);
    res.status(500).json({
      status: "error",
      message: "An error occurred during user data update",
      error: error.message,
    });
  }
};

export default {
  orderList,
  updateConformData,
};
