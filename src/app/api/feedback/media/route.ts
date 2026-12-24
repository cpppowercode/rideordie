import { NextResponse, type NextRequest } from "next/server";
import { isFeedbackPhotoSignedUrl, safeDownloadName } from "@/lib/customer-feedback/media-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 목록 작은 사진 긴 변 */
const THUMB_EDGE = 480;
const MAX_SOURCE_BYTES = 4 * 1024 * 1024;

/**
 * 손님 피드백 사진 전달.
 * - mode=thumb: 서명 주소의 사진을 받아 긴 변 480px 로 줄여 보낸다(목록용).
 * - mode=download: 원본을 파일 받기(attachment)로 보낸다. 같은 사이트라 휴대폰에서 내려받기가 된다.
 * 서명 주소(1시간)가 곧 열람 권한이라 따로 저장하거나 권한을 넓히지 않는다. DB·저장소 변경 없음.
 */
export async function GET(req: NextRequest) {
  const src = req.nextUrl.searchParams.get("src");
  const mode = req.nextUrl.searchParams.get("mode") === "download" ? "download" : "thumb";
  if (!isFeedbackPhotoSignedUrl(src)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(src as string, { cache: "no-store" });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
  if (!upstream.ok) {
    // 서명 시간이 끝났으면(400/401/403) 그대로 알려 화면이 새로고침을 안내하게 한다.
    return NextResponse.json({ ok: false }, { status: upstream.status === 404 ? 404 : 403 });
  }
  const type = upstream.headers.get("content-type") || "image/jpeg";
  if (!type.startsWith("image/")) {
    return NextResponse.json({ ok: false }, { status: 415 });
  }
  const buf = Buffer.from(await upstream.arrayBuffer());
  if (!buf.length || buf.length > MAX_SOURCE_BYTES) {
    return NextResponse.json({ ok: false }, { status: 413 });
  }

  if (mode === "download") {
    const name = safeDownloadName(req.nextUrl.searchParams.get("name"));
    const ascii = name.replace(/[^\x20-\x7e]/g, "_");
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": type,
        "Content-Length": String(buf.length),
        "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  let out: Buffer = buf;
  let outType = type;
  try {
    const sharp = (await import("sharp")).default;
    out = await sharp(buf)
      .rotate()
      .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 72, mozjpeg: true })
      .toBuffer();
    outType = "image/jpeg";
  } catch {
    // 줄이지 못하면 원본을 그대로 보낸다(사진은 보이게).
    out = buf;
    outType = type;
  }
  return new NextResponse(new Uint8Array(out), {
    status: 200,
    headers: {
      "Content-Type": outType,
      "Content-Length": String(out.length),
      // 같은 서명 주소는 1시간 동안 같으므로 브라우저가 다시 받지 않게 한다.
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
