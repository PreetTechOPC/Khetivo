import { NextRequest, NextResponse } from "next/server";
import { APPWRITE_CONFIG } from "@/lib/appwriteConfig";
import { getServerDatabases, getServerUsers } from "@/lib/appwriteServer";
import { ID, Query } from "node-appwrite";

/**
 * Creates or updates an Appwrite Auth user + USER_PROFILES record for a team member
 * so they can sign in with their email/phone and login password.
 */
async function syncTeamMemberAuthAccount(params: {
  name: string;
  phone: string;
  email: string;
  password?: string;
  designationTitle?: string;
}): Promise<string | null> {
  const { name, phone, email, password, designationTitle } = params;
  if (!password || password.trim().length < 6) return null;

  const cleanPass = password.trim();
  const cleanEmail = (email || "").trim().toLowerCase();
  const digits = (phone || "").replace(/\D/g, "").slice(-10);
  const formattedPhone = digits.length === 10 ? `+91${digits}` : undefined;
  const effectiveEmail = cleanEmail || (digits ? `${digits}@khetivo.farm` : "");
  if (!effectiveEmail) return null;

  const users = getServerUsers();
  const databases = getServerDatabases();

  let memberAuthId: string | null = null;
  try {
    const existingByEmail = await users.list([Query.equal("email", effectiveEmail)]);
    if (existingByEmail.total > 0) {
      memberAuthId = existingByEmail.users[0].$id;
      await users.updatePassword(memberAuthId, cleanPass);
    }
  } catch (err) {
    console.warn("[Team Auth] Lookup by email notice:", err);
  }

  if (!memberAuthId) {
    try {
      const newUid = ID.unique();
      const createdUser = await users.create(
        newUid,
        effectiveEmail,
        formattedPhone,
        cleanPass,
        name.trim()
      );
      memberAuthId = createdUser.$id;
    } catch (createErr: any) {
      console.warn("[Team Auth] User create notice:", createErr?.message || createErr);
    }
  }

  // Ensure a USER_PROFILES document exists so /api/auth/login finds this member
  if (memberAuthId) {
    try {
      const queries: string[] = [];
      if (cleanEmail) queries.push(Query.equal("email", cleanEmail));
      else if (digits) queries.push(Query.equal("phone", digits));

      const existingProfile = queries.length > 0
        ? await databases.listDocuments(
            APPWRITE_CONFIG.DATABASE_ID,
            APPWRITE_CONFIG.COLLECTIONS.USER_PROFILES,
            queries
          )
        : { total: 0, documents: [] };

      if (existingProfile.total === 0) {
        await databases.createDocument(
          APPWRITE_CONFIG.DATABASE_ID,
          APPWRITE_CONFIG.COLLECTIONS.USER_PROFILES,
          ID.unique(),
          {
            userId: memberAuthId,
            name: name.trim(),
            phone: digits || phone.trim(),
            email: effectiveEmail,
            district: "Ludhiana",
            state: "Punjab",
            role: designationTitle || "team_member",
            measurementUnit: "Acres",
            preferredLanguage: "en",
            offlineSync: true,
            motorAutomation: true,
          }
        );
      }
    } catch (profErr: any) {
      console.warn("[Team Auth] Profile sync notice:", profErr?.message || profErr);
    }
  }

  return memberAuthId;
}

// GET: List team members and designations
export async function GET(req: NextRequest) {
  try {
    const databases = getServerDatabases();
    const { searchParams } = new URL(req.url);
    const farmId = searchParams.get("farmId");
    const userId = searchParams.get("userId");

    const memberQueries: string[] = [Query.limit(100)];
    if (farmId && farmId !== "all") memberQueries.push(Query.equal("farmId", farmId));
    if (userId) memberQueries.push(Query.equal("userId", userId));

    const [membersRes, designationsRes] = await Promise.all([
      databases.listDocuments(
        APPWRITE_CONFIG.DATABASE_ID,
        APPWRITE_CONFIG.COLLECTIONS.TEAM_MEMBERS,
        memberQueries
      ),
      databases.listDocuments(
        APPWRITE_CONFIG.DATABASE_ID,
        APPWRITE_CONFIG.COLLECTIONS.TEAM_DESIGNATIONS,
        [Query.limit(50)]
      ),
    ]);

    return NextResponse.json({
      success: true,
      members: membersRes.documents,
      designations: designationsRes.documents,
    });
  } catch (error: any) {
    console.error("[Appwrite list team error]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to retrieve team" },
      { status: 500 }
    );
  }
}

// POST: Add team member or designation
export async function POST(req: NextRequest) {
  try {
    const databases = getServerDatabases();
    const body = await req.json();
    const { action = "member" } = body;

    // Action: create designation
    if (action === "designation") {
      const { title, description = "", allowedModules = [], color = "#0C4B32", isSystemDefault = false } = body;
      if (!title || !title.trim()) {
        return NextResponse.json(
          { success: false, message: "Designation title is required" },
          { status: 400 }
        );
      }
      const desDoc = await databases.createDocument(
        APPWRITE_CONFIG.DATABASE_ID,
        APPWRITE_CONFIG.COLLECTIONS.TEAM_DESIGNATIONS,
        ID.unique(),
        {
          title: title.trim(),
          description: description || "",
          allowedModules: Array.isArray(allowedModules) ? allowedModules : [],
          color: color || "#0C4B32",
          isSystemDefault: Boolean(isSystemDefault),
        }
      );
      return NextResponse.json({ success: true, designation: desDoc });
    }

    // Action: create team member
    const {
      farmId = "all",
      farmName = "",
      invitedByName = "",
      name,
      phone,
      email = "",
      password = "",
      roleCategory = "worker",
      designationTitle = "Farm Worker",
      userId = "usr_default_farmer",
      status = "Active",
      allowedModules = [],
      notes = "",
    } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, message: "Member name is required" },
        { status: 400 }
      );
    }
    if (!phone || !phone.trim()) {
      return NextResponse.json(
        { success: false, message: "Member phone number is required" },
        { status: 400 }
      );
    }

    const memberUserId = await syncTeamMemberAuthAccount({
      name,
      phone,
      email,
      password,
      designationTitle,
    });

    const resolvedAllowedModules = Array.isArray(allowedModules) ? allowedModules : [];

    const memberDoc = await databases.createDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.TEAM_MEMBERS,
      ID.unique(),
      {
        farmId,
        userId,
        ...(memberUserId ? { memberUserId } : {}),
        name: name.trim(),
        phone: phone.trim(),
        email: email ? email.trim() : "",
        roleCategory,
        designationTitle,
        status: status || "Active",
        allowedModules: resolvedAllowedModules,
        joinedDate: new Date().toISOString(),
        notes: notes || "",
      }
    );

    // Send custom verification & access details email to the team member
    let emailSent = false;
    const cleanMemberEmail = (email || "").trim();
    if (cleanMemberEmail && cleanMemberEmail.includes("@")) {
      try {
        let resolvedFarmName = farmName;
        if (!resolvedFarmName) {
          if (farmId === "all") {
            resolvedFarmName = "All Holdings (Multi-Farm Access)";
          } else {
            try {
              const farmDoc = await databases.getDocument(
                APPWRITE_CONFIG.DATABASE_ID,
                APPWRITE_CONFIG.COLLECTIONS.FARMS,
                farmId
              );
              resolvedFarmName = farmDoc.name || "Assigned Farm Holding";
            } catch {
              resolvedFarmName = "Assigned Farm Holding";
            }
          }
        }

        let resolvedInviter = invitedByName;
        if (!resolvedInviter && userId && userId !== "usr_default_farmer") {
          try {
            const profRes = await databases.listDocuments(
              APPWRITE_CONFIG.DATABASE_ID,
              APPWRITE_CONFIG.COLLECTIONS.USER_PROFILES,
              [Query.equal("userId", userId), Query.limit(1)]
            );
            if (profRes.total > 0) {
              resolvedInviter = profRes.documents[0].name || "Farm Owner";
            }
          } catch {}
        }

        const { sendTeamMemberAccessEmail } = await import("@/lib/emailService");
        const emailResult = await sendTeamMemberAccessEmail({
          toEmail: cleanMemberEmail,
          memberName: name.trim(),
          phone: phone.trim(),
          invitedByName: resolvedInviter || "Farm Owner",
          farmName: resolvedFarmName,
          designationTitle,
          allowedModules: resolvedAllowedModules,
          status: status || "Active",
          notes: notes || undefined,
        });
        emailSent = Boolean(emailResult?.success);
      } catch (emailErr) {
        console.warn("[Team Member Email Dispatch Notice]:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Team member registered in Appwrite",
      member: memberDoc,
      emailSent,
    });
  } catch (error: any) {
    console.error("[Appwrite create team error]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to create team record" },
      { status: 500 }
    );
  }
}

// PATCH: Update team member or designation
export async function PATCH(req: NextRequest) {
  try {
    const databases = getServerDatabases();
    const body = await req.json();
    const { id, action = "member" } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Document id is required" },
        { status: 400 }
      );
    }

    if (action === "designation") {
      const { title, description, allowedModules, color } = body;
      const updates: Record<string, any> = {};
      if (title !== undefined) updates.title = title.trim();
      if (description !== undefined) updates.description = description;
      if (Array.isArray(allowedModules)) updates.allowedModules = allowedModules;
      if (color !== undefined) updates.color = color;

      const updated = await databases.updateDocument(
        APPWRITE_CONFIG.DATABASE_ID,
        APPWRITE_CONFIG.COLLECTIONS.TEAM_DESIGNATIONS,
        id,
        updates
      );
      return NextResponse.json({ success: true, designation: updated });
    }

    const {
      name,
      phone,
      email,
      password,
      farmId,
      designationTitle,
      status,
      allowedModules,
      notes,
    } = body;

    const updates: Record<string, any> = {};
    if (name !== undefined) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (email !== undefined) updates.email = email.trim();
    if (farmId !== undefined) updates.farmId = farmId;
    if (designationTitle !== undefined) updates.designationTitle = designationTitle;
    if (status !== undefined) updates.status = status;
    if (Array.isArray(allowedModules)) updates.allowedModules = allowedModules;
    if (notes !== undefined) updates.notes = notes;

    if (password && password.trim().length >= 6 && name && phone) {
      const memberUserId = await syncTeamMemberAuthAccount({
        name,
        phone,
        email: email || "",
        password,
        designationTitle,
      });
      if (memberUserId) updates.memberUserId = memberUserId;
    }

    const updated = await databases.updateDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.TEAM_MEMBERS,
      id,
      updates
    );

    return NextResponse.json({ success: true, member: updated });
  } catch (error: any) {
    console.error("[Appwrite update team error]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to update team record" },
      { status: 500 }
    );
  }
}

// DELETE: Delete team member or designation
export async function DELETE(req: NextRequest) {
  try {
    const databases = getServerDatabases();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const type = searchParams.get("type") || "member"; // "member" or "designation"

    if (!id) {
      return NextResponse.json(
        { success: false, message: "ID parameter is required" },
        { status: 400 }
      );
    }

    const collectionId =
      type === "designation"
        ? APPWRITE_CONFIG.COLLECTIONS.TEAM_DESIGNATIONS
        : APPWRITE_CONFIG.COLLECTIONS.TEAM_MEMBERS;

    await databases.deleteDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      collectionId,
      id
    );

    return NextResponse.json({
      success: true,
      message: type === "designation" ? "Designation deleted" : "Team member deleted",
    });
  } catch (error: any) {
    console.error("[Appwrite delete team error]:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to delete team record" },
      { status: 500 }
    );
  }
}
