import { NextResponse } from "next/server";
import { cliJson } from "@/lib/cli";

export async function GET() {
  try {
    const h = await cliJson<Record<string, unknown>>("health", 20_000);
    return NextResponse.json(h);
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
