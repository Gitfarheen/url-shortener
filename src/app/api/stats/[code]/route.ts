import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function GET(_req: Request, { params }: { params: { code: string } }) {
  const link = await prisma.link.findUnique({
    where: { code: params.code },
    select: { code: true, longUrl: true, clicks: true, createdAt: true, expiresAt: true },
  });

  if (!link) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const expired = link.expiresAt ? link.expiresAt.getTime() <= Date.now() : false;
  return NextResponse.json({ ...link, expired });
}