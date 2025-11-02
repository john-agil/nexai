import stripe from "stripe";
import nodemailer from "nodemailer";
import stripeSettingModel from "../DataModel/StripeSettingModel.js";
import stripeModel from "../DataModel/StripeDataModel.js";
import SMTPModel from "../DataModel/SMTPModel.js";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import BlingDataModel from "../DataModel/StripeDataModel.js";

async function getStripeSecretKey() {
  try {
    const settings = await stripeSettingModel.findOne();
    return settings ? settings.stripeSecretKey : null;
  } catch (error) {
    console.error("Error fetching Stripe secret key:", error);
    return null;
  }
}

export async function stripeWebhook(req, res) {
  const smtpInformation = await SMTPModel.findOne();
  const stripeInfo = await stripeSettingModel.findOne();
  const stripeSecretKey = await getStripeSecretKey();
  const stripeClient = stripe(stripeSecretKey);

  const sig = req.headers["stripe-signature"];
  const endpointSecret = stripeInfo.stripeSignature;

  let event;
  try {
    event = stripeClient.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error("⚠️ Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  switch (event.type) {
    case "checkout.session.completed":
      const session = event.data.object;
      console.log("✅ Checkout session completed:", session);

      const {
        customer_details,
        payment_status,
        status,
        currency,
        amount_total,
        metadata,
      } = session;
      const { email, name } = customer_details;
      const { packageType, packageDuration, paymentMethod, stripeIcon } =
        metadata;
      const formattedBasePrice = (amount_total / 100).toFixed(2);

      try {
        // Save Stripe Payment Data
        const newStripeMedia = new stripeModel({
          email,
          userName: name,
          paymentStatus: payment_status,
          paymentProcess: status,
          currency,
          paymentPrice: formattedBasePrice,
          packageName: packageType,
          packageDuration,
          paymentMethod,
          stipeIcon: stripeIcon,
          createDate: new Date(),
        });

        await newStripeMedia.save();
        console.log("💾 Payment data saved successfully.");

        // Auto Update BlingDataModel Order Status
        const updatedOrder = await BlingDataModel.findOneAndUpdate(
          { email },
          { orderStatus: "confirm" },
          { new: true }
        );

        if (!updatedOrder) {
          console.warn("⚠️ Order not found for this email:", email);
        }

        // Auto Update User Plan
        const user = await userModel.findOne({ email });

        if (user) {
          const packageDetailsDoc = await packageModel.findOne({
            packageDuration,
            packageType,
          });

          if (packageDetailsDoc) {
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

            await user.save();
            console.log("🔄 User plan updated successfully.");
          } else {
            console.warn(
              "⚠️ Package details not found for:",
              packageType,
              packageDuration
            );
          }
        } else {
          console.warn("⚠️ User not found with email:", email);
        }

        // Send Payment Success Email
        const transporter = nodemailer.createTransport({
          host: smtpInformation.smtpHost,
          port: smtpInformation.smtpPort,
          secure: true,
          auth: {
            user: smtpInformation.smtpSenderEmail,
            pass: smtpInformation.smtpPassword,
          },
        });

        const mailOptions = {
          from: `SmartAI Writing Tools <${smtpInformation.smtpSenderEmail}>`,
          to: email,
          subject: "Thanks for your payment!",
          html: `<html><body><h2>Thank you ${name}!</h2><p>Your payment of ${formattedBasePrice} ${currency.toUpperCase()} is successful. Enjoy your ${packageType} plan!</p></body></html>`,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("📧 Email sent successfully:", info.messageId);
      } catch (error) {
        console.error("❌ Error in processing checkout session:", error);
      }

      break;

    case "payment_intent.succeeded":
      const paymentIntent = event.data.object;
      console.log("💳 Payment intent succeeded:", paymentIntent);
      break;

    default:
      console.log(`🔔 Unhandled event type: ${event.type}`);
  }

  res.status(200).end();
}
