import { NextRequest, NextResponse } from "next/server";
import { handleJson } from "@/lib/http";
import { createCollectionForm, listCollectionForms } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const GET = () =>
  handleJson(() => NextResponse.json({ forms: listCollectionForms() }), "Failed to list forms", 500);

export const POST = (request: NextRequest) =>
  handleJson(async () => {
    const body = await request.json();
    return NextResponse.json({ form: createCollectionForm(body) }, { status: 201 });
  }, "Invalid collection form");
