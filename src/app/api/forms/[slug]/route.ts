import { NextRequest, NextResponse } from "next/server";
import { handleJson } from "@/lib/http";
import { deleteCollectionForm, getCollectionFormBySlug, updateCollectionForm } from "@/lib/repository";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }> };

export const GET = (_req: NextRequest, { params }: Ctx) =>
  handleJson(async () => {
    const form = getCollectionFormBySlug((await params).slug);
    return form ? NextResponse.json({ form }) : NextResponse.json({ error: "Collection form not found" }, { status: 404 });
  }, "Invalid form slug");

export const PATCH = (request: NextRequest, { params }: Ctx) =>
  handleJson(async () => {
    const updated = updateCollectionForm((await params).slug, await request.json());
    return updated ? NextResponse.json({ form: updated }) : NextResponse.json({ error: "Collection form not found" }, { status: 404 });
  }, "Failed to update form");

export const DELETE = (_req: NextRequest, { params }: Ctx) =>
  handleJson(async () => {
    const { slug } = await params;
    return deleteCollectionForm(slug)
      ? NextResponse.json({ ok: true, slug })
      : NextResponse.json({ error: "Collection form not found" }, { status: 404 });
  }, "Invalid form slug");
