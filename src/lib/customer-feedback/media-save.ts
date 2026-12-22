/**
 * 피드백 사진·영상 저장 — 순수 규칙과 브라우저 동작.
 * 원인: 받기 주소가 다른 도메인(Supabase 서명 URL)이라 <a download> 가 무시되고,
 * 휴대폰에서는 '파일'로만 내려가 갤러리에 들어가지 않는다. 그래서 파일을 직접 받아(blob)
 * 공유 시트로 넘기고(이미지 저장 → 갤러리), 안 되면 파일/ZIP 내려받기로 대신한다.
 */

export type SaveMediaKind = "image" | "video";

export type SaveMediaItem = {
  id: string;
  url: string;
  download_url: string;
  kind: SaveMediaKind;
  name: string;
};

export type BrowserKind = {
  kakao: boolean;
  android: boolean;
  ios: boolean;
  mobile: boolean;
};

export function detectBrowser(ua: string, maxTouchPoints = 0): BrowserKind {
  const kakao = /KAKAOTALK/i.test(ua);
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1);
  return { kakao, android, ios, mobile: android || ios || /Mobile/i.test(ua) };
}

/** 카카오톡 안드로이드에서 지금 주소를 기본 브라우저로 여는 주소. */
export function kakaoExternalUrl(href: string): string {
  return `kakaotalk://web/openExternal?url=${encodeURIComponent(href)}`;
}

const VIDEO_EXT = /\.(mp4|mov|m4v|webm|3gp)$/i;

export function guessKind(input: { url?: string; content_type?: string | null; kind?: string | null }): SaveMediaKind {
  if (input.kind === "video") return "video";
  if (typeof input.content_type === "string" && input.content_type.startsWith("video/")) return "video";
  try {
    const path = new URL(input.url ?? "").pathname;
    if (VIDEO_EXT.test(path)) return "video";
  } catch {
    // ignore
  }
  return "image";
}

function extFromType(type: string, kind: SaveMediaKind): string {
  if (type.includes("png")) return "png";
  if (type.includes("webp")) return "webp";
  if (type.includes("quicktime")) return "mov";
  if (type.includes("webm")) return "webm";
  if (type.startsWith("video/")) return "mp4";
  return kind === "video" ? "mp4" : "jpg";
}

/** 받기 주소의 download 이름 → 없으면 주소 끝 이름 → 없으면 기본 이름. */
export function mediaFileName(
  item: { id: string; url: string; download_url?: string; kind: SaveMediaKind },
  index: number,
  blobType = "",
): string {
  const clean = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim();
  for (const u of [item.download_url, item.url]) {
    if (!u) continue;
    try {
      const x = new URL(u);
      const dl = x.searchParams.get("download");
      if (dl && /\.[a-z0-9]{2,5}$/i.test(dl)) return clean(dl);
      const base = decodeURIComponent(x.pathname.split("/").pop() || "");
      if (base && /\.[a-z0-9]{2,5}$/i.test(base) && u === item.url && !x.pathname.includes("/object/sign/")) return clean(base);
    } catch {
      // ignore
    }
  }
  let ext = extFromType(blobType, item.kind);
  try {
    const m = /\.([a-z0-9]{2,5})$/i.exec(new URL(item.url).pathname);
    if (m) ext = m[1]!.toLowerCase();
  } catch {
    // ignore
  }
  return `rideordie-${item.kind === "video" ? "video" : "photo"}-${String(index + 1).padStart(2, "0")}.${ext}`;
}

export function mimeFor(name: string, blobType: string, kind: SaveMediaKind): string {
  if (blobType && blobType !== "application/octet-stream") return blobType;
  const ext = (name.split(".").pop() || "").toLowerCase();
  const map: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    mp4: "video/mp4",
    m4v: "video/mp4",
    mov: "video/quicktime",
    webm: "video/webm",
  };
  return map[ext] || (kind === "video" ? "video/mp4" : "image/jpeg");
}

// ---------- ZIP (무압축 저장 방식, 외부 라이브러리 없음) ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export type ZipEntry = { name: string; data: Uint8Array };

export function buildZip(entries: ZipEntry[], now = new Date()): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const time = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
  const date = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
  const used = new Set<string>();
  for (const e of entries) {
    let name = e.name;
    for (let k = 2; used.has(name); k++) name = e.name.replace(/(\.[^.]+)?$/, `-${k}$1`);
    used.add(name);
    const nameBytes = enc.encode(name);
    const crc = crc32(e.data);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 이름
    lv.setUint16(8, 0, true);
    lv.setUint16(10, time, true);
    lv.setUint16(12, date, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, e.data.length, true);
    lv.setUint32(22, e.data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    parts.push(local, e.data);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, date, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, e.data.length, true);
    cv.setUint32(24, e.data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    central.push(cd);
    offset += local.length + e.data.length;
  }
  const cdSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  const total = offset + cdSize + 22;
  const out = new Uint8Array(total);
  let p = 0;
  for (const x of [...parts, ...central, end]) {
    out.set(x, p);
    p += x.length;
  }
  return out;
}

/** 파일 수·용량이 크면 여러 묶음으로 나눈다. */
export function splitIntoParts<T extends { size: number }>(files: T[], maxBytes = 60 * 1024 * 1024, maxCount = 10): T[][] {
  const parts: T[][] = [];
  let cur: T[] = [];
  let bytes = 0;
  for (const f of files) {
    if (cur.length && (bytes + f.size > maxBytes || cur.length >= maxCount)) {
      parts.push(cur);
      cur = [];
      bytes = 0;
    }
    cur.push(f);
    bytes += f.size;
  }
  if (cur.length) parts.push(cur);
  return parts;
}

export type LoadedFile = { file: File; size: number; kind: SaveMediaKind };

export async function fetchMediaFile(
  item: SaveMediaItem,
  index: number,
  fetcher: typeof fetch = fetch,
): Promise<LoadedFile> {
  // 보기용 주소를 먼저 받고, 실패하면 받기 주소를 쓴다.
  let res: Response | null = null;
  for (const u of [item.url, item.download_url]) {
    try {
      const r = await fetcher(u, { mode: "cors", credentials: "omit" });
      if (r.ok) {
        res = r;
        break;
      }
      if (r.status === 400 || r.status === 401 || r.status === 403) {
        const err = new Error("expired") as Error & { expired?: boolean };
        err.expired = true;
        throw err;
      }
    } catch (e) {
      if ((e as { expired?: boolean }).expired) throw e;
    }
  }
  if (!res) throw new Error("fetch_failed");
  const blob = await res.blob();
  const name = mediaFileName(item, index, blob.type);
  const type = mimeFor(name, blob.type, item.kind);
  const file = new File([blob], name, { type });
  return { file, size: file.size, kind: item.kind };
}

export function canShareFiles(files: File[], nav: Navigator | undefined = typeof navigator !== "undefined" ? navigator : undefined): boolean {
  try {
    return !!nav && typeof nav.share === "function" && typeof nav.canShare === "function" && nav.canShare({ files });
  } catch {
    return false;
  }
}

export function triggerBlobDownload(blob: Blob, name: string, doc: Document = document): void {
  const href = URL.createObjectURL(blob);
  const a = doc.createElement("a");
  a.href = href;
  a.download = name;
  a.rel = "noopener";
  a.style.display = "none";
  doc.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 60_000);
}
