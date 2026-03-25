import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "hrd-training-app-secret-key-2026-parnas"
);
const COOKIE_NAME = "hrd_auth_token";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "hrd_manager" | "general";
  department?: string | null;
}

// Password hashing
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Password validation
export function validatePassword(password: string): string[] {
  const errors: string[] = [];
  if (password.length < 8) errors.push("비밀번호는 8자 이상이어야 합니다.");
  if (!/[a-zA-Z]/.test(password)) errors.push("영문자를 포함해야 합니다.");
  if (!/[0-9]/.test(password)) errors.push("숫자를 포함해야 합니다.");
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password))
    errors.push("특수문자를 포함해야 합니다.");
  return errors;
}

// JWT token creation
export async function createToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    department: user.department,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);
}

// JWT token verification
export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      id: payload.id as string,
      email: payload.email as string,
      name: payload.name as string,
      role: payload.role as SessionUser["role"],
      department: payload.department as string | null,
    };
  } catch {
    return null;
  }
}

// Get current user from cookies (server component / API route)
export async function getSession(req?: NextRequest): Promise<SessionUser | null> {
  try {
    let token: string | undefined;
    if (req) {
      token = req.cookies.get(COOKIE_NAME)?.value;
    } else {
      const cookieStore = await cookies();
      token = cookieStore.get(COOKIE_NAME)?.value;
    }
    if (!token) return null;
    return verifyToken(token);
  } catch {
    return null;
  }
}

export { COOKIE_NAME };

// Role check helpers
export function isAdmin(user: SessionUser | null): boolean {
  return user?.role === "admin";
}

export function isHrdOrAdmin(user: SessionUser | null): boolean {
  return user?.role === "admin" || user?.role === "hrd_manager";
}

// Department → role mapping
export function getRoleFromDepartment(department: string): "admin" | "hrd_manager" | "general" {
  const hrdDepts = ["인재육성팀", "HRD", "인사팀", "교육팀"];
  if (hrdDepts.some((d) => department.includes(d))) return "hrd_manager";
  return "general";
}
