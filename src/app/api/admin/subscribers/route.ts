import { NextResponse } from "next/server";
import { adminRoute } from "@/lib/auth";
import { C } from "@/lib/db";
import { adminDb } from "@/lib/firebase-admin";

export const GET = adminRoute(async () => {
  const snap = await adminDb().collection(C.subscribers).orderBy("createdAt", "desc").limit(5000).get();
  return NextResponse.json({ items: snap.docs.map((d) => { const x = d.data(); return { id: d.id, email: x.email, active: !!x.active, source: x.source || "", createdAt: x.createdAt || 0, token: x.token || "" }; }) });
});

export const DELETE = adminRoute(async (req) => {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^[a-f0-9]{32}$/.test(id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  await adminDb().collection(C.subscribers).doc(id).delete();
  return NextResponse.json({ ok: true });
});
