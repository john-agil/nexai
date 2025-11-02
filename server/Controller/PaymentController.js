import Stripe from "stripe";
import stripeSettingModel from "../DataModel/StripeSettingModel.js";

async function getStripeSecretKey() {
  try {
    const settings = await stripeSettingModel.findOne();
    return settings ? settings.stripeSecretKey : null;
  } catch (error) {
    console.error("Error fetching Stripe secret key:", error);
    return null;
  }
}

// Stripe payment processing
const stripeMethod = async (req, res) => {
  try {
    const stripeInfo = await stripeSettingModel.findOne();

    if (!stripeInfo) {
      return res.status(400).json({ error: "Stripe settings not configured" });
    }

    const { price, packageDuration, packageType, paymentMethod, stripeIcon } =
      req.body;

    // Validate required fields
    if (!price || !packageType) {
      return res
        .status(400)
        .json({ error: "Missing required fields: price and packageType" });
    }

    const stripeSecretKey = await getStripeSecretKey();
    if (!stripeSecretKey) {
      return res.status(500).json({ error: "Stripe secret key not found" });
    }

    const stripeClient = Stripe(stripeSecretKey);
    const unitAmountCents = Math.round(price * 100); // Ensure integer

    // Create product
    const product = await stripeClient.products.create({
      name: `Selected Package: ${packageType}`,
      metadata: {
        packageType,
        packageDuration: packageDuration || "",
        paymentMethod: paymentMethod || "",
        stripeIcon: stripeIcon || "",
      },
    });

    // Create price
    const priceObject = await stripeClient.prices.create({
      unit_amount: unitAmountCents,
      currency: "usd",
      product: product.id,
      metadata: {
        packageType,
        packageDuration: packageDuration || "",
        amountUsd: price.toString(),
        paymentMethod: paymentMethod || "",
        stripeIcon: stripeIcon || "",
      },
    });

    // Create checkout session
    const session = await stripeClient.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price: priceObject.id,
          quantity: 1,
        },
      ],
      success_url: stripeInfo.stripeSuccessURL,
      cancel_url: stripeInfo.stripeCancelURL,
      metadata: {
        packageType,
        packageDuration: packageDuration || "",
        amountUsd: price.toString(),
        paymentMethod: paymentMethod || "",
        stripeIcon: stripeIcon || "",
      },
    });

    res.json({ id: session.id });
  } catch (error) {
    console.error("Error creating Stripe session:", error);
    res.status(500).json({ error: "Failed to create Stripe session" });
  }
};


const getStripeDataAdmin = async (req, res) => {
  try {
    const documents = await stripeSettingModel.aggregate([
      {
        $project: {
          stripeClientKey: 1,
          stripeSuccessURL: 1,
          stripeCancelURL: 1,
          _id: 0,
        },
      },
    ]);

    if (documents.length > 0) {
      res.status(200).json({
        message: "Stripe settings retrieved successfully",
        data: documents,
      });
    } else {
      res.status(404).json({ message: "No Stripe settings found" });
    }
  } catch (error) {
    console.error("Error retrieving Stripe settings:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export { stripeMethod, getStripeDataAdmin };
