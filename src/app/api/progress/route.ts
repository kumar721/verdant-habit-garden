import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getProgressData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getProgressData();
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}
