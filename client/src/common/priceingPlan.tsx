import React, { useEffect, useState } from "react";
import images from "../assets/image/Home-02/AllIamge";
import { useNavigate } from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";
import { getToken } from "../utils/Session";
import axiosInstance from "../utils/baseUrl";
import { useUserStore } from "../zustand/userDetailsStore";
import { apiConfig } from "../utils/apiConfig";
interface PricingPlan {
  title: string;
  prices: {
    yearly: string;
    monthly: string;
    lifetime: string;
  };

  description: string;
  popular?: boolean;
  features: { title: string; value: string | number }[];
  packageType?: string;
  planId?: string;
}

interface ApiPlanData {
  [key: string]: any;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  price?: number;
  duration?: string;
  popular?: boolean;
  isPopular?: boolean;
  packageType?: string;
}

const PricingTable: React.FC = () => {
  const userData = useUserStore((state) => state.userData);
  const navigate = useNavigate();
  const token = getToken();

  const [billingCycle, setBillingCycle] = useState<
    "monthly" | "yearly" | "lifetime"
  >("monthly");

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PricingPlan | null>(null);
  const [stripeData, setStripeData] = useState<any[]>([]);
  const [monthlyData, setMonthlyData] = useState<ApiPlanData[]>([]);
  const [yearlyData, setYearlyData] = useState<ApiPlanData[]>([]);
  const [lifetimeData, setLifetimeData] = useState<ApiPlanData[]>([]);
  const [dynamicPricingPlans, setDynamicPricingPlans] = useState<PricingPlan[]>(
    []
  );
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  useEffect(() => {
    const fetchStripeData = async () => {
      try {
        const response = await axiosInstance.get("/getStripeDataAdmin");

        setStripeData(response.data.data);
      } catch (error) {
        console.error("Error fetching Stripe data:", error);
      }
    };
    fetchStripeData();
  }, []);

  useEffect(() => {
    const fetchPlanList = async () => {
      try {
        const res = await axiosInstance.get("/package-list");
        const data = res.data;
        console.log("pacekge", data);
        if (data.MonthlyData) setMonthlyData(data.MonthlyData);
        if (data.YarelyData) setYearlyData(data.YarelyData);
        if (data.lifeTimeData) setLifetimeData(data.lifeTimeData);
        sessionStorage.setItem("pricingData", JSON.stringify(data));
      } catch (error) {
        console.error("Fetch failed", error);
      }
    };
    fetchPlanList();
  }, []);

  const formatTitle = (key: string) => {
    const spaced = key.replace(/([A-Z])/g, " $1").trim();
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
  };

  useEffect(() => {
    const transformDataToPricingPlans = () => {
      let currentData: ApiPlanData[] = [];

      switch (billingCycle) {
        case "monthly":
          currentData = monthlyData;
          break;
        case "yearly":
          currentData = yearlyData;
          break;
        case "lifetime":
          currentData = lifetimeData;
          break;
        default:
          currentData = monthlyData;
      }

      const ignoreKeys = [
        "_id",
        "id",
        "name",
        "title",
        "description",
        "price",
        "duration",
        "popular",
        "isPopular",
        "packageCurrency",
        "packageDuration",
        "createDate",
        "selectedPremium",
        "selectedVIP",
        "active",
        "data",
        "packageType",
        "isDeleted",
        "updateDate",
        "createdAt",
        "updatedAt",
        "__v",
      ];

      const plansArray: PricingPlan[] = currentData.map((plan) => {
        const features = Object.entries(plan)
          .filter(
            ([key, value]) =>
              !ignoreKeys.includes(key) &&
              typeof value !== "object" &&
              value !== null &&
              value !== undefined &&
              value !== ""
          )
          .map(([key, value]) => ({
            title: formatTitle(key),
            value,
          }));

        const priceStr = plan.price?.toFixed(0) || "0.0";

        return {
          planId: plan.id || plan._id,
          packageType: plan.packageType || `Plan ${plan.id}`,
          title: plan.title || plan.name || `Plan ${plan.id}`,
          description: plan.description || "AI-powered features included",
          popular: plan.popular || plan.isPopular || false,
          prices: {
            monthly: billingCycle === "monthly" ? priceStr : "0",
            yearly: billingCycle === "yearly" ? priceStr : "0",
            lifetime: billingCycle === "lifetime" ? priceStr : "0",
          },
          features,
        };
      });

      plansArray.sort((a, b) => {
        const priceA = parseFloat(a.prices[billingCycle]) || 0;
        const priceB = parseFloat(b.prices[billingCycle]) || 0;
        return priceA - priceB;
      });

      setDynamicPricingPlans(plansArray);
    };

    transformDataToPricingPlans();
  }, [monthlyData, yearlyData, lifetimeData, billingCycle]);

  const handleGetStarted = (plan: PricingPlan) => {
    console.log("Get Started clicked for plan:", plan.title);
    setSelectedPlan(plan);
    setShowPaymentModal(true);
    setIsProcessingPayment(false);
  };

  const closeModal = () => {
    if (!isProcessingPayment) {
      setShowPaymentModal(false);
      setSelectedPlan(null);
    }
  };

  const makePayment = async (paymentMethod: "stripe" | "paypal") => {
    if (!selectedPlan) return;

    if (!token) {
      navigate("/login");
      return;
    }

    setIsProcessingPayment(true);
    const currentPrice = selectedPlan.prices[billingCycle];

    try {
      if (paymentMethod === "stripe") {
        const stripe = await loadStripe(stripeData[0]?.stripeClientKey);

        const body = {
          price: parseFloat(currentPrice),
          packageDuration: billingCycle,
          packageType: selectedPlan.packageType,
          planId: selectedPlan.planId,
          planTitle: selectedPlan.title,
          planDescription: selectedPlan.description,
          userId: userData?._id,
          paymentMethod: "Stripe",
          stripeIcon: '<i class="fa-brands fa-stripe-s"></i>',
        };

        const response = await fetch(
          `${apiConfig.apiUrl}/payment-checkout-stripe`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(body),
          }
        );

        const session = await response.json();

        if (session.id) {
          const result = await stripe?.redirectToCheckout({
            sessionId: session.id,
          });

          if (result?.error) {
            console.error("Stripe error:", result.error);
            setIsProcessingPayment(false);
          }
        } else {
          console.error("No session ID received");
          setIsProcessingPayment(false);
        }
      } else if (paymentMethod === "paypal") {
        const body = {
          price: parseFloat(currentPrice),
          packageDuration: billingCycle,
          packageType: selectedPlan.packageType,
          planId: selectedPlan.planId,
          planTitle: selectedPlan.title,
          planDescription: selectedPlan.description,
          userId: userData?._id,
          paymentMethod: "PayPal",
        };

        const response = await fetch(
          `${apiConfig.imageUrl}/open-paypal-processing-method`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(body),
          }
        );

        const session = await response.json();

        if (session.paymentOfData) {
          window.location.href = session.paymentOfData;
        } else {
          console.error("No approval URL received");
          setIsProcessingPayment(false);
        }
      }
    } catch (error) {
      console.error("Error making payment:", error);
      setIsProcessingPayment(false);
    }
  };

  return (
    <>
      <div className="pricing-section">
        <div className="container">
          <div className="billing-toggle">
            <button
              className={billingCycle === "monthly" ? "active" : ""}
              onClick={() => setBillingCycle("monthly")}
            >
              Monthly
            </button>
            <button
              className={billingCycle === "yearly" ? "active" : ""}
              onClick={() => setBillingCycle("yearly")}
            >
              Yearly
            </button>
            <button
              className={billingCycle === "lifetime" ? "active" : ""}
              onClick={() => setBillingCycle("lifetime")}
            >
              Lifetime
            </button>
          </div>

          <div className="pricing-cards">
            {dynamicPricingPlans.length > 0 ? (
              dynamicPricingPlans.map((plan, index) => (
                <div
                  key={index}
                  className={`pricing-card ${plan.popular ? "popular" : ""}`}
                >
                  {plan.popular && (
                    <div className="popular-service-section-button">
                      <button>Popular</button>
                    </div>
                  )}
                  <h3 className="plan-title">{plan.packageType}</h3>
                  <p className="plan-description">{plan.description}</p>

                  <div className="price-container">
                    <span className="currency">$</span>
                    <span className="price">{plan.prices[billingCycle]}</span>
                    <span className="billing-period">
                      {billingCycle === "monthly"
                        ? "/month"
                        : billingCycle === "yearly"
                        ? "/year"
                        : billingCycle === "lifetime"
                        ? "/lifetime"
                        : ""}
                    </span>
                  </div>

                  <button
                    className="get-started-btn"
                    onClick={() => handleGetStarted(plan)}
                  >
                    Get Started
                  </button>

                  <div className="features-list">
                    {plan.features.map((feature, idx) => (
                      <div key={idx} className="feature-item">
                        <img
                          src={images.Checkmark}
                          alt="Check"
                          className="checkout-icon"
                        />
                        <span>
                          {feature.title}: {feature.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="loading-state">
                <p>Loading pricing plans...</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedPlan && (
        <div className="payment-modal-overlay" onClick={closeModal}>
          <div className="payment-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Choose Payment Method</h2>
              <button
                className="close-btn"
                onClick={closeModal}
                disabled={isProcessingPayment}
              >
                ×
              </button>
            </div>

            <div className="modal-body">
              <div className="selected-plan-info">
                <h3>{selectedPlan.title}</h3>
                <div className="plan-price">
                  <span className="price-amount">
                    ${selectedPlan.prices[billingCycle]}
                  </span>
                  <span className="billing-cycle">
                    {billingCycle === "monthly"
                      ? "/month"
                      : billingCycle === "yearly"
                      ? "/year"
                      : billingCycle === "lifetime"
                      ? "/lifetime"
                      : "one-time"}
                  </span>
                </div>
              </div>

              <div className="payment-options">
                <button
                  className="payment-btn stripe-btn"
                  onClick={() => makePayment("stripe")}
                  disabled={isProcessingPayment}
                >
                  <div className="payment-icon">
                    <i className="fa-brands fa-stripe-s"></i>
                  </div>
                  <div className="payment-text">
                    <span className="payment-title">
                      {isProcessingPayment
                        ? "Processing..."
                        : "Pay with Stripe"}
                    </span>
                    <span className="payment-subtitle">
                      Credit Card, Debit Card
                    </span>
                  </div>
                </button>

                <button
                  className="payment-btn paypal-btn"
                  onClick={() => makePayment("paypal")}
                  disabled={isProcessingPayment}
                >
                  <div className="payment-icon">
                    <i className="fa-brands fa-paypal"></i>
                  </div>
                  <div className="payment-text">
                    <span className="payment-title">
                      {isProcessingPayment
                        ? "Processing..."
                        : "Pay with PayPal"}
                    </span>
                    <span className="payment-subtitle">
                      PayPal Balance, Bank Account
                    </span>
                  </div>
                </button>
              </div>

              <div className="security-info">
                <i className="fa-solid fa-lock"></i>
                <span>Your payment information is secure and encrypted</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PricingTable;
