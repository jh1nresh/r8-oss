import { NextRequest, NextResponse } from "next/server";
import { createCollectionForm, listCollectionForms } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const forms = listCollectionForms();
    return NextResponse.json({ forms });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list forms" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const form = createCollectionForm({
      projectId: body.projectId,
      slug: body.slug,
      title: body.title,
      subtitle: body.subtitle,
      prompts: body.prompts,
      thankYouMessage: body.thankYouMessage,
      allowVideo: body.allowVideo,
      accentColor: body.accentColor,
    });
    return NextResponse.json({ form }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid collection form" },
      { status: 400 }
    );
  }
}
