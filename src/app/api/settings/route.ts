import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getSettingsData, updateSettingsData } from "@/lib/queries";
import { updateSettingsSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const profile = await getSettingsData();
    return NextResponse.json({ dbConnected: true, profile });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload." },
        { status: 400 }
      );
    }
    const profile = await updateSettingsData(parsed.data);
    return NextResponse.json({ dbConnected: true, profile });
  } catch (err) {
    return handleApiError(err);
  }
}
