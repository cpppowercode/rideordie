"use client";

import { useMemo, useState } from "react";
import {
  availableSports,
  filterFeedbacksBySport,
  formatSessionDate,
  givenNameOnly,
  latestFeedback,
  sportLabel,
  visibleBadges,
} from "@/lib/customer-feedback/display";
import { resolveStudentHistory } from "@/lib/customer-feedback/history";
import type { FeedbackStudent } from "@/lib/customer-feedback/types";
import { BadgeRack } from "./BadgeRack";
import { HistoryViews } from "./HistoryViews";
import { availableMedia, useCustomerMediaSave } from "./CustomerMediaSave";
import { JuniorGradeCard } from "./JuniorGradeCard";

type StudentFeedbackCardProps = {
  student: FeedbackStudent;
  showStudentSave?: boolean;
};

export function StudentFeedbackCard({ student, showStudentSave = false }: StudentFeedbackCardProps) {
  const { save, busy } = useCustomerMediaSave();
  const allMedia = availableMedia(resolveStudentHistory(student).sessions.flatMap((s) => [
    ...(s.photos ?? []).map((p) => ({ id: p.id, kind: "photo" as const, url: p.url, download_url: p.download_url })),
    ...(s.videos ?? []).map((v) => ({ id: v.id, kind: "video" as const, url: v.url, download_url: v.download_url, bytes: v.bytes, expires_at: v.expires_at })),
  ]));
  const sports = useMemo(() => availableSports(student), [student]);
  const [sport, setSport] = useState<"ski" | "board">(
    () => sports[0] ?? "ski",
  );

  const activeSport = sports.includes(sport) ? sport : sports[0] ?? "ski";
  const sessions =
    sports.length > 0
      ? filterFeedbacksBySport(student.feedbacks, activeSport)
      : student.feedbacks
          .slice()
          .sort((a, b) => a.session_date.localeCompare(b.session_date));

  const history = useMemo(
    () =>
      resolveStudentHistory(
        student,
        sports.length > 0 ? activeSport : undefined,
      ),
    [student, sports.length, activeSport],
  );

  const latest = latestFeedback(sessions);
  const name = givenNameOnly(student.display_name);
  const showToggle = sports.length > 1;
  const badges = visibleBadges(student);

  return (
    <div className="customer" data-student-key={student.student_key}>
      <div className="head">
        <h1>
          {name} {sportLabel(activeSport)} 기록
        </h1>
        <dl className="meta">
          {latest ? (
            <div>
              <dt>최근 강습</dt>
              <dd>{formatSessionDate(latest.session_date).replace(/\s/g, "")}</dd>
            </div>
          ) : null}
          <div>
            <dt>기록</dt>
            <dd>{sessions.length}회</dd>
          </div>
        </dl>
        {showToggle ? (
          <div
            className="toggle"
            role="group"
            aria-label="종목 선택"
            style={{ marginTop: "var(--space-sm)" }}
          >
            {sports.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={activeSport === s}
                onClick={() => setSport(s)}
              >
                {sportLabel(s)}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {showStudentSave && allMedia.length > 0 ? (
        <button
          type="button"
          className="btn btn--quiet media-btn media-btn--wide"
          disabled={busy}
          onClick={() => save(allMedia)}
          data-testid="customer-media-save-student"
        >
          {name} 사진·영상 저장 ({allMedia.length}개)
        </button>
      ) : null}

      <BadgeRack badges={badges} />

      {student.is_junior_eligible ? (
        <JuniorGradeCard progress={student.progress} />
      ) : null}

      <HistoryViews history={history} />
    </div>
  );
}
