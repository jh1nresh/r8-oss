import { NextResponse } from "next/server";
import { getEnterpriseEntitlements } from "@ee/index";
import { handleJson } from "@/lib/http";
import { getDashboardStats, listProjects } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const GET = () =>
  handleJson(() => {
    const projects = listProjects();
    return NextResponse.json({
      projects,
      stats: getDashboardStats(projects[0]?.id),
      entitlements: getEnterpriseEntitlements(),
    });
  }, "Failed to load projects", 500);
