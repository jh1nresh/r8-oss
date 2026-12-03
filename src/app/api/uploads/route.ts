import { NextRequest, NextResponse } from "next/server";
import { saveMediaUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "Missing media file in form field 'file'" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const stored = await saveMediaUpload({
      buffer: Buffer.from(arrayBuffer),
      mimeType: file.type || "application/octet-stream",
    });

    return NextResponse.json({ media: stored }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 400 }
    );
  }
}
