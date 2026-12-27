import assert from "node:assert/strict";
import { availableSports, filterFeedbacksBySport, givenNameOnly } from "./display";
import { buildHistoryFromFeedbacks, safeFeedbackPhotos } from "./history";
import type { FeedbackSession, FeedbackStudent } from "./types";

// 1. 기본 강습생 이름(1:3 포함)이 잘리지 않고 그대로 유지되어야 한다.
assert.equal(givenNameOnly("강습생"), "강습생");
assert.equal(givenNameOnly("강습생 1"), "강습생 1");
assert.equal(givenNameOnly("강습생 2"), "강습생 2");
assert.equal(givenNameOnly("강습생 3"), "강습생 3");

// 2. 같은 강습생이 스키·보드를 모두 받아도 종목별 이력과 영상이 섞이지 않아야 한다.
const skiSession: FeedbackSession = {
  id: "fb-ski",
  session_date: "2026-12-27",
  sport: "ski",
  instructor_display_name: "담당 강사",
  items: [{ label: "A자 정지", kind: "step", mark: "o", step_comment: null }],
  next_focus: "턴 연결",
  instructor_note: "스키 자세 안정적",
  day_summary: "스키 1회차",
  photos: [],
  videos: [
    {
      id: "vid-ski",
      url: "https://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/feedback-videos/ski.mp4?token=1",
      download_url:
        "https://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/feedback-videos/ski.mp4?token=1&download=ski.mp4",
      bytes: 120_000_000,
      expires_at: "2027-01-03T00:00:00.000Z",
      width: null,
      height: null,
    },
  ],
};

const boardSession: FeedbackSession = {
  id: "fb-board",
  session_date: "2026-12-27",
  sport: "board",
  instructor_display_name: "담당 강사",
  items: [{ label: "힐사이드 슬립", kind: "step", mark: "triangle", step_comment: null }],
  next_focus: "토사이드",
  instructor_note: "보드 균형 연습",
  day_summary: "보드 1회차",
  photos: [],
  videos: [
    {
      id: "vid-board",
      url: "https://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/feedback-videos/board.mp4?token=2",
      download_url:
        "https://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/feedback-videos/board.mp4?token=2&download=board.mp4",
      bytes: 240_000_000,
      expires_at: "2027-01-03T00:00:00.000Z",
      width: null,
      height: null,
    },
  ],
};

const student: FeedbackStudent = {
  student_key: "manual:1",
  display_name: "강습생 1",
  sport: "ski",
  is_junior_eligible: false,
  feedbacks: [skiSession, boardSession],
  badges: [],
  progress: null,
};

assert.deepEqual(availableSports(student), ["ski", "board"]);
assert.deepEqual(filterFeedbacksBySport(student.feedbacks, "ski").map((s) => s.id), ["fb-ski"]);
assert.deepEqual(filterFeedbacksBySport(student.feedbacks, "board").map((s) => s.id), ["fb-board"]);

const skiHist = buildHistoryFromFeedbacks(student.feedbacks, "ski");
const boardHist = buildHistoryFromFeedbacks(student.feedbacks, "board");
assert.equal(skiHist.sessions.length, 1);
assert.deepEqual(skiHist.sessions[0]?.videos?.map((v) => v.id), ["vid-ski"]);
assert.equal(boardHist.sessions.length, 1);
assert.deepEqual(boardHist.sessions[0]?.videos?.map((v) => v.id), ["vid-board"]);

// 3. 사진이 30장 이상이어도 20장에서 잘리지 않고 모두 통과해야 한다.
const thirtyPhotos = Array.from({ length: 30 }, (_, i) => ({
  id: `p-${i + 1}`,
  url: `https://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/feedback-photos/p-${i + 1}.jpg?token=abc`,
  download_url: `https://qckxmzvnshnfqpkrkzoj.supabase.co/storage/v1/object/sign/feedback-photos/p-${i + 1}.jpg?token=abc&download=p-${i + 1}.jpg`,
  width: 1200,
  height: 900,
}));
assert.equal(safeFeedbackPhotos(thirtyPhotos).length, 30);

console.log("student-sport.test.ts: ALL PASSED");
