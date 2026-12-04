import crypto from "crypto";
import fs from "fs";
import path from "path";

const SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString("hex");

const DATA_DIR = path.resolve(process.cwd(), ".data");
const USERS_FILE = path.resolve(DATA_DIR, "users.json");

if (!USERS_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error("Invalid data storage path");
}

export interface StoredUserRecord {
  identifier: string;
  identifierType: "email" | "mobile";
  passwordHash: string;
  createdAt: string;
}

interface OtpChallengeRecord {
  otpHash: string;
  identifierType: "email" | "mobile";
  expiresAt: number;
  attempts: number;
}

const otpChallenges = new Map<string, OtpChallengeRecord>();

export function normalizeIdentifier(
  raw: string
): { normalized: string; type: "email" | "mobile" } | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 160) return null;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (emailRegex.test(trimmed)) {
    return { normalized: trimmed.toLowerCase(), type: "email" };
  }

  // Accept international or local mobile numbers (8 to 15 digits)
  const digitsOnly = trimmed.replace(/[\s\-().+]/g, "");
  if (/^\d{8,15}$/.test(digitsOnly)) {
    const formatted = trimmed.startsWith("+") ? `+${digitsOnly}` : digitsOnly;
    return { normalized: formatted, type: "mobile" };
  }

  return null;
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (password.length > 128) {
    return "Password must be 128 characters or fewer.";
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Password must include at least one letter and one number.";
  }
  return null;
}

export function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(secret, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifySecret(secret: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(secret, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function signToken(payload: Record<string, unknown>, ttlMs: number): string {
  const body = {
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyToken<T extends Record<string, unknown>>(token: string): (T & { exp: number }) | null {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T & {
      exp?: number;
    };
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed as T & { exp: number };
  } catch {
    return null;
  }
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

export function readUsers(): Record<string, StoredUserRecord> {
  try {
    if (!fs.existsSync(USERS_FILE)) return {};
    const raw = fs.readFileSync(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function writeUsers(users: Record<string, StoredUserRecord>): void {
  ensureDataDir();
  const tmpFile = path.resolve(DATA_DIR, `users.${process.pid}.tmp.json`);
  if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Invalid temp storage path");
  }
  fs.writeFileSync(tmpFile, JSON.stringify(users, null, 2), { mode: 0o600 });
  fs.renameSync(tmpFile, USERS_FILE);
}

export function createOtpForIdentifier(identifier: string, identifierType: "email" | "mobile"): {
  otp: string;
  expiresInSeconds: number;
} {
  const otp = String(crypto.randomInt(100000, 1000000));
  otpChallenges.set(identifier, {
    otpHash: hashSecret(otp),
    identifierType,
    expiresAt: Date.now() + 5 * 60 * 1000,
    attempts: 0,
  });
  return { otp, expiresInSeconds: 300 };
}

export function verifyOtpForIdentifier(
  identifier: string,
  otpInput: string
): { ok: true; verificationToken: string } | { ok: false; error: string } {
  const record = otpChallenges.get(identifier);
  if (!record) {
    return { ok: false, error: "No active OTP request found. Please request a new code." };
  }
  if (Date.now() > record.expiresAt) {
    otpChallenges.delete(identifier);
    return { ok: false, error: "This OTP has expired. Please request a new code." };
  }
  if (record.attempts >= 5) {
    otpChallenges.delete(identifier);
    return { ok: false, error: "Too many incorrect OTP attempts. Please request a new code." };
  }

  const cleanOtp = otpInput.trim();
  if (!/^\d{6}$/.test(cleanOtp) || !verifySecret(cleanOtp, record.otpHash)) {
    record.attempts += 1;
    return { ok: false, error: "Invalid 6-digit OTP code. Please check and try again." };
  }

  otpChallenges.delete(identifier);
  const verificationToken = signToken(
    { purpose: "otp-verified", sub: identifier, identifierType: record.identifierType },
    10 * 60 * 1000
  );
  return { ok: true, verificationToken };
}
