import { NextResponse } from "next/server";
import { getEnterpriseEntitlements } from "@ee/index";
import { getDashboardStats, listProjects } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const projects = listProjects();
    const primary = projects[0];
    const stats = getDashboardStats(primary?.id);
    const entitlements = getEnterpriseEntitlements();
    return NextResponse.json({
      projects,
      stats,
      entitlements,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load projects" },
      { status: 500 }
    );
  }
}
