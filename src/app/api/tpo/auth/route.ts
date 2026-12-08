import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody } from "@/lib/api/parseJson";
import { checkRateLimit, extractClientKey } from "@/lib/api/rateLimit";
import {
  clearTpoSessionCookie,
  createTpoSessionCookie,
  getTpoAuthStatus,
  isTpoAuthConfigured,
  verifyTpoAdminPassword,
} from "@/lib/api/tpoAuth";

export const runtime = "nodejs";

const LoginSchema = z.object({
  password: z.string().min(1).max(256),
});

export async function GET(req: Request) {
  const status = getTpoAuthStatus(req);
  return NextResponse.json({
    ...status,
    error:
      !status.configured && process.env.NODE_ENV === "production"
        ? "TPO administrator access is not configured."
        : undefined,
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const rate = checkRateLimit(extractClientKey(req, "tpo-login"), 5, 15 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait 15 minutes and try again." },
      { status: 429, headers: { "Retry-After": "900" } }
    );
  }

  if (!isTpoAuthConfigured()) {
    return NextResponse.json(
      { error: "TPO_ADMIN_PASSWORD must be configured with at least 24 characters." },
      { status: 503 }
    );
  }

  const json = await parseJsonBody(req);
  if (!json.ok) return json.response;

  const parsed = LoginSchema.safeParse(json.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid sign-in payload." }, { status: 400 });
  }
  if (!verifyTpoAdminPassword(parsed.data.password)) {
    return NextResponse.json({ error: "Invalid administrator password." }, { status: 401 });
  }

  const response = NextResponse.json(
    { authenticated: true },
    { headers: { "Cache-Control": "no-store" } }
  );
  response.headers.append("Set-Cookie", createTpoSessionCookie());
  return response;
}

export async function DELETE() {
  const response = NextResponse.json(
    { authenticated: false },
    { headers: { "Cache-Control": "no-store" } }
  );
  response.headers.append("Set-Cookie", clearTpoSessionCookie());
  return response;
}
