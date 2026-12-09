import assert from "node:assert/strict";
import { slotsOverlap, overlappingReservations, type ExistingReservation } from "./booking";
import { computeAvailabilitySlots } from "./availability";

// 기존 강습 11:30-13:30 (비발디)
const existing: ExistingReservation[] = [
  {
    id: "e1",
    ski_resort: "비발디파크",
    lesson_date: "2026-12-29",
    lesson_start_hour: 11.5,
    lesson_duration_hours: 2,
    lesson_time: "11:30-13:30",
    reservation_status: "confirmed",
    payment_status: "completed",
  },
];

// 경계: 끝 == 다음 시작은 겹침 아님
assert.equal(slotsOverlap(13.5, 2, 11.5, 2), false);
assert.equal(slotsOverlap(13 + 29 / 60, 2, 11.5, 2), true);
assert.equal(overlappingReservations(existing, "비발디파크", 13.5, 2).length, 0);
assert.equal(overlappingReservations(existing, "비발디파크", 13 + 29 / 60, 2).length, 1);

// 정원 1이어도 13:30 시작은 예약 가능, 13:00 시작은 겹쳐서 마감
const slots = computeAvailabilitySlots({
  skiResort: "비발디파크",
  durationHours: 2,
  existing,
  capacity: 1,
});
const at = (h: number) => slots.find((s) => Math.abs(s.startHour - h) < 1e-9);
assert.equal(at(13.5)?.available, true, "13:30 시작 가능");
assert.equal(at(13)?.available, false, "13:00 시작은 기존 11:30-13:30과 겹침");

// 시 단위 경계: 기존 11:00-13:00, 13:00 시작 가능
const hourUnit: ExistingReservation[] = [
  { ...existing[0], lesson_start_hour: 11, lesson_time: "11:00-13:00" },
];
assert.equal(overlappingReservations(hourUnit, "비발디파크", 13, 2).length, 0);

console.log("adjacent slot tests passed");
