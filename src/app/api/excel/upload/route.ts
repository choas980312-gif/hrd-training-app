import { NextRequest, NextResponse } from "next/server";
import { parseExcelBuffer } from "@/lib/excel";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    if (!file) return NextResponse.json({ error: "파일이 없습니다." }, { status: 400 });

    const buffer = await file.arrayBuffer();
    const result = parseExcelBuffer(buffer);

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "파일 파싱에 실패했습니다." }, { status: 500 });
  }
}
