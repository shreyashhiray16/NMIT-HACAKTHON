import { NextResponse } from "next/server";

/**
 * Safely parses a JSON request body, returning a structured 400 response
 * on malformed JSON instead of throwing an unhandled 500 error.
 */
export async function parseJsonBody(
  req: Request
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    const data = await req.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Malformed JSON request body." },
        { status: 400 }
      ),
    };
  }
}
