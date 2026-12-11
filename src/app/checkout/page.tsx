"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Tag,
  X,
} from "lucide-react";
import { getCurrentUserId } from "@/lib/currentSession";
import { getRegisteredUsers } from "@/lib/authStore";
import { CouponCode, findActiveCoupon, recordCouponUsage, saveCoupons } from "@/lib/couponStore";
import { updateSubscriptionInAppwrite } from "@/lib/appwriteSync";

interface PlanOption {
  id: string;
  name: string;
  badge: string;
  amount: number;
  mrp: number | null;
  period: string;
  description: string;
  features: string[];
}

const CHECKOUT_PLANS: Record<string, PlanOption> = {
  starter: {
    id: "starter",
    name: "STARTER",
    badge: "FREE PLAN",
    amount: 0,
    mrp: null,
    period: "Free forever",
    description: "For small farms getting started with digital farm management.",
    features: [
      "1 farm location",
      "1 store",
      "Basic farm dashboard",
      "Real-time farm weather",
      "Up to 2 team members",
    ],
  },
  pro: {
    id: "pro",
    name: "PRO",
    badge: "POPULAR PLAN",
    amount: 2999,
    mrp: 5999,
    period: "/ year",
    description: "For growing farms managing operations, inventory and teams.",
    features: [
      "Up to 2 farm locations",
      "Up to 4 stores",
      "Advisory & alerts",
      "Complete inventory & expiry alerts",
      "Equipment & crop management",
      "Team management – up to 5 members",
    ],
  },
  prime: {
    id: "prime",
    name: "PRIME",
    badge: "ADVANCED PLAN",
    amount: 7999,
    mrp: 13999,
    period: "/ year",
    description: "For commercial farms and multi-farm operators.",
    features: [
      "Up to 5 farm locations",
      "Up to 10 stores",
      "All core Khetivo modules",
      "Advanced farm-wise & consolidated analytics",
      "Detailed financial, production & input reports",
      "Advanced team and workforce management",
    ],
  },
};

interface CouponDef {
  code: string;
  type: "percent" | "flat";
  value: number;
  label: string;
}

const COUPONS: Record<string, CouponDef> = {
  KHETIVO10: { code: "KHETIVO10", type: "percent", value: 10, label: "10% off" },
  KHETIVO20: { code: "KHETIVO20", type: "percent", value: 20, label: "20% off" },
  FARMER50: { code: "FARMER50", type: "percent", value: 50, label: "50% off" },
  SAVE500: { code: "SAVE500", type: "flat", value: 500, label: "₹500 flat off" },
};

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true));
      existingScript.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPlan = (searchParams.get("plan") || "pro").toLowerCase();
  const isMobileSource = searchParams.get("source") === "mobile";

  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    CHECKOUT_PLANS[initialPlan] ? initialPlan : "pro"
  );
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const paramPlan = (searchParams.get("plan") || "").toLowerCase();
    if (paramPlan && CHECKOUT_PLANS[paramPlan]) {
      setSelectedPlanId(paramPlan);
    }
  }, [searchParams]);

  useEffect(() => {
    fetch("/api/appwrite/coupons")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.coupons)) {
          saveCoupons(data.coupons);
        }
      })
      .catch(() => {});
  }, []);

  const plan = CHECKOUT_PLANS[selectedPlanId] || CHECKOUT_PLANS.pro;

  const { discountAmount, finalAmount } = useMemo(() => {
    if (!appliedCoupon || plan.amount <= 0) {
      return { discountAmount: 0, finalAmount: plan.amount };
    }
    const rawDiscount =
      appliedCoupon.type === "percent"
        ? Math.round((plan.amount * appliedCoupon.value) / 100)
        : appliedCoupon.value;
    const clampedDiscount = Math.min(plan.amount, Math.max(0, rawDiscount));
    return {
      discountAmount: clampedDiscount,
      finalAmount: Math.max(0, plan.amount - clampedDiscount),
    };
  }, [appliedCoupon, plan.amount]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");
    setCouponSuccess("");

    const normalized = couponInput.trim().toUpperCase();
    if (!normalized) {
      setCouponError("Please enter a coupon code.");
      return;
    }

    const found = findActiveCoupon(normalized);
    if (!found) {
      setCouponError("Invalid or expired coupon code.");
      return;
    }

    if (plan.amount === 0) {
      setCouponError("Coupons cannot be applied to the free Starter plan.");
      return;
    }

    setAppliedCoupon(found);
    setCouponSuccess(`Coupon ${found.code} applied (${found.label})!`);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
    setCouponSuccess("");
  };

  const handleCheckout = async () => {
    setStatusMessage(null);

    const uid = getCurrentUserId();
    if (!uid || uid === "usr_guest" || uid === "usr_default_farmer") {
      router.push(`/login?redirect=${encodeURIComponent(`/checkout?plan=${plan.id}`)}`);
      return;
    }

    const user = getRegisteredUsers().find((u) => u.id === uid);

    if (finalAmount <= 0) {
      if (appliedCoupon) {
        recordCouponUsage(appliedCoupon.code);
        fetch("/api/appwrite/coupons", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "redeem", code: appliedCoupon.code }),
        }).catch(() => {});
      }
      await updateSubscriptionInAppwrite({
        userId: uid,
        planTier: plan.id,
        maxAcres: plan.id === "prime" ? 50 : plan.id === "pro" ? 25 : 5,
        annualFee: 0,
        paymentMethod: appliedCoupon ? `Coupon (${appliedCoupon.code})` : "Free",
      });
      if (typeof window !== "undefined") {
        localStorage.setItem(`khetivo_active_plan_${uid}`, plan.id);
      }
      setStatusMessage({
        type: "success",
        text: `${plan.name} plan activated! Redirecting${isMobileSource ? " to Khetivo app" : " to dashboard"}...`,
      });
      setTimeout(() => {
        if (isMobileSource && typeof window !== "undefined") {
          window.location.href = `khetivo://subscription-success?plan=${encodeURIComponent(plan.id)}&status=active`;
        } else {
          router.push(`/dashboard?payment=success&plan=${encodeURIComponent(plan.name)}`);
        }
      }, 1200);
      return;
    }

    setIsProcessing(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !(window as any).Razorpay) {
        setStatusMessage({
          type: "error",
          text: "Unable to load Razorpay gateway. Please check your connection and try again.",
        });
        setIsProcessing(false);
        return;
      }

      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: finalAmount,
          currency: "INR",
          planName: plan.name,
          couponCode: appliedCoupon?.code || undefined,
          receipt: `khetivo_${plan.id}_${Date.now()}`,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData?.success || !orderData?.orderId) {
        setStatusMessage({
          type: "error",
          text: orderData?.message || "Failed to initialize payment order.",
        });
        setIsProcessing(false);
        return;
      }

      const options = {
        key:
          orderData.keyId ||
          process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
          "rzp_test_U2pWJ8lM7zk2AU",
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Khetivo AgTech",
        description: `${plan.name} Plan (${plan.period})${
          appliedCoupon ? ` - Coupon: ${appliedCoupon.code}` : ""
        }`,
        order_id: orderData.orderId,
        prefill: {
          name: user?.name || "Khetivo Farmer",
          email: user?.email || "",
          contact: user?.phone || "",
        },
        theme: { color: "#0C4B32" },
        handler: async (response: any) => {
          try {
            const verifyRes = await fetch("/api/razorpay/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planId: plan.id,
                billingCycle: "annual",
                userId: uid,
                amount: finalAmount,
                maxAcres: plan.id === "prime" ? 50 : plan.id === "pro" ? 25 : 5,
                farmerName:
                  user?.name ||
                  (typeof window !== "undefined" && localStorage.getItem("khetivo_user_name")) ||
                  "Khetivo Farmer",
                userEmail:
                  user?.email ||
                  (typeof window !== "undefined" && localStorage.getItem("khetivo_user_email")) ||
                  undefined,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              setStatusMessage({
                type: "error",
                text: verifyData?.message || "Payment verification failed.",
              });
              setIsProcessing(false);
              return;
            }

            if (typeof window !== "undefined") {
              localStorage.setItem(`khetivo_active_plan_${uid}`, plan.id);
              const existingInvs = JSON.parse(localStorage.getItem(`khetivo_invoices_${uid}`) || "[]");
              const newInv = verifyData.invoice || {
                id: `inv-${Date.now()}`,
                invoiceNo: `KH-RZP-${String(response.razorpay_payment_id || "").slice(-6)}`,
                date: new Date().toISOString().split("T")[0],
                planName: `${plan.name} (Annual)`,
                amount: finalAmount,
                paymentMethod: `Razorpay (${String(response.razorpay_payment_id || "").slice(-6)})`,
                status: "Paid",
              };
              localStorage.setItem(`khetivo_invoices_${uid}`, JSON.stringify([newInv, ...existingInvs]));
            }
            if (appliedCoupon) {
              recordCouponUsage(appliedCoupon.code);
              fetch("/api/appwrite/coupons", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "redeem", code: appliedCoupon.code }),
              }).catch(() => {});
            }
            setStatusMessage({
              type: "success",
              text: `Payment successful! ${plan.name} plan activated. Redirecting${isMobileSource ? " to Khetivo app" : ""}...`,
            });
            setTimeout(() => {
              if (isMobileSource && typeof window !== "undefined") {
                window.location.href = `khetivo://subscription-success?plan=${encodeURIComponent(plan.id)}&status=active`;
              } else {
                router.push(`/dashboard?payment=success&plan=${encodeURIComponent(plan.name)}`);
              }
            }, 1200);
          } catch {
            setStatusMessage({
              type: "error",
              text: "Error verifying payment. Please contact support.",
            });
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Something went wrong while starting checkout.",
      });
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFDF9] text-[#26352D]">
      <header className="border-b border-[#DCE6DE] bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0C4B32] hover:text-[#278449] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Pricing
          </Link>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#55685D]">
            <ShieldCheck className="w-4 h-4 text-[#278449]" />
            Secure Razorpay Checkout
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F3EB] text-[#0C4B32] text-xs font-bold tracking-wide">
            SUBSCRIPTION CHECKOUT
          </span>
          <h1 className="text-3xl font-extrabold text-[#0C4B32] mt-3">
            Complete your Khetivo subscription
          </h1>
          <p className="text-sm text-[#55685D] mt-1">
            Review your selected plan, apply a discount coupon if you have one, and proceed to payment.
          </p>
        </div>

        {statusMessage && (
          <div
            className={`mb-6 rounded-xl px-4 py-3 text-sm font-medium border ${
              statusMessage.type === "success"
                ? "bg-[#E8F3EB] border-[#278449]/30 text-[#0C4B32]"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Plan Selection & Details */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#DCE6DE] rounded-2xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-[#0C4B32] mb-4">
                1. Choose or confirm your plan
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {Object.values(CHECKOUT_PLANS).map((item) => {
                  const active = item.id === plan.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlanId(item.id);
                        setCouponError("");
                      }}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? "border-[#0C4B32] bg-[#F4F8F4] ring-2 ring-[#0C4B32]/15"
                          : "border-[#DCE6DE] bg-white hover:border-[#278449]/50"
                      }`}
                    >
                      <div className="text-[10px] font-bold tracking-wider text-[#278449]">
                        {item.badge}
                      </div>
                      <div className="text-base font-extrabold text-[#0C4B32] mt-1">
                        {item.name}
                      </div>
                      <div className="text-sm font-bold text-[#26352D] mt-2">
                        {item.amount === 0
                          ? "Free"
                          : `₹${item.amount.toLocaleString("en-IN")}`}
                        {item.amount > 0 && (
                          <span className="text-xs font-normal text-[#55685D]">
                            {" "}
                            {item.period}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-[#DCE6DE] rounded-2xl p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-[#278449]">
                    {plan.badge}
                  </span>
                  <h3 className="text-xl font-extrabold text-[#0C4B32] mt-0.5">
                    Khetivo {plan.name}
                  </h3>
                  <p className="text-sm text-[#55685D] mt-1">{plan.description}</p>
                </div>
                <div className="text-right shrink-0">
                  {plan.mrp && (
                    <div className="text-xs text-[#55685D] line-through">
                      ₹{plan.mrp.toLocaleString("en-IN")}
                    </div>
                  )}
                  <div className="text-2xl font-extrabold text-[#0C4B32]">
                    {plan.amount === 0
                      ? "Free"
                      : `₹${plan.amount.toLocaleString("en-IN")}`}
                  </div>
                  <div className="text-xs text-[#55685D]">{plan.period}</div>
                </div>
              </div>

              <ul className="mt-5 pt-5 border-t border-[#DCE6DE] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-xs text-[#26352D]">
                    <Check className="w-4 h-4 text-[#278449] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Coupon & Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-[#DCE6DE] rounded-2xl p-6 shadow-sm sticky top-24 space-y-6">
              <div>
                <h2 className="text-base font-bold text-[#0C4B32] flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#278449]" />
                  Apply Coupon Code
                </h2>
                <form onSubmit={handleApplyCoupon} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon (e.g. KHETIVO10)"
                    disabled={!!appliedCoupon}
                    className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-[#DCE6DE] bg-[#FAFDF9] focus:outline-none focus:ring-2 focus:ring-[#0C4B32]/20 focus:border-[#0C4B32] uppercase disabled:opacity-60"
                  />
                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-[#0C4B32] text-white text-xs font-bold hover:bg-[#093A27] transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                  )}
                </form>

                {couponError && (
                  <p className="mt-2 text-xs font-medium text-red-600">{couponError}</p>
                )}
                {couponSuccess && (
                  <p className="mt-2 text-xs font-semibold text-[#278449] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {couponSuccess}
                  </p>
                )}
              </div>

              <div className="pt-5 border-t border-[#DCE6DE] space-y-3 text-sm">
                <h3 className="text-base font-bold text-[#0C4B32]">Order Summary</h3>

                <div className="flex items-center justify-between text-[#55685D]">
                  <span>{plan.name} Plan (Annual)</span>
                  <span className="font-semibold text-[#26352D]">
                    ₹{plan.amount.toLocaleString("en-IN")}
                  </span>
                </div>

                {appliedCoupon && discountAmount > 0 && (
                  <div className="flex items-center justify-between text-[#278449]">
                    <span>Coupon ({appliedCoupon.code})</span>
                    <span className="font-semibold">
                      -₹{discountAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                <div className="pt-3 border-t border-[#DCE6DE] flex items-center justify-between">
                  <span className="font-bold text-[#0C4B32] text-base">Total Payable</span>
                  <span className="font-extrabold text-[#0C4B32] text-2xl">
                    ₹{finalAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleCheckout}
                className="w-full py-3.5 px-5 rounded-xl bg-[#0C4B32] hover:bg-[#093A27] text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <CreditCard className="w-4 h-4" />
                {isProcessing
                  ? "Processing..."
                  : finalAmount === 0
                  ? `Activate ${plan.name} Plan`
                  : `Pay ₹${finalAmount.toLocaleString("en-IN")} Now`}
              </button>

              <p className="text-[11px] text-center text-[#55685D]">
                100% secure payment powered by Razorpay. Instant plan activation.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAFDF9] flex items-center justify-center text-sm font-semibold text-[#0C4B32]">
          Loading checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
