import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { CollectFormClient } from "@/components/CollectFormClient";
import { UI } from "@/lib/ui";
import { getCollectionFormBySlug, listProjects } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function CollectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let form;
  try {
    form = getCollectionFormBySlug(slug);
  } catch {
    notFound();
  }
  if (!form) notFound();

  const projects = listProjects();
  const project = projects.find((p) => p.id === form.projectId) ?? projects[0];

  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] pb-[env(safe-area-inset-bottom,0px)] text-[#171717]">
      <header className="h-16 border-b border-[#171717]/[0.08] bg-[#FAFAFA]">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-6">
          <Link href="/" className={`flex items-center gap-3 rounded-[6px] ${UI.focusTight}`}>
            <BrandMark size={28} />
            <span className="text-[16px] font-medium leading-none text-[#171717]">
              {project?.name ?? "r8"}
            </span>
          </Link>
          <Link
            href="/"
            className={`inline-flex items-center gap-2 rounded-[6px] text-[14px] text-[#525252] transition-colors duration-150 hover:text-[#171717] ${UI.focusTight}`}
          >
            <ArrowLeft size={16} strokeWidth={1.5} className="text-[#737373]" />
            Back to wall
          </Link>
        </div>
      </header>

      <main className="px-6 py-10 sm:py-16">
        <div className="mx-auto max-w-5xl">
          <CollectFormClient form={form} projectName={project?.name ?? "r8"} />
        </div>
      </main>
    </div>
  );
}
