import { NextRequest, NextResponse } from "next/server";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// In-memory store for local/demo usage; swap with database/Appwrite in production.
const waitlistEmails = new Set<string>();

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { email?: unknown };
    const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      return NextResponse.json(
        { ok: false, message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const alreadyJoined = waitlistEmails.has(rawEmail);
    waitlistEmails.add(rawEmail);

    return NextResponse.json(
      {
        ok: true,
        alreadyJoined,
        message: alreadyJoined
          ? "You are already on the Khetivo early access list. We will notify you at launch!"
          : "You're on the list! We will notify you as soon as Khetivo launches.",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, message: "Unable to process your request right now. Please try again." },
      { status: 400 }
    );
  }
}
