import assert from "node:assert/strict";
import { isFeedbackPhotoSignedUrl, safeDownloadName, sameOriginDownloadUrl, thumbUrl } from "./media-url";

const signed = "https://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/feedback-photos/p-a/2026-01-05/x.jpg?token=abc.def";
assert.ok(isFeedbackPhotoSignedUrl(signed));
assert.ok(!isFeedbackPhotoSignedUrl("https://evil.example.com/storage/v1/object/sign/feedback-photos/x.jpg?token=t"));
assert.ok(!isFeedbackPhotoSignedUrl("https://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/e-contracts/x.pdf?token=t"));
assert.ok(!isFeedbackPhotoSignedUrl("https://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/feedback-photos/x.jpg"));
assert.ok(!isFeedbackPhotoSignedUrl("http://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/feedback-photos/x.jpg?token=t"));
assert.ok(!isFeedbackPhotoSignedUrl("javascript:alert(1)"));

assert.equal(thumbUrl(signed), `/api/feedback/media?mode=thumb&src=${encodeURIComponent(signed)}`);
assert.equal(thumbUrl("/local/p.jpg"), "/local/p.jpg");

const dl = sameOriginDownloadUrl({ url: signed, download_url: `${signed}&download=rideordie-2026-01-05-01.jpg` }, "rideordie-2026-01-05-01.jpg");
assert.ok(dl && dl.startsWith("/api/feedback/media?mode=download&"));
assert.equal(sameOriginDownloadUrl({ url: "https://example.com/a.jpg" }, "a.jpg"), null);

assert.equal(safeDownloadName("a/b.jpg"), "a_b.jpg");
assert.equal(safeDownloadName("noext"), "rideordie-photo.jpg");
assert.equal(safeDownloadName(null), "rideordie-photo.jpg");
console.log("media-url tests ok");
