import { notFound } from "next/navigation";
import { CollectFormClient } from "@/components/CollectFormClient";
import { getCollectionFormBySlug, listProjects } from "@/lib/repository";

export const dynamic = "force-dynamic";

interface CollectPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CollectPage({ params }: CollectPageProps) {
  const { slug } = await params;

  let form;
  try {
    form = getCollectionFormBySlug(slug);
  } catch {
    notFound();
  }

  if (!form) {
    notFound();
  }

  const projects = listProjects();
  const project = projects.find((p) => p.id === form.projectId) ?? projects[0];

  return (
    <main className="r8-editorial-grid min-h-screen bg-[#FAF9F6] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-5xl">
        <CollectFormClient form={form} projectName={project?.name ?? "r8"} />
      </div>
    </main>
  );
}
