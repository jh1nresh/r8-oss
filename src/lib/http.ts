import { NextResponse } from "next/server";

export async function handleJson(
  fn: () => Promise<NextResponse> | NextResponse,
  fallbackError: string,
  errorStatus = 400
): Promise<NextResponse> {
  try {
    return await fn();
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : fallbackError },
      { status: errorStatus }
    );
  }
}
