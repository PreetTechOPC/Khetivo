import { NextRequest, NextResponse } from "next/server";
import { ID, Query } from "node-appwrite";
import { getServerDatabases } from "@/lib/appwriteServer";
import { APPWRITE_CONFIG } from "@/lib/appwriteConfig";

const COLLECTION_ID = APPWRITE_CONFIG.COLLECTIONS.COUPON_CODES;
const DB_ID = APPWRITE_CONFIG.DATABASE_ID;

async function ensureCouponsCollection(databases: ReturnType<typeof getServerDatabases>) {
  try {
    await databases.getCollection(DB_ID, COLLECTION_ID);
  } catch (err: any) {
    if (err?.code !== 404) throw err;
    await databases.createCollection(DB_ID, COLLECTION_ID, "Coupon Codes");
    await Promise.all([
      databases.createStringAttribute(DB_ID, COLLECTION_ID, "code", 64, true),
      databases.createStringAttribute(DB_ID, COLLECTION_ID, "type", 16, true),
      databases.createIntegerAttribute(DB_ID, COLLECTION_ID, "value", true),
      databases.createStringAttribute(DB_ID, COLLECTION_ID, "label", 64, true),
      databases.createBooleanAttribute(DB_ID, COLLECTION_ID, "active", true),
      databases.createIntegerAttribute(DB_ID, COLLECTION_ID, "usageCount", false, 0),
      databases.createStringAttribute(DB_ID, COLLECTION_ID, "createdAt", 32, false),
    ]);
    // Brief pause for Appwrite attribute indexing
    await new Promise((r) => setTimeout(r, 1200));
  }
}

export async function GET() {
  try {
    const databases = getServerDatabases();
    await ensureCouponsCollection(databases);

    const res = await databases.listDocuments(DB_ID, COLLECTION_ID, [
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ]);

    const coupons = res.documents.map((doc: any) => ({
      id: doc.$id,
      code: doc.code,
      type: doc.type,
      value: doc.value,
      label: doc.label,
      active: doc.active,
      usageCount: doc.usageCount ?? 0,
      createdAt: doc.createdAt || String(doc.$createdAt || "").slice(0, 10),
    }));

    return NextResponse.json({ success: true, coupons });
  } catch (error: any) {
    console.error("[GET /api/appwrite/coupons]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch coupons" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const type = body.type === "flat" ? "flat" : "percent";
    const value = Number(body.value);

    if (!code || !Number.isFinite(value) || value <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid coupon code or discount value" },
        { status: 400 }
      );
    }

    const databases = getServerDatabases();
    await ensureCouponsCollection(databases);

    const existing = await databases.listDocuments(DB_ID, COLLECTION_ID, [
      Query.equal("code", code),
      Query.limit(1),
    ]);
    if (existing.documents.length > 0) {
      return NextResponse.json(
        { success: false, message: `Coupon "${code}" already exists.` },
        { status: 409 }
      );
    }

    const label = type === "percent" ? `${value}% off` : `₹${value} flat off`;
    const createdAt = new Date().toISOString().slice(0, 10);

    const doc = await databases.createDocument(DB_ID, COLLECTION_ID, ID.unique(), {
      code,
      type,
      value,
      label,
      active: true,
      usageCount: 0,
      createdAt,
    });

    return NextResponse.json({
      success: true,
      coupon: {
        id: doc.$id,
        code: doc.code,
        type: doc.type,
        value: doc.value,
        label: doc.label,
        active: doc.active,
        usageCount: doc.usageCount ?? 0,
        createdAt: doc.createdAt,
      },
    });
  } catch (error: any) {
    console.error("[POST /api/appwrite/coupons]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to create coupon" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const databases = getServerDatabases();
    await ensureCouponsCollection(databases);

    if (body.action === "redeem" && body.code) {
      const code = String(body.code).trim().toUpperCase();
      const found = await databases.listDocuments(DB_ID, COLLECTION_ID, [
        Query.equal("code", code),
        Query.limit(1),
      ]);
      if (found.documents.length === 0) {
        return NextResponse.json({ success: false, message: "Coupon not found" }, { status: 404 });
      }
      const doc = found.documents[0];
      const updated = await databases.updateDocument(DB_ID, COLLECTION_ID, doc.$id, {
        usageCount: (doc.usageCount ?? 0) + 1,
      });
      return NextResponse.json({ success: true, usageCount: updated.usageCount });
    }

    const { id, active } = body;
    if (!id || typeof active !== "boolean") {
      return NextResponse.json(
        { success: false, message: "Missing id or active status" },
        { status: 400 }
      );
    }

    const updated = await databases.updateDocument(DB_ID, COLLECTION_ID, id, { active });
    return NextResponse.json({ success: true, active: updated.active });
  } catch (error: any) {
    console.error("[PATCH /api/appwrite/coupons]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to update coupon" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, message: "Missing coupon id" }, { status: 400 });
    }

    const databases = getServerDatabases();
    await ensureCouponsCollection(databases);
    await databases.deleteDocument(DB_ID, COLLECTION_ID, id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[DELETE /api/appwrite/coupons]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to delete coupon" },
      { status: 500 }
    );
  }
}
