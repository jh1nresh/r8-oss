import { NextRequest, NextResponse } from "next/server";
import {
  deleteCollectionForm,
  getCollectionFormBySlug,
  updateCollectionForm,
} from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const form = getCollectionFormBySlug(slug);
    if (!form) {
      return NextResponse.json({ error: "Collection form not found" }, { status: 404 });
    }
    return NextResponse.json({ form });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid form slug" },
      { status: 400 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const updated = updateCollectionForm(slug, {
      title: body.title,
      subtitle: body.subtitle,
      prompts: body.prompts,
      thankYouMessage: body.thankYouMessage,
      allowVideo: body.allowVideo,
      accentColor: body.accentColor,
    });
    if (!updated) {
      return NextResponse.json({ error: "Collection form not found" }, { status: 404 });
    }
    return NextResponse.json({ form: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update form" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const deleted = deleteCollectionForm(slug);
    if (!deleted) {
      return NextResponse.json({ error: "Collection form not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, slug });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid form slug" },
      { status: 400 }
    );
  }
}
