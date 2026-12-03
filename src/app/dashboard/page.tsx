import { getEnterpriseEntitlements } from "@ee/index";
import { DashboardClient } from "@/components/DashboardClient";
import {
  getDefaultProject,
  listCollectionForms,
  listTestimonials,
} from "@/lib/repository";

export const dynamic = "force-dynamic";

interface DashboardPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const query = await searchParams;
  const rawTab = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const initialTab =
    rawTab === "studio" || rawTab === "import" || rawTab === "forms"
      ? rawTab
      : "inbox";

  const project = getDefaultProject();
  const testimonials = listTestimonials({ projectId: project.id, status: "all" });
  const forms = listCollectionForms(project.id);
  const entitlements = getEnterpriseEntitlements();

  return (
    <DashboardClient
      project={project}
      initialTestimonials={testimonials}
      initialForms={forms}
      entitlements={entitlements}
      initialTab={initialTab}
    />
  );
}
