import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases, getServerUsers } from "@/lib/appwriteServer";
import { APPWRITE_CONFIG } from "@/lib/appwriteConfig";
import { Query } from "node-appwrite";
import { sendForgotPasswordEmail } from "@/lib/emailService";

// In-memory recovery store for active reset tokens and verification codes (TTL 15 mins)
interface ResetEntry {
  email: string;
  code: string;
  userId?: string;
  farmerName: string;
  expiresAt: number;
}

declare global {
  var __khetivo_reset_store: Map<string, ResetEntry> | undefined;
}

const resetStore = globalThis.__khetivo_reset_store ?? new Map<string, ResetEntry>();
globalThis.__khetivo_reset_store = resetStore;

function cleanExpiredTokens() {
  const now = Date.now();
  for (const [key, entry] of resetStore.entries()) {
    if (entry.expiresAt < now) {
      resetStore.delete(key);
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    cleanExpiredTokens();
    const body = await req.json();
    const { identifier, code: clientProvidedCode } = body;

    if (!identifier || !identifier.trim()) {
      return NextResponse.json(
        { success: false, message: "Please provide your Mobile Number, Gmail, or Farmer ID." },
        { status: 400 }
      );
    }

    const cleanInput = identifier.trim().toLowerCase();
    const isEmail = cleanInput.includes("@");
    const digitsOnly = cleanInput.replace(/\D/g, "");
    const isPhone = digitsOnly.length >= 10;
    const cleanPhone = isPhone ? digitsOnly.slice(-10) : "";

    const databases = getServerDatabases();
    let userEmail = isEmail ? cleanInput : "";
    let farmerName = "Valued Farmer";
    let matchedUserId = "";

    // 1. Search in user_profiles collection
    try {
      const queries: string[] = [];
      if (isEmail) {
        queries.push(Query.equal("email", cleanInput));
      } else if (cleanPhone) {
        queries.push(Query.equal("phone", cleanPhone));
      }

      if (queries.length > 0) {
        const found = await databases.listDocuments(
          APPWRITE_CONFIG.DATABASE_ID,
          APPWRITE_CONFIG.COLLECTIONS.USER_PROFILES,
          queries
        );
        if (found.total > 0) {
          const doc = found.documents[0];
          userEmail = doc.email || userEmail;
          farmerName = doc.name || farmerName;
          matchedUserId = doc.userId || doc.$id;
        }
      }
    } catch (e) {
      console.warn("[forgot-password] Profile query warning:", e);
    }

    // 2. If email still not found, check Appwrite Users service
    if (!userEmail) {
      try {
        const users = getServerUsers();
        if (isEmail) {
          const list = await users.list([Query.equal("email", cleanInput)]);
          if (list.total > 0) {
            const u = list.users[0];
            userEmail = u.email;
            farmerName = u.name || farmerName;
            matchedUserId = u.$id;
          }
        }
      } catch (uErr) {
        console.warn("[forgot-password] Users search warning:", uErr);
      }
    }

    if (!userEmail) {
      if (isEmail) {
        userEmail = cleanInput;
      } else {
        return NextResponse.json(
          {
            success: false,
            message: "No registered email found for this contact. Please enter your registered Gmail address.",
          },
          { status: 404 }
        );
      }
    }

    // Use code provided by client (from mobile DB record) or generate new 6-digit code
    const resetCode = clientProvidedCode || Math.floor(100000 + Math.random() * 900000).toString();
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const origin = req.nextUrl.origin || "https://khetivo.com";
    const resetLink = `${origin}/reset-password?token=${token}`;
    const expiresInMinutes = 15;
    const expiresAt = Date.now() + expiresInMinutes * 60 * 1000;

    const entry: ResetEntry = {
      email: userEmail,
      code: resetCode,
      userId: matchedUserId,
      farmerName,
      expiresAt,
    };

    resetStore.set(token, entry);
    resetStore.set(resetCode, entry);

    // Send custom branded email via SMTP
    const emailResult = await sendForgotPasswordEmail({
      toEmail: userEmail,
      farmerName,
      resetCode,
      resetLink,
      expiresInMinutes,
    });

    return NextResponse.json({
      success: true,
      message: `Password reset instructions sent to ${userEmail}. Please check your inbox.`,
      emailMasked: userEmail.replace(/(.{2})(.*)(@.*)/, "$1***$3"),
      token,
      code: resetCode,
      emailSent: emailResult.success,
    });
  } catch (error: any) {
    console.error("[forgot-password error]:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to process password reset request." },
      { status: 500 }
    );
  }
}
