import { getPrisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  if (!process.env.IFAF_AT_POSTGRES_PRISMA_URL) {
    return NextResponse.json(
      { ok: false, error: "Database URL is not set" },
      { status: 503 },
    );
  }

  const prisma = await getPrisma();
  await prisma.$queryRaw`SELECT 1`;
  return NextResponse.json({ ok: true });
}
