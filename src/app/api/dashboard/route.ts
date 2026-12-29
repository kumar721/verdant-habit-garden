import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getDashboardData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const date = req.nextUrl.searchParams.get("date");
    const data = await getDashboardData(date);
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}
