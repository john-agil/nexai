import React, { useEffect, useState } from "react";
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaHome,
  FaDownload,
  FaEnvelope,
} from "react-icons/fa";
import "../../../assets/css/userDashboard/PaymentSUcessPage.css";

interface PaymentResult {
  success: boolean;
  error?: string;
  transactionId?: string;
  amount?: string;
  currency?: string;
  email?: string;
  paymentId?: string;
}

const PaymentSuccess: React.FC = () => {
  const [status, setStatus] = useState<"success" | "error">("success");
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(
    null
  );
  const [countdown, setCountdown] = useState<number>(30);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");
    const payerID = urlParams.get("PayerID");

    if (token && payerID) {
      handlePaymentSuccess(token, payerID);
    } else {
      setStatus("error");
      setPaymentResult({ success: false, error: "Missing payment parameters" });
    }
  }, []);

  // Auto redirect countdown
  useEffect(() => {
    if (status === "success" && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && status === "success") {
      window.location.href = "/dashboard";
    }
  }, [countdown, status]);

  const handlePaymentSuccess = async (
    token: string,
    payerID: string
  ): Promise<void> => {
    try {
      const response = await fetch(
        `http://localhost:8080/paypal/success?token=${token}&PayerID=${payerID}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        }
      );

      const result: PaymentResult = await response.json();

      if (response.status === 200) {
        setStatus("success");
        setPaymentResult({
          success: true,
          transactionId:
            result.paymentId || result.transactionId || "TXN" + Date.now(),
          amount: result.amount,
          currency: result.currency,
          email: result.email,
        });
      } else {
        setStatus("error");
        setPaymentResult(result);
      }
    } catch (error) {
      console.error("Payment processing error:", error);
      setStatus("error");
      setPaymentResult({
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Network error. Please check your connection and try again.",
      });
    }
  };

  const handleDownloadReceipt = (): void => {
    if (paymentResult?.transactionId) {
      const receiptData = `
        Payment Receipt
        Transaction ID: ${paymentResult.transactionId}
        Amount: ${paymentResult.currency}${paymentResult.amount}
        Date: ${new Date().toLocaleString()}
        Email: ${paymentResult.email}
        Status: Completed
      `;

      const blob = new Blob([receiptData], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `receipt-${paymentResult.transactionId}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleGoToDashboard = (): void => {
    window.location.href = "/dashboard";
  };

  const handleContactSupport = (): void => {
    window.location.href = "/contact";
  };

  const handleTryAgain = (): void => {
    window.location.href = "/pricing";
  };

  if (status === "success") {
    return (
      <div className="payment-success-bg">
        <div className="floating-elements">
          <div className="floating-circle"></div>
          <div className="floating-circle"></div>
          <div className="floating-circle"></div>
        </div>

        <div className="payment-card">
          <div className="icon-container success-icon">
            <FaCheckCircle className="text-4xl text-white" />
          </div>

          <h1 className="main-title">Payment Successful!</h1>
          <p className="subtitle">
            🎉 Thank you! Your subscription is now active.
          </p>

          {paymentResult && (
            <div className="transaction-details">
              <div className="detail-row">
                <span className="detail-label">Transaction ID:</span>
                <span className="detail-value">
                  {paymentResult.transactionId}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Amount:</span>
                <span className="detail-value amount-value">
                  {paymentResult.currency}
                  {paymentResult.amount}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Email:</span>
                <span className="detail-value">{paymentResult.email}</span>
              </div>
            </div>
          )}

          <div className="button-container">
            <button
              onClick={handleGoToDashboard}
              className="btn-payment-dashboard btn-primary"
            >
              <FaHome />
              Go to Dashboard
            </button>

            <button
              onClick={handleDownloadReceipt}
              className="btn-payment-dashboard btn-secondary"
            >
              <FaDownload />
              Download Receipt
            </button>
          </div>

          <div className="countdown">
            Redirecting to dashboard in {countdown} seconds...
          </div>

          <div className="alert alert-success">
            <FaEnvelope className="inline mr-2" />
            Confirmation email sent to your registered address.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="payment-error-bg">
      <div className="floating-elements">
        <div className="floating-circle"></div>
        <div className="floating-circle"></div>
        <div className="floating-circle"></div>
      </div>

      <div className="payment-card">
        <div className="icon-container payment-error-icon">
          <FaExclamationTriangle />
        </div>

        <h1 className="main-title">Payment Failed</h1>
        <p className="subtitle">
          We encountered an issue processing your payment.
        </p>

        {paymentResult?.error && (
          <div className="alert alert-error">
            <strong>Error:</strong> {paymentResult.error}
          </div>
        )}

        <div className="button-container">
          <button
            onClick={handleTryAgain}
            className="btn-payment-dashboard btn-primary"
          >
            Try Again
          </button>

          <button
            onClick={handleContactSupport}
            className="btn-payment-dashboard btn-secondary"
          >
            <FaEnvelope />
            Contact Support
          </button>
        </div>

        <div className="alert alert-warning">
          Need help? Our support team is available 24/7 to assist you.
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
