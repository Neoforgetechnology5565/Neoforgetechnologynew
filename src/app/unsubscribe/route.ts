import { NextResponse, type NextRequest } from "next/server";
import { C } from "@/lib/db";
import { adminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
const page = (msg: string) => new NextResponse(`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribe</title><body style="font-family:Georgia,serif;max-width:480px;margin:15vh auto;padding:0 20px"><h1>${msg}</h1><p><a href="/">Back to the website</a></p>`, { headers: { "content-type": "text/html; charset=utf-8" } });

/** /unsubscribe?i=<id>&t=<token> — link included in every newsletter. */
export async function GET(req: NextRequest) {
  const i = req.nextUrl.searchParams.get("i") || "", t = req.nextUrl.searchParams.get("t") || "";
  if (!/^[a-f0-9]{32}$/.test(i) || !/^[a-f0-9]{32}$/.test(t)) return page("This unsubscribe link is not valid.");
  try {
    const ref = adminDb().collection(C.subscribers).doc(i), d = await ref.get();
    if (!d.exists || d.data()?.token !== t) return page("This unsubscribe link is not valid.");
    await ref.update({ active: false, unsubscribedAt: Date.now() });
    return page("You have been unsubscribed.");
  } catch { return page("Something went wrong. Please try again later."); }
}
