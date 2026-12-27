import { NextRequest, NextResponse } from "next/server";
import { adminFeedbackByToken, adminFeedbackList } from "@/lib/customer-feedback/admin";
import { FB_SESSION_COOKIE } from "@/lib/customer-feedback/session";
import { safeFeedbackVideos } from "@/lib/customer-feedback/videos";
import type { FeedbackStudent } from "@/lib/customer-feedback/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
};

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
      if (new URL(origin).host !== host) return json({ ok: false }, 403);
    } catch {
      return json({ ok: false }, 403);
    }
  }
  let body: { id?: unknown; share_token?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ ok: false }, 400);
  }
  if (!body || typeof body.id !== "string" || !body.id || body.id.length > 200) return json({ ok: false }, 400);

  const session = request.cookies.get(FB_SESSION_COOKIE)?.value;
  const share = typeof body.share_token === "string" ? body.share_token.trim() : "";
  try {
    let students: FeedbackStudent[] = [];
    if (share) {
      const result = await adminFeedbackByToken({ share_token: share, session_token: session });
      if (result.ok && "students" in result) students = result.students ?? [];
    } else if (session) {
      const result = await adminFeedbackList(session);
      if (result.ok) students = result.students ?? [];
    }
    for (const student of students) {
      const candidates = [
        ...(student.feedbacks ?? []).flatMap((f) => f.videos ?? []),
        ...(student.history?.sessions ?? []).flatMap((s) => s.videos ?? []),
      ];
      const video = safeFeedbackVideos(candidates).find((v) => v.id === body.id);
      if (video) {
        if (video.expires_at && Date.parse(video.expires_at) <= Date.now()) break;
        return json({ ok: true, video });
      }
    }
    return json({ ok: false }, 404);
  } catch {
    return json({ ok: false }, 503);
  }
}
