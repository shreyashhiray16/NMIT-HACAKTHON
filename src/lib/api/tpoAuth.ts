import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

const COOKIE_NAME = "campuspulse_tpo_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const MIN_PASSWORD_LENGTH = 24;

function getAdminPassword(): string {
  return process.env.TPO_ADMIN_PASSWORD?.trim() ?? "";
}

export function isTpoAuthConfigured(): boolean {
  return getAdminPassword().length >= MIN_PASSWORD_LENGTH;
}

export function verifyTpoAdminPassword(password: string): boolean {
  const expectedPassword = getAdminPassword();
  if (expectedPassword.length < MIN_PASSWORD_LENGTH) return false;

  const providedDigest = createHash("sha256").update(password).digest();
  const expectedDigest = createHash("sha256").update(expectedPassword).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

function sessionSignature(expiresAt: string): string {
  return createHmac("sha256", getAdminPassword())
    .update(`campuspulse-tpo:${expiresAt}`)
    .digest("base64url");
}

export function isTpoAdminAuthenticated(req: Request): boolean {
  const password = getAdminPassword();
  if (password.length < MIN_PASSWORD_LENGTH) {
    return process.env.NODE_ENV !== "production";
  }

  const cookieHeader = req.headers.get("cookie") ?? "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  if (!cookie) return false;

  const token = cookie.slice(COOKIE_NAME.length + 1);
  const separator = token.indexOf(".");
  if (separator <= 0) return false;

  const expiresAt = token.slice(0, separator);
  const providedSignature = token.slice(separator + 1);
  if (
    expiresAt.length > 12 ||
    providedSignature.length !== 43 ||
    !/^\d+$/.test(expiresAt) ||
    Number(expiresAt) <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  const providedSignatureBytes = Buffer.from(providedSignature);
  const expectedSignature = Buffer.from(sessionSignature(expiresAt));
  return (
    providedSignatureBytes.length === expectedSignature.length &&
    timingSafeEqual(providedSignatureBytes, expectedSignature)
  );
}

export function getTpoAuthStatus(
  req: Request,
  isProduction = process.env.NODE_ENV === "production"
): {
  configured: boolean;
  authenticated: boolean;
} {
  const configured = isTpoAuthConfigured();
  return {
    configured,
    authenticated: configured
      ? isTpoAdminAuthenticated(req)
      : !isProduction,
  };
}

export function requireTpoAdmin(
  req: Request,
  isProduction = process.env.NODE_ENV === "production"
): NextResponse | null {
  const status = getTpoAuthStatus(req, isProduction);
  if (!status.configured && isProduction) {
    return NextResponse.json(
      { error: "TPO access is disabled until TPO_ADMIN_PASSWORD is configured." },
      { status: 503 }
    );
  }
  if (!status.authenticated) {
    return NextResponse.json({ error: "TPO administrator sign-in required." }, { status: 401 });
  }
  return null;
}

export function createTpoSessionCookie(): string {
  const expiresAt = String(Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=${expiresAt}.${sessionSignature(expiresAt)}; Path=/api/tpo; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

export function clearTpoSessionCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=; Path=/api/tpo; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
}
