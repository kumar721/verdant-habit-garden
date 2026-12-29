import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getPlantsData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPlantsData();
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}
