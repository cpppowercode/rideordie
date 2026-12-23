import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import {
  buildZip, crc32, detectBrowser, guessKind, kakaoExternalUrl, mediaFileName, mimeFor, splitIntoParts,
} from "./media-save";

// crc32 알려진 값
assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);

// UA 분기
const ios = detectBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1");
assert.ok(ios.ios && ios.mobile && !ios.kakao);
const and = detectBrowser("Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36");
assert.ok(and.android && and.mobile && !and.kakao);
const kAnd = detectBrowser("Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36 KAKAOTALK 10.5.0");
assert.ok(kAnd.kakao && kAnd.android);
const kIos = detectBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 KAKAOTALK 10.5.0");
assert.ok(kIos.kakao && kIos.ios);
const pc = detectBrowser("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36");
assert.ok(!pc.mobile && !pc.ios);
assert.equal(kakaoExternalUrl("https://rideordie.kr/feedback/abc?x=1"), "kakaotalk://web/openExternal?url=https%3A%2F%2Frideordie.kr%2Ffeedback%2Fabc%3Fx%3D1");

// 종류 판별
assert.equal(guessKind({ url: "https://x.supabase.co/storage/v1/object/sign/feedback-photos/a/b.jpg?token=t" }), "image");
assert.equal(guessKind({ url: "https://x.supabase.co/storage/v1/object/sign/feedback-media/a/b.mp4?token=t" }), "video");
assert.equal(guessKind({ url: "https://x/y", content_type: "video/quicktime" }), "video");

// 파일 이름
const base = "https://x.supabase.co/storage/v1/object/sign/feedback-photos/p-a/2026-01-05/";
assert.equal(mediaFileName({ id: "1", url: base + "p1.jpg?token=t", download_url: base + "p1.jpg?token=t&download=rideordie-2026-01-05-01.jpg", kind: "image" }, 0), "rideordie-2026-01-05-01.jpg");
assert.equal(mediaFileName({ id: "2", url: base + "v1.mp4?token=t", download_url: base + "v1.mp4?token=t", kind: "video" }, 1), "rideordie-video-02.mp4");
assert.equal(mimeFor("a.jpg", "application/octet-stream", "image"), "image/jpeg");
assert.equal(mimeFor("a.mp4", "", "video"), "video/mp4");

// 나누기
const parts = splitIntoParts(Array.from({ length: 20 }, () => ({ size: 3 * 1024 * 1024 })));
assert.ok(parts.length >= 2 && parts.every((p) => p.length <= 10));
assert.equal(parts.flat().length, 20);
assert.equal(splitIntoParts([{ size: 1 }, { size: 1 }]).length, 1);

// ZIP: 시스템 unzip 으로 검사
const enc = new TextEncoder();
const zip = buildZip([
  { name: "rideordie-sajin-01.jpg", data: enc.encode("hello") },
  { name: "b.mp4", data: new Uint8Array([0, 1, 2, 3, 255]) },
  { name: "b.mp4", data: enc.encode("dup") },
]);
fs.writeFileSync("/tmp/media-save-test.zip", zip);
const out = execFileSync("unzip", ["-t", "/tmp/media-save-test.zip"]).toString();
assert.ok(out.includes("No errors"));
assert.equal(execFileSync("unzip", ["-p", "/tmp/media-save-test.zip", "rideordie-sajin-01.jpg"]).toString(), "hello");
console.log("media-save tests ok", parts.map((p) => p.length));
