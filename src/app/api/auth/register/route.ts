import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, validatePassword, createToken, COOKIE_NAME, getRoleFromDepartment } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password, name, department } = await req.json();

    // Validation
    if (!email || !password || !name) {
      return NextResponse.json({ error: "필수 항목을 모두 입력해주세요." }, { status: 400 });
    }

    // Email format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "올바른 이메일 형식이 아닙니다." }, { status: 400 });
    }

    // Password policy
    const pwErrors = validatePassword(password);
    if (pwErrors.length > 0) {
      return NextResponse.json({ error: pwErrors.join(" ") }, { status: 400 });
    }

    // Duplicate check
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "이미 사용 중인 이메일입니다." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const role = department ? getRoleFromDepartment(department) : "general";

    const user = await prisma.user.create({
      data: { email, passwordHash, name, department: department || null, role },
    });

    const token = await createToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as "admin" | "hrd_manager" | "general",
      department: user.department,
    });

    const res = NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name, role: user.role, department: user.department },
    });

    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: false, // HTTPS 터널 포함 어느 환경에서도 쿠키 허용
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return res;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "회원가입 중 오류가 발생했습니다." }, { status: 500 });
  }
}
