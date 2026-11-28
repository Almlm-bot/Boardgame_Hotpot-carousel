import { NextRequest, NextResponse } from "next/server";
import { readUser } from "@/lib/http";

export async function GET(req: NextRequest) {
  const user = await readUser(req);
  return NextResponse.json({ user });
}
