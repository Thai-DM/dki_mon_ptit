import type {
  AutoSchedulePreferences,
  ConflictDetail,
  CourseGroup,
  CourseSection,
  GeneratedSchedule,
  ScheduleSession,
  WeekInfo,
} from '../types/course';

export const DAY_LABELS: Record<number, string> = {
  2: 'Thứ 2',
  3: 'Thứ 3',
  4: 'Thứ 4',
  5: 'Thứ 5',
  6: 'Thứ 6',
  7: 'Thứ 7',
  8: 'Chủ nhật',
};

export const SHORT_DAY_LABELS: Record<number, string> = {
  2: 'T2',
  3: 'T3',
  4: 'T4',
  5: 'T5',
  6: 'T6',
  7: 'T7',
  8: 'CN',
};

// Standard PTIT period start-end times (07:00 - 18:50 for periods 1-12, 19:00 - 20:50 for 13-14)
export const PERIOD_TIMES: Record<number, { start: string; end: string }> = {
  1: { start: '07:00', end: '07:50' },
  2: { start: '08:00', end: '08:50' },
  3: { start: '09:00', end: '09:50' },
  4: { start: '10:00', end: '10:50' },
  5: { start: '11:00', end: '11:50' },
  6: { start: '12:00', end: '12:50' },
  7: { start: '13:00', end: '13:50' },
  8: { start: '14:00', end: '14:50' },
  9: { start: '15:00', end: '15:50' },
  10: { start: '16:00', end: '16:50' },
  11: { start: '17:00', end: '17:50' },
  12: { start: '18:00', end: '18:50' },
  13: { start: '19:00', end: '19:50' },
  14: { start: '20:00', end: '20:50' },
};

function parseVietnameseDateToISO(dateStr: string): string {
  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return '';
  const day = parts[0].padStart(2, '0');
  const month = parts[1].padStart(2, '0');
  const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
  return `${year}-${month}-${day}`;
}

export function formatISOToDisplayDate(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y.slice(2)}`;
}

// Convert JS getDay() (0=Sun, 1=Mon..6=Sat) to Vietnamese dayOfWeek (2..8)
function jsDayToVnDay(jsDay: number): number {
  return jsDay === 0 ? 8 : jsDay + 1;
}

function generateOccurrences(
  startIso: string,
  endIso: string,
  targetVnDay: number
): string[] {
  if (!startIso || !endIso) return [];
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];

  const dates: string[] = [];
  const cursor = new Date(start.getTime());
  // Safety cap at 365 days
  let guard = 0;
  while (cursor <= end && guard < 366) {
    if (jsDayToVnDay(cursor.getUTCDay()) === targetVnDay) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard++;
  }
  return dates;
}

function parseDayOfWeek(dayPart: string): number {
  const normalized = dayPart.trim().toLowerCase();
  if (normalized.includes('chủ nhật') || normalized === 'cn') return 8;
  const match = normalized.match(/(\d)/);
  if (match) {
    const num = Number(match[1]);
    if (num >= 2 && num <= 7) return num;
  }
  return 2;
}

export function parseScheduleLine(
  line: string,
  sectionId: string,
  index: number
): ScheduleSession | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  const isPractice = /\(TH\)/i.test(trimmed);
  const cleanLine = trimmed.replace(/\(TH\)/gi, '').trim();

  // Example: "Thứ 4, tiết 10 → 11, GV N.Đ.Hiến, 13/01/27 đến 27/01/27"
  // Or: "Thứ 5, tiết 3 → 3, GV Đ.N.Phong, 25/02/27"
  const regex =
    /^([^,]+),\s*tiết\s*(\d+)\s*(?:→|->|-)\s*(\d+),\s*(?:GV\s*)?([^,]+),\s*(\d{1,2}\/\d{1,2}\/\d{2,4})(?:\s*đến\s*(\d{1,2}\/\d{1,2}\/\d{2,4}))?/i;
  const match = cleanLine.match(regex);

  if (!match) {
    // Fallback parsing if format slightly varies
    const dayOfWeek = parseDayOfWeek(cleanLine.split(',')[0] || '');
    const periodMatch = cleanLine.match(/tiết\s*(\d+)\s*(?:→|->|-)?\s*(\d+)?/i);
    const startPeriod = periodMatch ? Number(periodMatch[1]) : 1;
    const endPeriod = periodMatch?.[2] ? Number(periodMatch[2]) : startPeriod;
    const dateMatches = cleanLine.match(/\d{1,2}\/\d{1,2}\/\d{2,4}/g) || [];
    const startDate = dateMatches[0] ? parseVietnameseDateToISO(dateMatches[0]) : '';
    const endDate = dateMatches[1]
      ? parseVietnameseDateToISO(dateMatches[1])
      : startDate;

    return {
      id: `${sectionId}-s${index}`,
      dayOfWeek,
      dayLabel: DAY_LABELS[dayOfWeek] || 'Thứ 2',
      startPeriod,
      endPeriod,
      lecturer: 'Chưa rõ',
      startDate,
      endDate,
      displayDate: dateMatches[1]
        ? `${dateMatches[0]} → ${dateMatches[1]}`
        : dateMatches[0] || '',
      isPractice,
      occurrences: generateOccurrences(startDate, endDate, dayOfWeek),
      rawLine: trimmed,
    };
  }

  const dayOfWeek = parseDayOfWeek(match[1]);
  const startPeriod = Number(match[2]);
  const endPeriod = Number(match[3]);
  const lecturer = match[4].trim();
  const rawStart = match[5].trim();
  const rawEnd = (match[6] || match[5]).trim();
  const startDate = parseVietnameseDateToISO(rawStart);
  const endDate = parseVietnameseDateToISO(rawEnd);

  return {
    id: `${sectionId}-s${index}`,
    dayOfWeek,
    dayLabel: DAY_LABELS[dayOfWeek] || 'Thứ 2',
    startPeriod,
    endPeriod,
    lecturer,
    startDate,
    endDate,
    displayDate: match[6] ? `${rawStart} → ${rawEnd}` : rawStart,
    isPractice,
    occurrences: generateOccurrences(startDate, endDate, dayOfWeek),
    rawLine: trimmed,
  };
}

export interface RawPortalObject {
  maMH?: string;
  tenMH?: string;
  nhom?: string;
  to?: string;
  soTC?: string | number;
  lop?: string;
  soLuong?: string | number;
  conLai?: string | number;
  phong?: string;
  coSo?: string;
  tkb?: string;
}

export type RawPortalEntry = string[] | RawPortalObject;

export function parsePortalRows(rawRows: unknown): CourseSection[] {
  if (!Array.isArray(rawRows)) {
    throw new Error('Dữ liệu JSON phải là một mảng (Array) các môn học/nhóm lớp.');
  }

  const sections: CourseSection[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];

    let courseCode = '';
    let courseName = '';
    let group = '';
    let practiceGroup = '-';
    let credits = 0;
    let className = '';
    let totalSlots = 0;
    let remainingSlots = 0;
    let room = '';
    let campus = '';
    let rawSchedule = '';

    if (Array.isArray(row)) {
      if (row.length < 12) continue;
      courseCode = String(row[1] ?? '').trim();
      courseName = String(row[2] ?? '').trim();
      group = String(row[3] ?? '').trim();
      practiceGroup = String(row[4] ?? '-').trim() || '-';
      credits = Number.parseInt(String(row[5] ?? '0'), 10) || 0;
      className = String(row[6] ?? '').trim();
      totalSlots = Number.parseInt(String(row[7] ?? '0'), 10) || 0;
      remainingSlots = Number.parseInt(String(row[8] ?? '0'), 10) || 0;
      room = String(row[9] ?? '').trim();
      campus = String(row[10] ?? '').trim();
      rawSchedule = String(row[11] ?? '').trim();
    } else if (row && typeof row === 'object') {
      const obj = row as RawPortalObject;
      courseCode = String(obj.maMH ?? '').trim();
      courseName = String(obj.tenMH ?? '').trim();
      group = String(obj.nhom ?? '').trim();
      practiceGroup = String(obj.to ?? '-').trim() || '-';
      credits = Number.parseInt(String(obj.soTC ?? '0'), 10) || 0;
      className = String(obj.lop ?? '').trim();
      totalSlots = Number.parseInt(String(obj.soLuong ?? '0'), 10) || 0;
      remainingSlots = Number.parseInt(String(obj.conLai ?? '0'), 10) || 0;
      room = String(obj.phong ?? '').trim();
      campus = String(obj.coSo ?? '').trim();
      rawSchedule = String(obj.tkb ?? '').trim();
    } else {
      continue;
    }

    if (!courseCode || !courseName) continue;

    let id = `${courseCode}__${group}__${practiceGroup}`;
    if (seenIds.has(id)) {
      id = `${id}__${i}`;
    }
    seenIds.add(id);

    const lines = rawSchedule
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const sessions: ScheduleSession[] = [];
    lines.forEach((line, idx) => {
      const parsed = parseScheduleLine(line, id, idx);
      if (parsed) sessions.push(parsed);
    });

    const lecturers = Array.from(new Set(sessions.map((s) => s.lecturer).filter(Boolean)));
    const days = Array.from(new Set(sessions.map((s) => s.dayOfWeek))).sort((a, b) => a - b);
    const campuses = campus
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    sections.push({
      id,
      courseCode,
      courseName,
      group,
      practiceGroup,
      credits,
      className,
      totalSlots,
      remainingSlots,
      room,
      campus,
      rawSchedule,
      sessions,
      lecturers,
      days,
      campuses,
    });
  }

  return sections;
}

export function groupSectionsByCourse(sections: CourseSection[]): CourseGroup[] {
  const map = new Map<string, CourseGroup>();
  for (const sec of sections) {
    const existing = map.get(sec.courseCode);
    if (existing) {
      existing.sections.push(sec);
    } else {
      map.set(sec.courseCode, {
        courseCode: sec.courseCode,
        courseName: sec.courseName,
        credits: sec.credits,
        sections: [sec],
      });
    }
  }
  return Array.from(map.values());
}

/**
 * Checks exact date + period overlap between two sections.
 * Two sections of the same courseCode are not treated as time conflicts (selecting one replaces the other).
 */
export function findSessionConflicts(
  candidate: CourseSection,
  registeredSections: CourseSection[]
): ConflictDetail[] {
  const conflicts: ConflictDetail[] = [];

  for (const reg of registeredSections) {
    if (reg.id === candidate.id || reg.courseCode === candidate.courseCode) continue;

    for (const sA of candidate.sessions) {
      const datesA = new Set(sA.occurrences);
      for (const sB of reg.sessions) {
        if (sA.dayOfWeek !== sB.dayOfWeek) continue;
        const overlapStart = Math.max(sA.startPeriod, sB.startPeriod);
        const overlapEnd = Math.min(sA.endPeriod, sB.endPeriod);
        if (overlapStart > overlapEnd) continue;

        // Check actual date intersection
        const overlapDates = sB.occurrences.filter((d) => datesA.has(d));
        if (overlapDates.length === 0) continue;

        conflicts.push({
          withSectionId: reg.id,
          withCourseCode: reg.courseCode,
          withCourseName: reg.courseName,
          withGroup: reg.group,
          withPracticeGroup: reg.practiceGroup,
          dayOfWeek: sA.dayOfWeek,
          dayLabel: sA.dayLabel,
          overlapStartPeriod: overlapStart,
          overlapEndPeriod: overlapEnd,
          overlapDates,
        });
      }
    }
  }

  return conflicts;
}

export function getAllWeeksFromSections(sections: CourseSection[]): WeekInfo[] {
  const allDates = new Set<string>();
  for (const sec of sections) {
    for (const s of sec.sessions) {
      for (const d of s.occurrences) {
        allDates.add(d);
      }
    }
  }
  if (allDates.size === 0) return [];

  const sorted = Array.from(allDates).sort();
  const minDate = new Date(`${sorted[0]}T00:00:00Z`);
  const maxDate = new Date(`${sorted[sorted.length - 1]}T00:00:00Z`);

  // Align minDate to Monday
  const day = minDate.getUTCDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  minDate.setUTCDate(minDate.getUTCDate() + diffToMon);

  const weeks: WeekInfo[] = [];
  const cursor = new Date(minDate.getTime());
  let weekNum = 1;

  while (cursor <= maxDate && weekNum <= 52) {
    const startIso = cursor.toISOString().slice(0, 10);
    const endCursor = new Date(cursor.getTime());
    endCursor.setUTCDate(endCursor.getUTCDate() + 6);
    const endIso = endCursor.toISOString().slice(0, 10);

    let hasClasses = false;
    for (const d of allDates) {
      if (d >= startIso && d <= endIso) {
        hasClasses = true;
        break;
      }
    }

    weeks.push({
      weekNumber: weekNum,
      startDate: startIso,
      endDate: endIso,
      label: `Tuần ${weekNum} (${formatISOToDisplayDate(startIso)} - ${formatISOToDisplayDate(endIso)})`,
      hasClasses,
    });

    cursor.setUTCDate(cursor.getUTCDate() + 7);
    weekNum++;
  }

  return weeks;
}

/**
 * Generates top non-conflicting schedules using backtracking + scoring.
 */
export function generateAutoSchedules(
  allSections: CourseSection[],
  prefs: AutoSchedulePreferences,
  maxResults = 30
): GeneratedSchedule[] {
  const courseGroups = prefs.selectedCourseCodes
    .map((code) =>
      allSections.filter((sec) => {
        if (sec.courseCode !== code) return false;
        if (
          prefs.excludedLecturers.length > 0 &&
          sec.lecturers.some((l) => prefs.excludedLecturers.includes(l))
        ) {
          return false;
        }
        if (prefs.avoidDays.length > 0) {
          // Only reject if a non-practice or any session falls on avoided day? Reject any session on avoided day.
          if (sec.days.some((d) => prefs.avoidDays.includes(d))) return false;
        }
        if (prefs.avoidMorning && sec.sessions.some((s) => s.startPeriod <= 6)) {
          return false;
        }
        if (
          prefs.avoidAfternoon &&
          sec.sessions.some((s) => s.startPeriod <= 12 && s.endPeriod >= 7)
        ) {
          return false;
        }
        if (prefs.avoidEvening && sec.sessions.some((s) => s.endPeriod >= 13)) {
          return false;
        }
        return true;
      })
    )
    .filter((arr) => arr.length > 0);

  if (courseGroups.length !== prefs.selectedCourseCodes.length || courseGroups.length === 0) {
    return [];
  }

  // Sort course groups smallest first to prune backtracking early
  courseGroups.sort((a, b) => a.length - b.length);

  const validCombinations: CourseSection[][] = [];
  const MAX_RAW_SEARCH = 250;

  function backtrack(idx: number, current: CourseSection[]) {
    if (validCombinations.length >= MAX_RAW_SEARCH) return;
    if (idx === courseGroups.length) {
      validCombinations.push([...current]);
      return;
    }

    for (const sec of courseGroups[idx]) {
      const conflicts = findSessionConflicts(sec, current);
      if (conflicts.length === 0) {
        current.push(sec);
        backtrack(idx + 1, current);
        current.pop();
      }
    }
  }

  backtrack(0, []);

  const scored: GeneratedSchedule[] = validCombinations.map((combo, idx) => {
    const activeDays = new Set<number>();
    const periodsByDay = new Map<number, Array<{ start: number; end: number; campus: string }>>();
    let morningSessions = 0;
    let afternoonSessions = 0;
    let eveningSessions = 0;
    let preferredCampusMatches = 0;

    for (const sec of combo) {
      if (prefs.preferredCampus && sec.campuses.includes(prefs.preferredCampus)) {
        preferredCampusMatches++;
      }
      for (const s of sec.sessions) {
        activeDays.add(s.dayOfWeek);
        if (s.startPeriod <= 6) morningSessions++;
        if (s.startPeriod <= 12 && s.endPeriod >= 7) afternoonSessions++;
        if (s.endPeriod >= 13) eveningSessions++;

        const list = periodsByDay.get(s.dayOfWeek) || [];
        list.push({ start: s.startPeriod, end: s.endPeriod, campus: sec.campus });
        periodsByDay.set(s.dayOfWeek, list);
      }
    }

    let totalGaps = 0;
    let campusSwitches = 0;

    for (const [, list] of periodsByDay) {
      const sorted = [...list].sort((a, b) => a.start - b.start);
      for (let i = 1; i < sorted.length; i++) {
        const gap = sorted[i].start - sorted[i - 1].end - 1;
        if (gap > 0) totalGaps += gap;
        if (sorted[i].campus !== sorted[i - 1].campus) campusSwitches++;
      }
    }

    let score = 100;
    if (prefs.minimizeDaysAtSchool) {
      score -= activeDays.size * 12;
    } else {
      score -= activeDays.size * 4;
    }
    if (prefs.preferCompactGaps) {
      score -= totalGaps * 2;
    } else {
      score -= totalGaps * 0.5;
    }
    score -= campusSwitches * 6;
    score += preferredCampusMatches * 8;

    return {
      id: `auto-${idx}`,
      sections: combo,
      score: Math.round(score * 10) / 10,
      daysAtSchool: activeDays.size,
      totalGaps,
      campusSwitches,
      morningSessions,
      afternoonSessions,
      eveningSessions,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxResults);
}

export function buildICSContent(sections: CourseSection[]): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PTIT Course Planner//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const pad = (n: number) => String(n).padStart(2, '0');

  for (const sec of sections) {
    for (const s of sec.sessions) {
      const startTime = PERIOD_TIMES[s.startPeriod]?.start || '07:00';
      const endTime = PERIOD_TIMES[s.endPeriod]?.end || '08:40';
      const [sh, sm] = startTime.split(':').map(Number);
      const [eh, em] = endTime.split(':').map(Number);

      for (const occDate of s.occurrences) {
        const compactDate = occDate.replace(/-/g, '');
        const dtStart = `${compactDate}T${pad(sh)}${pad(sm)}00`;
        const dtEnd = `${compactDate}T${pad(eh)}${pad(em)}00`;
        const uid = `${sec.id}-${s.id}-${compactDate}@course-planner`;

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${uid}`);
        lines.push(`DTSTART;TZID=Asia/Ho_Chi_Minh:${dtStart}`);
        lines.push(`DTEND;TZID=Asia/Ho_Chi_Minh:${dtEnd}`);
        lines.push(
          `SUMMARY:${sec.courseCode} - ${sec.courseName} (N${sec.group}${
            sec.practiceGroup !== '-' ? `/TH${sec.practiceGroup}` : ''
          }${s.isPractice ? ' - TH' : ''})`
        );
        lines.push(`LOCATION:${sec.room} (${sec.campus})`);
        lines.push(
          `DESCRIPTION:GV: ${s.lecturer} | Lớp: ${sec.className} | Tiết ${s.startPeriod}-${s.endPeriod}`
        );
        lines.push('END:VEVENT');
      }
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
