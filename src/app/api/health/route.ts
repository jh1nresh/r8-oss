import { NextResponse } from "next/server";
import { getEnterpriseEntitlements } from "@ee/index";
import { getDefaultProject, getDashboardStats } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const project = getDefaultProject();
    const stats = getDashboardStats(project.id);
    const entitlements = getEnterpriseEntitlements();
    return NextResponse.json({
      ok: true,
      service: "r8",
      project: project.slug,
      stats,
      tier: entitlements.tier,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Health check failed" },
      { status: 500 }
    );
  }
}
