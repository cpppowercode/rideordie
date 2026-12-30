import type { FeedbackStudent } from "@/lib/customer-feedback/types";
import { LogoutButton } from "./LogoutButton";
import { StudentFeedbackCard } from "./StudentFeedbackCard";
import { resolveStudentHistory } from "@/lib/customer-feedback/history";
import { CustomerMediaOverview, CustomerMediaSaveProvider, type CustomerSaveItem } from "./CustomerMediaSave";

function studentMedia(student: FeedbackStudent): CustomerSaveItem[] {
  const history = resolveStudentHistory(student);
  return history.sessions.flatMap((s) => [
    ...(s.photos ?? []).map((p) => ({ id: p.id, kind: "photo" as const, url: p.url, download_url: p.download_url })),
    ...(s.videos ?? []).map((v) => ({ id: v.id, kind: "video" as const, url: v.url, download_url: v.download_url, bytes: v.bytes, expires_at: v.expires_at })),
  ]);
}

type FeedbackListProps = {
  students: FeedbackStudent[];
};

export function FeedbackList({ students }: FeedbackListProps) {
  return (
    <CustomerMediaSaveProvider
      styles={{
        panel: "customer-save-panel media-status",
        primary: "btn media-btn media-btn--wide",
        quiet: "btn btn--quiet media-btn media-btn--wide",
      }}
    >
    <div className="list-stack" style={{ display: "grid", gap: "var(--space-xl)" }}>
      <div
        className="list-top"
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "var(--space-md)",
        }}
      >
        <div className="head" style={{ marginBottom: 0 }}>
          <h1>내 강습 피드백</h1>
          <p className="note break-keep">강습생과 종목별로 최신 피드백과 회차 기록을 볼 수 있습니다.</p>
        </div>
        <LogoutButton />
      </div>

      <CustomerMediaOverview
        items={students.flatMap(studentMedia)}
        styles={{
          wrap: "sub",
          notice: "nextwell",
          title: "customer-save-notice",
          sub: "note",
          primary: "btn media-btn media-btn--wide",
        }}
      />

      {students.length === 0 ? (
        <p className="empty">아직 발행된 피드백이 없습니다.</p>
      ) : (
        students.map((student, idx) => (
          <StudentFeedbackCard showStudentSave={students.length > 1} key={`${student.student_key}:${student.sport}:${idx}`} student={student} />
        ))
      )}
    </div>
    </CustomerMediaSaveProvider>
  );
}
