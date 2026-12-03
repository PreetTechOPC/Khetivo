import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { APPWRITE_CONFIG } from "@/lib/appwriteConfig";
import { getServerDatabases, getServerUsers } from "@/lib/appwriteServer";
import { ID, Query } from "node-appwrite";
import { sendSubscriptionInvoiceEmail } from "@/lib/emailService";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      planId,
      billingCycle,
      userId,
      amount,
      maxAcres,
      farmerName,
      userEmail,
    } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { success: false, message: "Missing Razorpay verification credentials" },
        { status: 400 }
      );
    }

    const key_secret =
      process.env.RAZORPAY_KEY_SECRET || "kbOODk2gSwFbzsJrkhsNgkTK";

    // Verify HMAC SHA256 signature
    const hmac = crypto.createHmac("sha256", key_secret);
    hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const generatedSignature = hmac.digest("hex");

    const isSignatureValid = generatedSignature === razorpay_signature;

    if (!isSignatureValid) {
      return NextResponse.json(
        { success: false, message: "Invalid payment signature verification failed" },
        { status: 400 }
      );
    }

    // Payment is valid! Update user subscription in Appwrite
    let subscriptionDoc = null;
    let invoiceDoc = null;
    let dbError: string | null = null;
    const effectiveUserId = userId || userEmail || "guest";

    if (effectiveUserId) {
      const databases = getServerDatabases();
      const startDate = new Date().toISOString();
      const durationDays = billingCycle === "monthly" ? 30 : 365;
      const renewalDate = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

      // 1. Check or update user subscription
      try {
        const existing = await databases.listDocuments(
          APPWRITE_CONFIG.DATABASE_ID,
          APPWRITE_CONFIG.COLLECTIONS.USER_SUBSCRIPTIONS,
          [Query.equal("userId", effectiveUserId), Query.limit(1)]
        );

        const subPayload = {
          planTier: planId,
          status: "active",
          maxAcres: Number(maxAcres) || (planId === "enterprise" || planId === "prime" ? 50 : 25),
          startDate,
          renewalDate,
          annualFee: Number(amount) || 0,
          paymentMethod: `Razorpay (${razorpay_payment_id.slice(-6)})`,
        };

        if (existing.documents.length > 0) {
          subscriptionDoc = await databases.updateDocument(
            APPWRITE_CONFIG.DATABASE_ID,
            APPWRITE_CONFIG.COLLECTIONS.USER_SUBSCRIPTIONS,
            existing.documents[0].$id,
            subPayload
          );
        } else {
          subscriptionDoc = await databases.createDocument(
            APPWRITE_CONFIG.DATABASE_ID,
            APPWRITE_CONFIG.COLLECTIONS.USER_SUBSCRIPTIONS,
            ID.unique(),
            {
              userId: effectiveUserId,
              acresAllocated: 0,
              ...subPayload,
            }
          );
        }
      } catch (subErr: any) {
        const msg = subErr?.message || "Failed to save subscription in database";
        dbError = msg;
        console.error("[Appwrite subscription save error]:", msg);
      }

      // 2. Create official billing tax invoice
      try {
        const invNo = `KH-RZP-${Date.now().toString().slice(-6)}`;
        const planLabels: Record<string, string> = {
          starter: "Starter (Free Forever)",
          pro: `Pro (${billingCycle === "annual" ? "Annual" : "Monthly"})`,
          prime: `Prime (${billingCycle === "annual" ? "Annual" : "Monthly"})`,
          enterprise: `Enterprise Agri (${billingCycle === "annual" ? "Annual" : "Monthly"})`,
        };
        const planDisplayName =
          planLabels[String(planId).toLowerCase()] ||
          `Pro (${billingCycle === "annual" ? "Annual" : "Monthly"})`;

        invoiceDoc = await databases.createDocument(
          APPWRITE_CONFIG.DATABASE_ID,
          APPWRITE_CONFIG.COLLECTIONS.BILLING_INVOICES,
          ID.unique(),
          {
            userId: effectiveUserId,
            invoiceNo: invNo,
            date: startDate,
            period: billingCycle === "annual" ? "1 Year Full Access" : "1 Month Full Access",
            planName: planDisplayName,
            amount: Number(amount) || 0,
            paymentMethod: `Razorpay Online (${razorpay_payment_id})`,
            status: "Paid",
          }
        );
      } catch (invErr: any) {
        const msg = invErr?.message || "Failed to save billing invoice in database";
        dbError = dbError ? `${dbError}; ${msg}` : msg;
        console.error("[Appwrite invoice save error]:", msg);
      }

      // 3. Send purchased successfully email with invoice (independent of Appwrite DB status)
      let resolvedEmail = userEmail;
      let resolvedName = farmerName;
      if (!resolvedEmail) {
        try {
          const appwriteUser = await getServerUsers().get(userId);
          if (appwriteUser?.email) resolvedEmail = appwriteUser.email;
          if (!resolvedName && appwriteUser?.name) resolvedName = appwriteUser.name;
        } catch {
          // userId may be a local/phone ID rather than an Appwrite user ID
        }
      }

      const planLabelsEmail: Record<string, string> = {
        starter: "Starter (Free Forever)",
        pro: `Pro (${billingCycle === "annual" ? "Annual" : "Monthly"})`,
        prime: `Prime (${billingCycle === "annual" ? "Annual" : "Monthly"})`,
        enterprise: `Enterprise Agri (${billingCycle === "annual" ? "Annual" : "Monthly"})`,
      };
      const emailPlanName =
        planLabelsEmail[String(planId).toLowerCase()] ||
        `Pro (${billingCycle === "annual" ? "Annual" : "Monthly"})`;
      const emailInvNo = `KH-RZP-${Date.now().toString().slice(-6)}`;
      const formattedDate = new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

      if (resolvedEmail) {
        try {
          await sendSubscriptionInvoiceEmail({
            toEmail: resolvedEmail,
            farmerName: resolvedName || "Valued Farmer",
            invoiceNo: emailInvNo,
            planName: emailPlanName,
            period: billingCycle === "annual" ? "Annual License (1 Year)" : "Monthly License (1 Month)",
            amount: Number(amount) || 0,
            paymentMethod: `Razorpay (${razorpay_payment_id})`,
            date: formattedDate,
            paymentId: razorpay_payment_id,
          });
        } catch (e) {
          console.error("[Subscription email send error]:", e);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "Payment successfully verified and subscription activated!",
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      subscription: subscriptionDoc,
      invoice: invoiceDoc,
      dbError,
    });
  } catch (error: any) {
    console.error("[Razorpay verify payment error]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to verify Razorpay payment" },
      { status: 500 }
    );
  }
}
