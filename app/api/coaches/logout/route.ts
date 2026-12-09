import { NextResponse } from "next/server";
import { HUB_COOKIE } from "@/lib/coachHub";

export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL("/colleges/hub", req.url));
  res.cookies.delete(HUB_COOKIE);
  return res;
}
