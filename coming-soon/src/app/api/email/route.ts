import { NextRequest, NextResponse } from "next/server";
import {
  sendSubscriptionInvoiceEmail,
  sendWelcomeEmail,
  sendForgotPasswordEmail,
  sendTeamMemberAccessEmail,
} from "@/lib/emailService";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, payload } = body;

    if (!type || !payload) {
      return NextResponse.json(
        { success: false, message: "Type and payload are required." },
        { status: 400 }
      );
    }

    let result;

    switch (type) {
      case "forgot-password":
        result = await sendForgotPasswordEmail(payload);
        break;
      case "welcome":
        result = await sendWelcomeEmail(payload);
        break;
      case "invoice":
        result = await sendSubscriptionInvoiceEmail(payload);
        break;
      case "team-access":
        result = await sendTeamMemberAccessEmail(payload);
        break;
      default:
        return NextResponse.json(
          { success: false, message: `Unsupported email type: ${type}` },
          { status: 400 }
        );
    }

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("[Email API Error]:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Failed to send email." },
      { status: 500 }
    );
  }
}
