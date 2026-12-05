export interface ScheduleSession {
  id: string;
  dayOfWeek: number; // 2 (Thứ 2) .. 7 (Thứ 7), 8 (Chủ nhật)
  dayLabel: string;
  startPeriod: number;
  endPeriod: number;
  lecturer: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  displayDate: string; // Original DD/MM/YY or DD/MM/YY - DD/MM/YY
  isPractice: boolean;
  occurrences: string[]; // Exact YYYY-MM-DD dates when this session takes place
  rawLine: string;
}

export interface CourseSection {
  id: string;
  courseCode: string;
  courseName: string;
  group: string;
  practiceGroup: string; // "-" or "01", "02", ...
  credits: number;
  className: string;
  totalSlots: number;
  remainingSlots: number;
  room: string;
  campus: string;
  rawSchedule: string;
  sessions: ScheduleSession[];
  lecturers: string[];
  days: number[];
  campuses: string[];
}

export interface CourseGroup {
  courseCode: string;
  courseName: string;
  credits: number;
  sections: CourseSection[];
}

export interface ConflictDetail {
  withSectionId: string;
  withCourseCode: string;
  withCourseName: string;
  withGroup: string;
  withPracticeGroup: string;
  dayOfWeek: number;
  dayLabel: string;
  overlapStartPeriod: number;
  overlapEndPeriod: number;
  overlapDates: string[]; // YYYY-MM-DD
}

export interface WeekInfo {
  weekNumber: number;
  startDate: string; // YYYY-MM-DD (Monday)
  endDate: string; // YYYY-MM-DD (Sunday)
  label: string;
  hasClasses: boolean;
}

export interface AutoSchedulePreferences {
  selectedCourseCodes: string[];
  preferredCampus: string; // "" | "Ngọc Trục" | "Hà Đông"
  avoidDays: number[]; // e.g., [7, 8]
  avoidMorning: boolean; // periods 1-5/6
  avoidAfternoon: boolean; // periods 7-12
  avoidEvening: boolean; // periods 13-14
  minimizeDaysAtSchool: boolean;
  preferCompactGaps: boolean;
  excludedLecturers: string[];
}

export interface GeneratedSchedule {
  id: string;
  sections: CourseSection[];
  score: number;
  daysAtSchool: number;
  totalGaps: number;
  campusSwitches: number;
  morningSessions: number;
  afternoonSessions: number;
  eveningSessions: number;
}

