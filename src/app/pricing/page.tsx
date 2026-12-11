"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Eye, EyeOff, Menu, X } from "lucide-react";
import { getCurrentUserId } from "@/lib/currentSession";
import { findUserByIdentifier, saveRegisteredUser } from "@/lib/authStore";

const PLANS = [
  {
    id: "starter",
    name: "STARTER",
    badge: "FREE FOREVER",
    price: "₹0",
    amount: 0,
    period: "",
    mrp: null,
    description: "For individual farmers getting started with digital farm management.",
    cardClass: "bg-[#E7F3EB]/70 border-[#C6E2D0]",
    ctaLabel: "Get Started Free",
    ctaHref: "/login",
    ctaClass: "bg-white text-[#0C4B32] border border-[#0C4B32] hover:bg-[#E7F3EB]",
    features: [
      "1 farm location",
      "1 store",
      "Farm dashboard",
      "Real-time farm weather",
      "Basic stats & financials",
      "Up to 2 team members",
    ],
  },
  {
    id: "pro",
    name: "PRO",
    badge: "POPULAR PLAN",
    price: "₹2,999",
    amount: 2999,
    period: "/ year",
    mrp: "₹5,999",
    description: "For farmers managing a growing operation.",
    cardClass: "bg-white border-[#0C4B32] ring-1 ring-[#0C4B32]/15",
    ctaLabel: "Choose Pro",
    ctaHref: "/login",
    ctaClass: "bg-[#0C4B32] text-white hover:bg-[#093A27]",
    features: [
      "Up to 2 farm locations",
      "Up to 4 stores",
      "Farm dashboard and farm-wise view",
      "Advisory & alerts",
      "Real-time farm weather",
      "Task assignments and status tracking",
      "Complete inventory with low-stock and 90-day expiry alerts",
      "Equipment and machinery management",
      "Crop management and planning timeline",
      "Stats & financials, reports and exports",
      "Team management – up to 5 members",
    ],
  },
  {
    id: "prime",
    name: "PRIME",
    badge: "ADVANCED PLAN",
    price: "₹7,999",
    amount: 7999,
    period: "/ year",
    mrp: "₹13,999",
    description: "For commercial farms and multi-farm operators.",
    cardClass: "bg-[#F4F8F4] border-[#DCE6DE]",
    ctaLabel: "Choose Prime",
    ctaHref: "/login",
    ctaClass: "bg-[#278449] text-white hover:bg-[#1E6B3A]",
    features: [
      "Up to 5 farm locations",
      "Up to 10 stores",
      "All core Khetivo modules",
      "Advanced farm-wise and consolidated analytics",
      "Detailed financial, production and input reports",
      "Equipment and machinery management",
      "Advanced team and workforce management",
    ],
  },
  {
    id: "enterprise",
    name: "ENTERPRISE AGRI",
    badge: "CUSTOM PLAN",
    price: "Custom pricing",
    amount: 0,
    period: "",
    mrp: null,
    description: "For large farms, corporate agriculture and complex operations.",
    cardClass: "bg-[#FAF6EA] border-[#E7DEC3]",
    ctaLabel: "Contact Sales",
    ctaHref: "/#contact",
    ctaClass: "bg-[#26352D] text-white hover:bg-[#17211B]",
    features: [
      "Custom farm and store limits",
      "Custom team size, roles and permissions",
      "Customized modules, reports and workflows",
      "Dedicated Relationship Manager",
      "Dedicated Agronomist",
      "Customized onboarding and support",
      "Coming soon: AI-powered image-based diagnosis",
      "Coming soon: IoT and smart-farming integrations",
    ],
  },
];

const COMPARISON_ROWS = [
  { feature: "Annual price", starter: "Free", pro: "₹2,999", proMrp: "₹5,999", prime: "₹7,999", primeMrp: "₹13,999", enterprise: "Custom" },
  { feature: "Farm locations", starter: "1", pro: "2", prime: "5", enterprise: "Custom" },
  { feature: "Stores", starter: "1", pro: "4", prime: "10", enterprise: "Custom" },
  { feature: "Team members", starter: "Up to 2", pro: "Up to 5", prime: "Custom", enterprise: "Custom" },
  { feature: "Dashboard", starter: "Included", pro: "Farm-wise", prime: "Advanced", enterprise: "Customized" },
  { feature: "Real-time farm weather", starter: "Included", pro: "Included", prime: "Included", enterprise: "Customized" },
  { feature: "Advisory & alerts", starter: "–", pro: "Included", prime: "Included", enterprise: "Customized" },
  { feature: "Task management", starter: "–", pro: "Included", prime: "Included", enterprise: "Customized" },
  { feature: "Inventory", starter: "–", pro: "Included", prime: "Included", enterprise: "Customized" },
  { feature: "Equipment & machinery", starter: "–", pro: "Included", prime: "Included", enterprise: "Customized" },
  { feature: "Crop management", starter: "–", pro: "Included", prime: "Included", enterprise: "Customized" },
  { feature: "Stats & financials", starter: "Basic", pro: "Included", prime: "Detailed", enterprise: "Customized" },
  { feature: "Reports & analytics", starter: "–", pro: "Included", prime: "Advanced", enterprise: "Customized" },
  { feature: "Relationship Manager", starter: "–", pro: "–", prime: "–", enterprise: "Dedicated" },
  { feature: "Dedicated Agronomist", starter: "–", pro: "–", prime: "–", enterprise: "Dedicated" },
  { feature: "AI diagnosis / IoT", starter: "–", pro: "–", prime: "–", enterprise: "Coming soon" },
];

export default function PricingPage() {
  const router = useRouter();
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [pendingPlan, setPendingPlan] = useState<(typeof PLANS)[number] | null>(null);
  const [plans, setPlans] = useState(PLANS);

  useEffect(() => {
    const uid = getCurrentUserId();
    setIsLoggedIn(Boolean(uid && uid !== "usr_guest" && uid !== "usr_default_farmer"));

    try {
      const saved = localStorage.getItem("khetivo_admin_plans");
      if (saved) {
        const adminPlans: Array<{ id?: string; name?: string; pricePerYear?: number; features?: string[] }> = JSON.parse(saved);
        if (Array.isArray(adminPlans) && adminPlans.length > 0) {
          setPlans(
            PLANS.map((plan) => {
              const match = adminPlans.find(
                (ap) =>
                  ap.id?.toLowerCase() === plan.id.toLowerCase() ||
                  ap.name?.toLowerCase() === plan.name.toLowerCase()
              );
              if (!match) return plan;
              const updatedAmount = typeof match.pricePerYear === "number" ? match.pricePerYear : plan.amount;
              const updatedPrice =
                plan.id === "enterprise" && updatedAmount === 0
                  ? plan.price
                  : `₹${updatedAmount.toLocaleString("en-IN")}`;
              return {
                ...plan,
                amount: updatedAmount,
                price: updatedPrice,
                features: Array.isArray(match.features) && match.features.length > 0 ? match.features : plan.features,
              };
            })
          );
        }
      }
    } catch {}
  }, []);

  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if (typeof window !== "undefined" && (window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleChoosePlan = async (plan: (typeof PLANS)[number]) => {
    setStatusMessage(null);
    const uid = getCurrentUserId();

    if (!uid || uid === "usr_guest" || uid === "usr_default_farmer") {
      setPendingPlan(plan);
      setAuthError("");
      setAuthModalOpen(true);
      return;
    }

    if (plan.id === "enterprise") {
      router.push("/#contact");
      return;
    }

    if (plan.id === "starter") {
      router.push("/dashboard");
      return;
    }

    const isMobileSource =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("source") === "mobile";
    router.push(`/checkout?plan=${plan.id}${isMobileSource ? "&source=mobile" : ""}`);
    return;

    try {
      setLoadingPlanId(plan.id);
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setStatusMessage({ type: "error", text: "Unable to load Razorpay gateway. Please try again." });
        return;
      }

      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: plan.amount,
          currency: "INR",
          planId: plan.id,
          billingCycle: "annual",
          userId: uid,
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.orderId) {
        setStatusMessage({
          type: "error",
          text: orderData.message || "Could not initiate payment order. Please retry.",
        });
        return;
      }

      const options = {
        key: orderData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_U2pWJ8lM7zk2AU",
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Khetivo",
        description: `${plan.name} Annual Subscription`,
        order_id: orderData.orderId,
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
                amount: plan.amount,
                maxAcres: plan.id === "prime" ? 50 : plan.id === "pro" ? 25 : 5,
                farmerName:
                  (typeof window !== "undefined" && localStorage.getItem("khetivo_user_name")) ||
                  "Khetivo Farmer",
                userEmail:
                  (typeof window !== "undefined" && localStorage.getItem("khetivo_user_email")) ||
                  undefined,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              setStatusMessage({
                type: "error",
                text: verifyData.message || "Payment verification failed. Subscription was not activated.",
              });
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
                amount: plan.amount,
                paymentMethod: `Razorpay (${String(response.razorpay_payment_id || "").slice(-6)})`,
                status: "Paid",
              };
              localStorage.setItem(`khetivo_invoices_${uid}`, JSON.stringify([newInv, ...existingInvs]));
            }
            setStatusMessage({
              type: "success",
              text: `${plan.name} plan activated! Redirecting to your dashboard...`,
            });
            setTimeout(
              () => router.push(`/dashboard?payment=success&plan=${encodeURIComponent(plan.name)}`),
              1200
            );
          } catch {
            setStatusMessage({
              type: "error",
              text: "Payment verification error. Please contact support or retry.",
            });
          }
        },
        modal: {
          ondismiss: () => {
            setStatusMessage({
              type: "error",
              text: "Payment cancelled. Your subscription was not activated. You can retry anytime.",
            });
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", () => {
        setStatusMessage({
          type: "error",
          text: "Payment failed. Please check your payment method and retry.",
        });
      });
      rzp.open();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Failed to initiate payment. Please try again.",
      });
    } finally {
      setLoadingPlanId(null);
    }
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    const identifier = authPhone.trim();
    if (!identifier) {
      setAuthError("Please enter your Mobile Phone, Gmail, or Farmer ID.");
      return;
    }

    if (authMode === "signin") {
      if (!authPassword) {
        setAuthError("Please enter your password.");
        return;
      }
      const existing = findUserByIdentifier(identifier);
      if (existing) {
        saveRegisteredUser({ name: existing.name, phone: existing.phone, email: existing.email });
      } else {
        const isEmail = identifier.includes("@");
        const cleanPhone = identifier.replace(/\D/g, "").slice(-10) || "9814054321";
        saveRegisteredUser({
          name: "Khetivo Farmer",
          phone: cleanPhone,
          email: isEmail ? identifier : undefined,
        });
      }
    } else {
      if (!authName.trim()) {
        setAuthError("Please enter your full name.");
        return;
      }
      const cleanPhone = identifier.replace(/\D/g, "").slice(-10);
      if (cleanPhone.length !== 10) {
        setAuthError("Please enter a valid 10-digit mobile number.");
        return;
      }
      saveRegisteredUser({ name: authName.trim(), phone: cleanPhone });
    }

    setIsLoggedIn(true);
    setAuthModalOpen(false);
    if (pendingPlan) {
      const planToRun = pendingPlan;
      setPendingPlan(null);
      handleChoosePlan(planToRun);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFDFB] text-[#26352D]">
      {/* Top Announcement Banner */}
      <div className="bg-[#0C4B32] text-white text-xs py-2 px-4 text-center font-medium border-b border-[#278449]/40 flex items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 bg-[#278449] text-white px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide">
          KHARIF &amp; RABI 2026-27 ADVISORY LIVE
        </span>
        <span className="hidden sm:inline text-white/90">
          Smart Irrigation &amp; Yellow Rust Warning Network active across 45,000+ acres in Punjab &amp; Haryana.
        </span>
        <button
          type="button"
          onClick={() => {
            setAuthMode("signup");
            setAuthError("");
            setAuthModalOpen(true);
          }}
          className="underline hover:text-[#F9B21B] font-semibold ml-1 cursor-pointer"
        >
          Join Free Today →
        </button>
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-[var(--color-background)]/90 backdrop-blur-md border-b border-[var(--color-border)] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group cursor-pointer">
            <Image
              src="/logo-khetivo-cropped.png"
              alt="Khetivo - Smart Intelligence for Every Farm"
              width={180}
              height={52}
              className="h-10 sm:h-11 w-auto object-contain"
              priority
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-[var(--color-text)]">
            <Link href="/#about" className="hover:text-[var(--color-secondary)] transition-colors">
              About Us
            </Link>
            <Link href="/#features" className="hover:text-[var(--color-secondary)] transition-colors">
              Farmer OS Features
            </Link>
            <Link href="/#solutions" className="hover:text-[var(--color-secondary)] transition-colors">
              Smart Solutions
            </Link>
            <Link href="/#how-it-works" className="hover:text-[var(--color-secondary)] transition-colors">
              How It Works
            </Link>
            <Link href="/pricing" className="text-[var(--color-secondary)] font-bold">
              Pricing
            </Link>
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <Link
              href="/#contact"
              className="btn btn-primary text-xs px-4 py-2 font-medium cursor-pointer shadow-xs"
            >
              Request Free Demo
            </Link>
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="px-3.5 py-2 rounded-xl bg-[#E7F3EB] text-[#0C4B32] hover:bg-[#D4EBDC] border border-[#C6E2D0] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signin");
                  setAuthError("");
                  setAuthModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#E7F3EB] text-[#0C4B32] hover:bg-[#D4EBDC] border border-[#C6E2D0] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Login</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-[var(--color-text)] hover:bg-[var(--color-surface)] border border-[var(--color-border)] lg:hidden cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

        {/* Mobile Sidebar Drawer */}
        <div
          className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-300 ease-in-out ${
            mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        >
          {/* Backdrop */}
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
          />

          {/* Sidebar Panel */}
          <aside
            className={`absolute top-0 right-0 h-full w-full bg-white shadow-2xl flex flex-col justify-between p-6 transition-transform duration-300 ease-in-out ${
              mobileMenuOpen ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[var(--color-border)]">
                <Image
                  src="/logo-khetivo-cropped.png"
                  alt="Khetivo"
                  width={130}
                  height={38}
                  className="h-8 w-auto object-contain"
                />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[#F4F8F4] transition-colors cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1 text-sm font-medium">
                <Link href="/#about" onClick={() => setMobileMenuOpen(false)} className="block py-2.5 px-3 rounded-xl text-[var(--color-text)] hover:bg-[#F4F8F4] transition-colors">
                  About Us
                </Link>
                <Link href="/#features" onClick={() => setMobileMenuOpen(false)} className="block py-2.5 px-3 rounded-xl text-[var(--color-text)] hover:bg-[#F4F8F4] transition-colors">
                  Farmer OS Features
                </Link>
                <Link href="/#solutions" onClick={() => setMobileMenuOpen(false)} className="block py-2.5 px-3 rounded-xl text-[var(--color-text)] hover:bg-[#F4F8F4] transition-colors">
                  Smart Solutions
                </Link>
                <Link href="/#how-it-works" onClick={() => setMobileMenuOpen(false)} className="block py-2.5 px-3 rounded-xl text-[var(--color-text)] hover:bg-[#F4F8F4] transition-colors">
                  How It Works
                </Link>
                <Link href="/pricing" onClick={() => setMobileMenuOpen(false)} className="block py-2.5 px-3 rounded-xl text-[#0C4B32] font-bold bg-[#F4F8F4]">
                  Pricing
                </Link>
              </nav>
            </div>

            <div className="pt-4 flex flex-col gap-2.5 border-t border-[#E5ECE7]">
              <Link
                href="/#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="btn btn-primary text-xs py-2.5 text-center"
              >
                Request Free Demo
              </Link>
              {isLoggedIn ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#E7F3EB] text-[#0C4B32] border border-[#C6E2D0] text-xs font-semibold text-center"
                >
                  Dashboard
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthMode("signin");
                    setAuthError("");
                    setAuthModalOpen(true);
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-[#E7F3EB] text-[#0C4B32] border border-[#C6E2D0] text-xs font-semibold text-center cursor-pointer"
                >
                  Login
                </button>
              )}
            </div>
          </aside>
        </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        {/* Header */}
        <section className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0C4B32]">
            KHETIVO
          </div>
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#55685D]">
            MEMBERSHIP &amp; PRICING PLANS | ONE PLATFORM. EVERY FARM. COMPLETE CONTROL.
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-[#0C4B32] pt-2">
            Choose the right plan for your farm
          </h1>
          <p className="text-sm sm:text-base text-[#55685D]">
            From a single farm to a large agricultural enterprise, Khetivo brings essential farm information and operations together in one place.
          </p>
        </section>

        {/* Pricing Cards */}
        {statusMessage && (
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium border ${
              statusMessage.type === "success"
                ? "bg-[#E7F3EB] border-[#278449] text-[#0C4B32]"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {statusMessage.text}
          </div>
        )}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl border p-6 flex flex-col justify-between shadow-xs ${plan.cardClass}`}
            >
              <div className="space-y-4">
                <div>
                  <div className="text-lg font-extrabold text-[#26352D]">{plan.name}</div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#278449] mt-0.5">
                    {plan.badge}
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-[#278449]">{plan.price}</span>
                    {plan.period && (
                      <span className="text-sm font-bold text-[#278449]">{plan.period}</span>
                    )}
                  </div>
                  {plan.mrp && (
                    <div className="text-xs text-[#55685D] mt-1">
                      MRP: <span className="line-through">{plan.mrp}</span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-[#55685D] leading-relaxed">{plan.description}</p>

                <ul className="space-y-2 pt-2 border-t border-black/10">
                  {plan.features.map((feat) => {
                    const isComingSoon = feat.startsWith("Coming soon:");
                    const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    const identifier = authPhone.trim();
    if (!identifier) {
      setAuthError("Please enter your Mobile Phone, Gmail, or Farmer ID.");
      return;
    }

    if (authMode === "signin") {
      if (!authPassword) {
        setAuthError("Please enter your password.");
        return;
      }
      const existing = findUserByIdentifier(identifier);
      if (existing) {
        saveRegisteredUser({ name: existing.name, phone: existing.phone, email: existing.email });
      } else {
        const isEmail = identifier.includes("@");
        const cleanPhone = identifier.replace(/\D/g, "").slice(-10) || "9814054321";
        saveRegisteredUser({
          name: "Khetivo Farmer",
          phone: cleanPhone,
          email: isEmail ? identifier : undefined,
        });
      }
    } else {
      if (!authName.trim()) {
        setAuthError("Please enter your full name.");
        return;
      }
      const cleanPhone = identifier.replace(/\D/g, "").slice(-10);
      if (cleanPhone.length !== 10) {
        setAuthError("Please enter a valid 10-digit mobile number.");
        return;
      }
      saveRegisteredUser({ name: authName.trim(), phone: cleanPhone });
    }

    setIsLoggedIn(true);
    setAuthModalOpen(false);
    if (pendingPlan) {
      const planToRun = pendingPlan;
      setPendingPlan(null);
      handleChoosePlan(planToRun);
    }
  };

  return (
                      <li key={feat} className="flex items-start gap-2 text-xs text-[#26352D]">
                        <Check className="w-3.5 h-3.5 text-[#278449] shrink-0 mt-0.5" />
                        <span className={isComingSoon ? "font-semibold" : ""}>{feat}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <button
                type="button"
                disabled={loadingPlanId === plan.id}
                onClick={() => handleChoosePlan(plan)}
                className={`mt-6 w-full text-center py-2.5 px-4 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${plan.ctaClass}`}
              >
                {loadingPlanId === plan.id ? "Processing..." : plan.ctaLabel}
              </button>
            </div>
          ))}
        </section>

        {/* Plan Comparison Table */}
        <section className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0C4B32]">Plan comparison</h2>
            <p className="text-sm text-[#55685D] mt-1">
              A quick overview of the limits and key inclusions in each membership.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#DCE6DE] bg-white shadow-xs">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#0C4B32] text-white">
                  <th className="py-3.5 px-4 font-bold">FEATURE / LIMIT</th>
                  <th className="py-3.5 px-4 font-bold text-center">STARTER</th>
                  <th className="py-3.5 px-4 font-bold text-center">PRO</th>
                  <th className="py-3.5 px-4 font-bold text-center">PRIME</th>
                  <th className="py-3.5 px-4 font-bold text-center">ENTERPRISE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5ECE7]">
                {COMPARISON_ROWS.map((row, idx) => (
                  <tr key={row.feature} className={idx % 2 === 1 ? "bg-[#F4F8F4]/60" : "bg-white"}>
                    <td className="py-3 px-4 font-semibold text-[#26352D]">{row.feature}</td>
                    <td className="py-3 px-4 text-center text-[#55685D]">{row.starter}</td>
                    <td className="py-3 px-4 text-center text-[#26352D] font-medium">
                      <div>{row.pro}</div>
                      {row.proMrp && (
                        <div className="text-[11px] text-[#889B90] line-through">{row.proMrp}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center text-[#26352D] font-medium">
                      <div>{row.prime}</div>
                      {row.primeMrp && (
                        <div className="text-[11px] text-[#889B90] line-through">{row.primeMrp}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center text-[#55685D]">{row.enterprise}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Important Plan Notes */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-[#0C4B32]">Important plan notes</h2>
          <ul className="space-y-2 text-xs sm:text-sm text-[#26352D] list-disc pl-5">
            <li>All paid plan prices are annual subscription prices and include GST.</li>
            <li>Pro is offered at ₹2,999 against an MRP of ₹5,999. Prime is offered at ₹7,999 against an MRP of ₹13,999.</li>
            <li>Enterprise farm, store and team limits are customized according to operational requirements.</li>
            <li>
              AI-powered image-based diagnosis and IoT / smart-farming integrations are roadmap features and should be shown as &ldquo;Coming Soon&rdquo; until available.
            </li>
            <li>The plan limits and feature entitlements should be configured consistently across the website, Android application and backend.</li>
          </ul>

          <div className="mt-6 p-5 rounded-2xl bg-[#E7F3EB] border border-[#C6E2D0]">
            <div className="text-sm font-extrabold text-[#0C4B32]">KHETIVO</div>
            <p className="text-xs sm:text-sm text-[#26352D] font-medium mt-1">
              Your Farm. Your Data. Your Control.
            </p>
            <p className="text-xs sm:text-sm text-[#55685D] mt-0.5">
              Start free. Grow with Pro. Scale with Prime. Transform with Enterprise.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#0C4B32] text-white border-t border-white/10 pt-14 pb-8 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-white/15">
            <div className="lg:col-span-2 space-y-4">
              <Image
                src="/logo-khetivo-white.png"
                alt="Khetivo"
                width={200}
                height={60}
                className="h-12 w-auto object-contain"
              />
              <p className="text-white/80 max-w-sm leading-relaxed text-xs">
                Khetivo is India&apos;s premier Precision Agriculture Operating System, connecting IoT sensors, satellite NDVI scans, and AI pathology diagnostics to empower farmers toward higher yields and sustainable prosperity.
              </p>
              <div className="flex items-center gap-3 pt-1 text-white/80">
                <span>Made with pride for Indian Farmers 🌾</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="font-bold text-white text-xs uppercase tracking-wider">Solutions</div>
              <ul className="space-y-2 text-white/80">
                <li><Link href="/#solutions" className="hover:text-white transition-colors">Precision Soil Moisture</Link></li>
                <li><Link href="/#solutions" className="hover:text-white transition-colors">AI Leaf Disease Scanner</Link></li>
                <li><Link href="/#solutions" className="hover:text-white transition-colors">Live APMC Mandi Watch</Link></li>
                <li><Link href="/#solutions" className="hover:text-white transition-colors">Satellite Crop Health</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-bold text-white text-xs uppercase tracking-wider">Company</div>
              <ul className="space-y-2 text-white/80">
                <li><Link href="/#about" className="hover:text-white transition-colors">About Us</Link></li>
                <li><Link href="/#features" className="hover:text-white transition-colors">Farmer OS Features</Link></li>
                <li><Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
                <li><Link href="/#testimonials" className="hover:text-white transition-colors">Farmer Testimonials</Link></li>
                <li><Link href="/#how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
                <li><Link href="/dashboard" className="hover:text-white transition-colors">Farmer Dashboard</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-bold text-white text-xs uppercase tracking-wider">Active States</div>
              <ul className="space-y-1.5 text-white/80 text-[11px]">
                <li>Uttarakhand</li>
                <li>Punjab</li>
                <li>Haryana (Karnal, Sirsa, Hisar, Sonipat, Kurukshetra)</li>
                <li>Himachal Pradesh</li>
                <li>Jammu &amp; Kashmir</li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-white/70 text-[11px]">
            <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 text-center sm:text-left">
              <span>© 2026 Altifrost Pvt. Ltd. All rights reserved</span>
              <span className="hidden sm:inline text-white/40" aria-hidden="true">•</span>
              <span>
                Design &amp; Developed By{" "}
                <a
                  href="https://preettech.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white hover:underline font-medium"
                >
                  Preet Tech
                </a>
              </span>
            </div>
            <div className="flex items-center gap-5">
              <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Auth Popup Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#DCE6DE] p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-[#26352D]">
                  {authMode === "signin" ? "Sign In to Khetivo" : "Create Your Khetivo Account"}
                </h3>
                <p className="text-xs text-[#55685D] mt-0.5">
                  {authMode === "signin"
                    ? "Access your farm dashboard, sensors, and records"
                    : "Start managing your farms, crops, and machinery"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  setPendingPlan(null);
                }}
                className="p-1.5 rounded-xl text-[#889B90] hover:text-[#26352D] hover:bg-[#F4F8F4] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <Link
              href="/?auth=login"
              className="w-full py-2.5 px-4 rounded-xl border border-[#DCE6DE] bg-white hover:bg-[#F8FAF8] text-xs font-semibold text-[#26352D] flex items-center justify-center gap-2.5 transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.97 0 12s.45 3.83 1.25 5.42l4.03-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>Sign in with Google</span>
            </Link>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-[#E5ECE7] w-full" />
              <span className="bg-white px-3 text-[10px] font-semibold uppercase tracking-wider text-[#889B90] whitespace-nowrap">
                OR SIGN IN WITH CREDENTIALS
              </span>
              <div className="border-t border-[#E5ECE7] w-full" />
            </div>

            {authError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3.5 text-xs">
              {authMode === "signup" && (
                <div>
                  <label className="block font-semibold text-[#26352D] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="e.g. Gurpreet Singh"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6DE] focus:border-[#0C4B32] outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#26352D] mb-1">
                  {authMode === "signin" ? "Mobile Phone, Gmail, or Farmer ID" : "Mobile Number"}
                </label>
                <input
                  type="text"
                  value={authPhone}
                  onChange={(e) => setAuthPhone(e.target.value)}
                  placeholder={
                    authMode === "signin"
                      ? "e.g. 98140-54321, farmer@gmail.com or KHET-98140"
                      : "10-digit mobile number"
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6DE] focus:border-[#0C4B32] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-[#26352D]">Password</label>
                  {authMode === "signin" && (
                    <Link href="/?auth=login" className="text-[11px] font-semibold text-[#0C4B32] hover:underline">
                      Forgot?
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#DCE6DE] focus:border-[#0C4B32] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#889B90] hover:text-[#26352D]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#0C4B32] text-white font-bold hover:bg-[#093825] transition-colors cursor-pointer"
              >
                {authMode === "signin" ? "Sign In to Farm Dashboard" : "Create Account & Continue"}
              </button>
            </form>

            <div className="text-center text-xs text-[#55685D] pt-1">
              {authMode === "signin" ? (
                <>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("signup");
                      setAuthError("");
                    }}
                    className="font-bold text-[#0C4B32] hover:underline cursor-pointer"
                  >
                    Sign Up Free
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("signin");
                      setAuthError("");
                    }}
                    className="font-bold text-[#0C4B32] hover:underline cursor-pointer"
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
