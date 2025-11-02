const axios = require("axios");

exports.verifyWebhookSignature = async (headers, webhookEvent) => {
  try {
    const verifyEndpoint =
      "https://api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature";
    const webhookId = "4BX97959MR8833324";

    const {
      "paypal-auth-algo": auth_algo,
      "paypal-cert-url": cert_url,
      "paypal-transmission-id": transmission_id,
      "paypal-transmission-sig": transmission_sig,
      "paypal-transmission-time": transmission_time,
    } = headers;

    if (
      !auth_algo ||
      !cert_url ||
      !transmission_id ||
      !transmission_sig ||
      !transmission_time ||
      !webhookId
    ) {
      console.error("Missing required parameters in headers");
      return false;
    }

    const payload = {
      auth_algo,
      cert_url,
      transmission_id,
      transmission_sig,
      transmission_time,
      webhook_id: webhookId,
      webhook_event: webhookEvent,
    };

    const response = await axios.post(verifyEndpoint, payload, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer Aa3zhgdKERtB4tcA.kTvAagxGiJIASBadz0w00FJbBSyzhqHgtrgVNAf`, // move to env later
      },
    });

    const verificationResult = response.data;
    console.log("Verification result:", verificationResult);
    return verificationResult.verification_status === "SUCCESS";
  } catch (error) {
    console.error("Error verifying webhook signature:", error.message);
    return false;
  }
};
