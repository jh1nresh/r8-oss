import fs from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { mimeForFilename, resolveSafeUploadPath } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const fullPath = resolveSafeUploadPath(filename);

  if (!fullPath) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  try {
    const bytes = await fs.readFile(fullPath);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": mimeForFilename(filename),
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Media file not found" }, { status: 404 });
  }
}
