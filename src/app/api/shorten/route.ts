import { NextResponse } from "next/server";

import { prisma } from "../../../lib/prisma";
import { generateCode, normalizeAndValidateUrl } from "../../../lib/shortcode";

type ShortenRequest = {
  longUrl?: string;
  expiresInMinutes?: number; // optional
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ShortenRequest;

    if (!body.longUrl) {
      return NextResponse.json({ error: "longUrl is required" }, { status: 400 });
    }

    const longUrl = normalizeAndValidateUrl(body.longUrl);

    let expiresAt: Date | null = null;
    if (typeof body.expiresInMinutes === "number") {
      if (!Number.isFinite(body.expiresInMinutes) || body.expiresInMinutes <= 0) {
        return NextResponse.json({ error: "expiresInMinutes must be > 0" }, { status: 400 });
      }
      expiresAt = new Date(Date.now() + body.expiresInMinutes * 60 * 1000);
    }

    // unique short code (retry collisions)
    let code = "";
    for (let attempt = 0; attempt < 6; attempt++) {
      code = generateCode(7);
      const existing = await prisma.link.findUnique({ where: { code } });
      if (!existing) break;
      if (attempt === 5) throw new Error("Failed to generate unique code");
    }

    const link = await prisma.link.create({
      data: { code, longUrl, expiresAt: expiresAt ?? null },
      select: { code: true, longUrl: true, clicks: true, createdAt: true, expiresAt: true },
    });

    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ??
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

    return NextResponse.json({
      ...link,
      shortUrl: `${baseUrl}/${link.code}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}