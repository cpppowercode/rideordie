import { earliestVideoDeletion as earliest } from "./videos";
import assert from "node:assert/strict";
import { buildHistoryFromFeedbacks, resolveStudentHistory } from "./history";
import { safeFeedbackVideos, videoExpired, videoRemainingLabel } from "./videos";
import type { FeedbackSession, FeedbackStudent } from "./types";

const base = "https://x.supabase.co/storage/v1/object/sign/feedback-videos/";
const videos = Array.from({ length: 25 }, (_, i) => ({
  id: "v" + i,
  url: base + i + ".mov?token=t",
  download_url: base + i + ".mov?token=t&download=a.mov",
  bytes: 6_000_000_000,
  expires_at: "2027-01-03T00:00:00.000Z",
}));
const bad = [
  { ...videos[0]!, id: "bad1", url: "javascript:alert(1)" },
  { ...videos[0]!, id: "bad2", download_url: "https://evil.example/a.mov" },
  { ...videos[0]!, id: "bad3", url: "https://x.supabase.co/storage/v1/object/public/feedback-videos/a.mov" },
];
assert.equal(safeFeedbackVideos([...videos, ...bad]).length, 25);
assert.equal(safeFeedbackVideos(videos)[0]!.bytes, 6_000_000_000);

const feedback: FeedbackSession = {
  id: "f1",
  session_date: "2026-12-27",
  sport: "ski",
  instructor_display_name: "담당 강사",
  items: [],
  next_focus: null,
  instructor_note: null,
  photos: [],
  videos,
};
const h = buildHistoryFromFeedbacks([feedback]);
assert.equal(h.sessions[0]!.videos!.length, 25);
assert.equal(h.sessions[0]!.videos![0]!.expires_at, videos[0]!.expires_at);
const student = {
  student_key: "s",
  display_name: "테스트",
  is_junior_eligible: false,
  feedbacks: [feedback],
  step_groups: [],
  history: h,
} as unknown as FeedbackStudent;
assert.equal(resolveStudentHistory(student).sessions[0]!.videos!.length, 25);

const now = Date.parse("2026-12-27T00:00:00.000Z");
assert.equal(videoRemainingLabel(videos[0]!.expires_at, now), "7일 남음");
assert.equal(videoExpired(videos[0]!.expires_at, Date.parse(videos[0]!.expires_at)), true);
// 분할 영상 스트림 URL(admin.rideordie.kr / vercel preview) 허용 및 위조 차단
const streamId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const streamVideo = {
  id: streamId,
  url: `https://admin.rideordie.kr/api/feedback/videos/${streamId}/stream?token=sig.abc`,
  download_url: `https://admin.rideordie.kr/api/feedback/videos/${streamId}/stream?token=sig.abc&download=1`,
  bytes: 481_619_395,
  expires_at: "2027-01-03T00:00:00.000Z",
};
assert.equal(safeFeedbackVideos([streamVideo]).length, 1);
assert.equal(
  safeFeedbackVideos([
    { ...streamVideo, url: `https://evil.example/api/feedback/videos/${streamId}/stream?token=sig` },
    { ...streamVideo, url: `https://admin.rideordie.kr/api/feedback/videos/not-a-uuid/stream?token=sig` },
    { ...streamVideo, url: `https://admin.rideordie.kr/api/feedback/videos/${streamId}/stream` },
  ]).length,
  0,
);
console.log("videos.test.ts OK");


assert.deepEqual(earliest(videos, now), { expiresAt: videos[0]!.expires_at, varies: false });
assert.deepEqual(
  earliest([{ expires_at: "2027-01-05T00:00:00.000Z" }, videos[0]!, { expires_at: "2026-12-01T00:00:00.000Z" }], now),
  { expiresAt: videos[0]!.expires_at, varies: true },
);
assert.equal(earliest([{}], now), null);
