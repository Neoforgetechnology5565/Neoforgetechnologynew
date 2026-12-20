import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/auth";
import { C } from "@/lib/db";
import { adminDb } from "@/lib/firebase-admin";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
const body = z.object({ email: z.string().trim().toLowerCase().email().max(200), website: z.string().max(200).optional(), consent: z.literal(true), source: z.string().max(60).optional() });
const subscriberId = (email: string) => createHash("sha256").update(email).digest("hex").slice(0, 32);

export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    if (!origin || new URL(origin).host !== host) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
    if (!rateLimit(`sub:${clientIp(req)}`, 5, 60 * 60_000)) return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
    const parsed = body.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address and tick the consent box." }, { status: 400 });
    if (parsed.data.website) return NextResponse.json({ ok: true }); // honeypot
    const id = subscriberId(parsed.data.email);
    const ref = adminDb().collection(C.subscribers).doc(id);
    const existing = await ref.get();
    if (existing.exists && existing.data()?.active) return NextResponse.json({ ok: true }); // already subscribed: same answer, no information leak
    await ref.set({ email: parsed.data.email, active: true, token: randomBytes(16).toString("hex"), source: parsed.data.source || "footer", createdAt: existing.data()?.createdAt ?? Date.now(), consentAt: Date.now() });
    return NextResponse.json({ ok: true });
  } catch (e) { return errorResponse(e); }
}
