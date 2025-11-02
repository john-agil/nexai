import PaymentHistory from "../DataModel/PaymentHistoryModel.js";
import User from "../DataModel/AuthDataModel.js";
import paypalSettingModel from "../DataModel/PayPalSettingModel.js";
import axios from "axios";

async function getPayPalAccessToken() {
  try {
    const paypalInfo = await paypalSettingModel.findOne();
    if (!paypalInfo) {
      throw new Error("PayPal settings not found");
    }

    const base =
      paypalInfo.paypalMode === "live"
        ? "https://api-m.paypal.com"
        : "https://api-m.sandbox.paypal.com";

    const auth = Buffer.from(
      `${paypalInfo.paypalClientKey}:${paypalInfo.paypalSecretKey}`
    ).toString("base64");

    const response = await axios.post(
      `${base}/v1/oauth2/token`,
      "grant_type=client_credentials",
      {
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    return {
      accessToken: response.data.access_token,
      baseURL: base,
    };
  } catch (error) {
    console.error("Error getting PayPal access token:", error);
    throw error;
  }
}

const payPalPaymentProcessing = async (req, res) => {
  try {
    const paypalInfo = await paypalSettingModel.findOne();

    if (!paypalInfo) {
      return res.status(400).json({ error: "PayPal settings not configured" });
    }

    const {
      price,
      packageDuration,
      packageType,
      paymentMethod,
      userId,
      stripeIcon,
    } = req.body;

    if (!price || !packageType || !userId) {
      return res.status(400).json({
        error:
          "Missing required fields: price, packageType, and user authentication",
      });
    }

    const { accessToken, baseURL } = await getPayPalAccessToken();

    const orderData = {
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: packageType,
          amount: {
            currency_code: "USD",
            value: price.toString(),
          },
          description: `Package: ${packageType}`,
          custom_id: JSON.stringify({
            packageType,
            packageDuration,
            paymentMethod,
            stripeIcon,
            userId,
          }),
        },
      ],
      application_context: {
        return_url: paypalInfo.paypalSuccessURL,
        cancel_url: paypalInfo.paypalCancelURL,
        brand_name: "Your Brand Name",
        landing_page: "LOGIN",
        user_action: "PAY_NOW",
      },
    };

    // Create order via PayPal REST API
    const response = await axios.post(
      `${baseURL}/v2/checkout/orders`,
      orderData,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          Prefer: "return=representation",
        },
      }
    );

    const order = response.data;

    const paymentRecord = new PaymentHistory({
      userId,
      paypalOrderId: order.id,
      packageType,
      packageDuration,
      amount: parseFloat(price),
      currency: "USD",
      status: "pending",
      paymentMethod: paymentMethod || "paypal",
      stripeIcon,
      paypalDetails: {
        orderData: order,
        createTime: order.create_time,
      },
      ipAddress: req.ip,
      userAgent: req.get("User-Agent"),
    });

    await paymentRecord.save();

    const approvalUrl = order.links?.find(
      (link) => link.rel === "approve"
    )?.href;

    if (approvalUrl) {
      res.status(200).json({
        paymentOfData: approvalUrl,
        orderId: order.id,
        paymentRecordId: paymentRecord._id,
      });
    } else {
      // Update payment status to failed
      await PaymentHistory.findByIdAndUpdate(paymentRecord._id, {
        status: "failed",
        paypalDetails: {
          ...paymentRecord.paypalDetails,
          error: "No approval URL found",
        },
      });
      res.status(500).json({ error: "Could not create PayPal payment" });
    }
  } catch (error) {
    console.error("PayPal payment error:", error);
    res.status(500).json({
      error: "Internal Server Error",
      details: error.response?.data || error.message,
    });
  }
};

// PayPal Webhook Handler for payment updates
const paypalWebhookHandler = async (req, res) => {
  try {
    const event = req.body;

    console.log("PayPal Webhook Event:", event.event_type);
    console.log("Event Resource:", JSON.stringify(event.resource, null, 2));

    switch (event.event_type) {
      case "CHECKOUT.ORDER.APPROVED":
        await handleOrderApproved(event);
        break;
      case "PAYMENT.CAPTURE.COMPLETED":
        await handlePaymentCompleted(event);
        break;
      case "PAYMENT.CAPTURE.DENIED":
      case "PAYMENT.CAPTURE.DECLINED":
        await handlePaymentFailed(event);
        break;
      case "CHECKOUT.ORDER.CANCELLED":
        await handleOrderCancelled(event);
        break;
      default:
        console.log("Unhandled webhook event:", event.event_type);
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    res.status(500).json({ error: "Webhook processing failed" });
  }
};

// Helper functions for webhook handling
const handleOrderApproved = async (event) => {
  try {
    const orderId = event.resource.id;
    console.log("Handling order approved for orderId:", orderId);

    const updatedPayment = await PaymentHistory.findOneAndUpdate(
      { paypalOrderId: orderId },
      {
        status: "approved",
        $set: {
          "paypalDetails.approvedData": event.resource,
          "paypalDetails.approvedAt": new Date(),
        },
      },
      { new: true }
    );

    console.log(
      "Payment updated for approved order:",
      updatedPayment ? "Success" : "Not found"
    );
  } catch (error) {
    console.error("Error handling order approved:", error);
  }
};

const handlePaymentCompleted = async (event) => {
  try {
    console.log("Handling payment completed...");

    let orderId = event.resource.supplementary_data?.related_ids?.order_id;

    if (!orderId) {
      const customId = event.resource.custom_id;
      if (customId) {
        try {
          const customData = JSON.parse(customId);
          orderId = customData.orderId;
        } catch (e) {
          console.log("Could not parse custom_id:", customId);
        }
      }
    }

    if (!orderId) {
      console.log(
        "No order ID found in event, searching by payment details..."
      );
    }

    console.log("Order ID found:", orderId);
    const paymentId = event.resource.id;

    if (!orderId) {
      console.error("Could not extract order ID from payment completed event");
      return;
    }

    // Update payment record
    const paymentRecord = await PaymentHistory.findOneAndUpdate(
      { paypalOrderId: orderId },
      {
        status: "completed",
        paypalPaymentId: paymentId,
        completedAt: new Date(),
        $set: {
          "paypalDetails.captureData": event.resource,
          "paypalDetails.completedAt": new Date(),
        },
      },
      { new: true }
    );

    console.log(
      "Payment record found and updated:",
      paymentRecord ? "Yes" : "No"
    );

    if (paymentRecord) {
      console.log(
        "Updating user subscription for userId:",
        paymentRecord.userId
      );

      await updateUserSubscription(paymentRecord);
    } else {
      console.error("Payment record not found for orderId:", orderId);
    }
  } catch (error) {
    console.error("Error handling payment completed:", error);
  }
};

const handlePaymentFailed = async (event) => {
  try {
    const orderId = event.resource.supplementary_data?.related_ids?.order_id;
    console.log("Handling payment failed for orderId:", orderId);

    await PaymentHistory.findOneAndUpdate(
      { paypalOrderId: orderId },
      {
        status: "failed",
        $set: {
          "paypalDetails.failedData": event.resource,
          "paypalDetails.failedAt": new Date(),
        },
      }
    );
  } catch (error) {
    console.error("Error handling payment failed:", error);
  }
};

const handleOrderCancelled = async (event) => {
  try {
    const orderId = event.resource.id;
    console.log("Handling order cancelled for orderId:", orderId);

    await PaymentHistory.findOneAndUpdate(
      { paypalOrderId: orderId },
      {
        status: "cancelled",
        cancelledAt: new Date(),
        $set: {
          "paypalDetails.cancelledData": event.resource,
          "paypalDetails.cancelledAt": new Date(),
        },
      }
    );
  } catch (error) {
    console.error("Error handling order cancelled:", error);
  }
};

// FIXED: Update user subscription when payment is successful
const updateUserSubscription = async (paymentRecord) => {
  console.log("payment record rubel", paymentRecord);
  try {
    console.log(
      "Starting user subscription update for userId:",
      paymentRecord.userId
    );

    const user = await User.findById(paymentRecord.userId);

    if (!user) {
      console.error("User not found for userId:", paymentRecord.userId);
      return;
    }

    console.log("User found:", user.email || user.name);

    // Calculate subscription end date based on package duration
    const currentDate = new Date();
    let subscriptionEndDate;

    // Handle different package duration formats
    const duration = paymentRecord.packageDuration
      ? paymentRecord.packageDuration.toLowerCase()
      : "monthly";

    switch (duration) {
      case "monthly":
      case "month":
      case "1month":
        subscriptionEndDate = new Date(currentDate.getTime());
        subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + 1);
        break;
      case "yearly":
      case "year":
      case "1year":
        subscriptionEndDate = new Date(currentDate.getTime());
        subscriptionEndDate.setFullYear(subscriptionEndDate.getFullYear() + 1);
        break;
      case "weekly":
      case "week":
      case "1week":
        subscriptionEndDate = new Date(currentDate.getTime());
        subscriptionEndDate.setDate(subscriptionEndDate.getDate() + 7);
        break;
      case "daily":
      case "day":
      case "1day":
        subscriptionEndDate = new Date(currentDate.getTime());
        subscriptionEndDate.setDate(subscriptionEndDate.getDate() + 1);
        break;
      default:
        console.log("Unknown duration:", duration, "defaulting to monthly");
        subscriptionEndDate = new Date(currentDate.getTime());
        subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + 1);
    }

    const updateData = {
      packageTime: paymentRecord.packageDuration,
      plan: paymentRecord.packageType,
    };

    console.log("Updating user with data:", updateData);

    const updatedUser = await User.findByIdAndUpdate(
      paymentRecord.userId,
      updateData,
      { new: true, runValidators: true }
    );

    if (updatedUser) {
      console.log(
        `✅ User ${paymentRecord.userId} subscription updated successfully`
      );
      console.log("Updated subscription details:", {
        subscriptionType: updatedUser.subscriptionType,
        subscriptionStatus: updatedUser.subscriptionStatus,
        subscriptionEndDate: updatedUser.subscriptionEndDate,
      });
    } else {
      console.error(
        "❌ Failed to update user subscription - user not found after update"
      );
    }
  } catch (error) {
    console.error("❌ Error updating user subscription:", error);
    console.error("Error details:", error.message);
    console.error("Stack trace:", error.stack);
  }
};

const handlePaymentSuccess = async (req, res) => {
  try {
    const { token, PayerID } = req.query;

    if (!token) {
      return res.status(400).json({ error: "Missing payment token" });
    }

    const paymentRecord = await PaymentHistory.findOne({
      paypalOrderId: token,
      status: { $in: ["pending", "approved"] },
    });

    if (!paymentRecord) {
      return res.status(404).json({ error: "Payment record not found" });
    }

    const { accessToken, baseURL } = await getPayPalAccessToken();

    const captureResponse = await axios.post(
      `${baseURL}/v2/checkout/orders/${token}/capture`,
      {},
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (captureResponse.data.status === "COMPLETED") {
      await PaymentHistory.findByIdAndUpdate(paymentRecord._id, {
        status: "completed",
        paypalPaymentId: captureResponse.data.id,
        completedAt: new Date(),
        $set: {
          "paypalDetails.captureData": captureResponse.data,
          "paypalDetails.completedAt": new Date(),
        },
      });

      await updateUserSubscription(paymentRecord);

      res.json({
        success: true,
        message: "Payment completed successfully",
        paymentId: captureResponse.data.id,
      });
    } else {
      res.status(400).json({ error: "Payment capture failed" });
    }
  } catch (error) {
    console.error("Error handling payment success:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// get All Payment History
const getAllOrderHistory = async (req, res) => {
  try {
    const documents = await PaymentHistory.find();

    if (documents.length > 0) {
      res.status(200).json({
        success: true,
        message: "Order history retrieved successfully",
        data: documents,
      });
    } else {
      res.status(404).json({
        success: false,
        message: "No order history found",
        data: [],
      });
    }
  } catch (error) {
    console.error("Error retrieving order history:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export {
  payPalPaymentProcessing,
  paypalWebhookHandler,
  updateUserSubscription,
  handlePaymentSuccess,
  getAllOrderHistory,
};
