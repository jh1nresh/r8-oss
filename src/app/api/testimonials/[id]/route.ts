import { NextRequest, NextResponse } from "next/server";
import { handleJson } from "@/lib/http";
import { deleteTestimonial, getTestimonialById, updateTestimonial } from "@/lib/repository";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const item = getTestimonialById((await params).id);
  return item ? NextResponse.json({ testimonial: item }) : NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
}

export const PATCH = (request: NextRequest, { params }: Ctx) =>
  handleJson(async () => {
    const updated = updateTestimonial((await params).id, await request.json());
    return updated ? NextResponse.json({ testimonial: updated }) : NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
  }, "Failed to update testimonial");

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return deleteTestimonial(id)
    ? NextResponse.json({ ok: true, id })
    : NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
}
