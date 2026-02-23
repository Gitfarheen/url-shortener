import { NextResponse } from "next/server";
import { prisma } from "../../lib/prisma";

export async function GET(_req: Request, { params }: { params: { code: string } }) {
  const code = params.code;

  const link = await prisma.link.findUnique({
    where: { code },
    select: { longUrl: true, expiresAt: true },
  });

  if (!link) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (link.expiresAt && link.expiresAt.getTime() <= Date.now()) {
    return NextResponse.json({ error: "Link expired" }, { status: 410 });
  }

  await prisma.link.update({
    where: { code },
    data: { clicks: { increment: 1 } },
  });

  return NextResponse.redirect(link.longUrl, { status: 302 });
}