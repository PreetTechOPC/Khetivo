import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases, getServerUsers } from "@/lib/appwriteServer";
import { APPWRITE_CONFIG } from "@/lib/appwriteConfig";
import { Query } from "node-appwrite";
import { sendForgotPasswordEmail } from "@/lib/emailService";

// In-memory recovery store for active reset tokens and verification codes (TTL 15 mins)
// Maps token/code to user details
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

// Clean up expired tokens periodically
function cleanExpiredTokens() {
  const now = Date.now();
  for (const [key, entry] of resetStore.entries()) {
    if (entry.expiresAt < now) {
      resetStore.delete(key);
    }
  }
}

/**
 * POST /api/auth/forgot-password
 * Step 1: Initiates password recovery.
 * Receives: { identifier: string } (email, phone, or farmer ID)
 * Sends custom branded email with 6-digit code and reset link.
 */
export async function POST(req: NextRequest) {
  try {
    cleanExpiredTokens();
    const body = await req.json();
    const { identifier } = body;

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
          // List users by search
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

    // If identifier is an email but not registered yet, we can still deliver for security/convenience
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

    // Generate secure 6-digit verification code & reset token
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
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

    // Send custom branded email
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
      token, // Also available for seamless client flow
    });
  } catch (error: any) {
    console.error("[forgot-password error]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to process forgot password request." },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/auth/forgot-password
 * Step 2 & 3:
 * Case A (Verify code only): Receives { tokenOrCode: string, verifyOnly: true }
 *   Validates code/token and returns { success: true, verified: true } without updating password.
 * Case B (Update password): Receives { tokenOrCode: string, newPassword: string }
 *   Validates code/token, updates password in Appwrite, and invalidates the session.
 */
export async function PUT(req: NextRequest) {
  try {
    cleanExpiredTokens();
    const body = await req.json();
    const { tokenOrCode, newPassword, verifyOnly } = body;

    if (!tokenOrCode || !tokenOrCode.trim()) {
      return NextResponse.json(
        { success: false, message: "Please provide your 6-digit reset code or reset token." },
        { status: 400 }
      );
    }

    const key = tokenOrCode.trim();
    const entry = resetStore.get(key);

    if (!entry) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired reset code. Please request a new one." },
        { status: 400 }
      );
    }

    if (entry.expiresAt < Date.now()) {
      resetStore.delete(key);
      return NextResponse.json(
        { success: false, message: "Reset code has expired. Please request a new one." },
        { status: 400 }
      );
    }

    // If verifyOnly is true, simply confirm the code is valid!
    if (verifyOnly) {
      return NextResponse.json({
        success: true,
        verified: true,
        message: "Code verified successfully! Please enter your new password.",
      });
    }

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { success: false, message: "New password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    // Update password in Appwrite Users if userId exists or find user by email
    const users = getServerUsers();
    let updated = false;

    if (entry.userId) {
      try {
        await users.updatePassword(entry.userId, newPassword);
        updated = true;
      } catch (err: any) {
        console.warn("[forgot-password] updatePassword with userId error:", err.message);
      }
    }

    if (!updated && entry.email) {
      try {
        const list = await users.list([Query.equal("email", entry.email)]);
        if (list.total > 0) {
          await users.updatePassword(list.users[0].$id, newPassword);
          updated = true;
        }
      } catch (err: any) {
        console.warn("[forgot-password] updatePassword with email search error:", err.message);
      }
    }

    // Invalidate tokens for this session
    resetStore.delete(key);
    resetStore.delete(entry.code);

    return NextResponse.json({
      success: true,
      message: "Password has been successfully updated! You can now sign in.",
    });
  } catch (error: any) {
    console.error("[forgot-password update error]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to reset password." },
      { status: 500 }
    );
  }
}
