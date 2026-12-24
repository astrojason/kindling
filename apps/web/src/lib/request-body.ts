import { NextResponse } from "next/server";

/** The request's JSON body, or the 400 response to send when it is not JSON. */
export async function readJsonBody<T>(request: Request): Promise<T | NextResponse> {
  try {
    return (await request.json()) as T;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}
