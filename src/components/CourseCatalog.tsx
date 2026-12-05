import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Filter,
  MapPin,
  Search,
  User,
  Users,
} from 'lucide-react';
import type {
  ConflictDetail,
  CourseGroup,
  CourseSection,
  ScheduleSession,
} from '../types/course';
import {
  DAY_LABELS,
  SHORT_DAY_LABELS,
  findSessionConflicts,
  formatISOToDisplayDate,
} from '../utils/parser';
import { getCourseColor } from '../utils/colors';

interface CourseCatalogProps {
  courseGroups: CourseGroup[];
  allCourseCodes: string[];
  registeredSections: CourseSection[];
  onToggleSection: (section: CourseSection) => void;
  onHoverSection: (section: CourseSection | null) => void;
}

interface MergedSessionSummary {
  key: string;
  dayLabel: string;
  shortDay: string;
  startPeriod: number;
  endPeriod: number;
  lecturer: string;
  isPractice: boolean;
  dates: string[];
}

function summarizeSessions(sessions: ScheduleSession[]): MergedSessionSummary[] {
  const map = new Map<string, MergedSessionSummary>();
  for (const s of sessions) {
    const key = `${s.dayOfWeek}|${s.startPeriod}|${s.endPeriod}|${s.lecturer}|${s.isPractice}`;
    const existing = map.get(key);
    if (existing) {
      if (!existing.dates.includes(s.displayDate)) {
        existing.dates.push(s.displayDate);
      }
    } else {
      map.set(key, {
        key,
        dayLabel: s.dayLabel,
        shortDay: SHORT_DAY_LABELS[s.dayOfWeek] || s.dayLabel,
        startPeriod: s.startPeriod,
        endPeriod: s.endPeriod,
        lecturer: s.lecturer,
        isPractice: s.isPractice,
        dates: [s.displayDate],
      });
    }
  }
  return Array.from(map.values());
}

export const CourseCatalog: React.FC<CourseCatalogProps> = ({
  courseGroups,
  allCourseCodes,
  registeredSections,
  onToggleSection,
  onHoverSection,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState<string>('');
  const [classFilter, setClassFilter] = useState<string>('');
  const [dayFilter, setDayFilter] = useState<number | null>(null);
  const [hideConflicting, setHideConflicting] = useState(false);
  const [expandedCourses, setExpandedCourses] = useState<Set<string>>(() => {
    return new Set(courseGroups.slice(0, 1).map((g) => g.courseCode));
  });

  const registeredByCourse = useMemo(() => {
    const map = new Map<string, CourseSection>();
    for (const sec of registeredSections) {
      map.set(sec.courseCode, sec);
    }
    return map;
  }, [registeredSections]);

  const registeredIdSet = useMemo(
    () => new Set(registeredSections.map((s) => s.id)),
    [registeredSections]
  );

  const availableCampuses = useMemo(() => {
    const set = new Set<string>();
    for (const g of courseGroups) {
      for (const s of g.sections) {
        for (const c of s.campuses) set.add(c);
      }
    }
    return Array.from(set).sort();
  }, [courseGroups]);

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    for (const g of courseGroups) {
      for (const s of g.sections) {
        if (s.className) set.add(s.className);
      }
    }
    return Array.from(set).sort();
  }, [courseGroups]);

  // Compute conflicts map for every section against currently registered sections
  const conflictMap = useMemo(() => {
    const map = new Map<string, ConflictDetail[]>();
    for (const g of courseGroups) {
      for (const s of g.sections) {
        map.set(s.id, findSessionConflicts(s, registeredSections));
      }
    }
    return map;
  }, [courseGroups, registeredSections]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return courseGroups
      .map((group) => {
        const courseMatchesQuery =
          !q ||
          group.courseCode.toLowerCase().includes(q) ||
          group.courseName.toLowerCase().includes(q);

        const sections = group.sections.filter((sec) => {
          if (campusFilter && !sec.campuses.includes(campusFilter)) return false;
          if (classFilter && sec.className !== classFilter) return false;
          if (dayFilter !== null && !sec.days.includes(dayFilter)) return false;

          const conflicts = conflictMap.get(sec.id) || [];
          if (
            hideConflicting &&
            conflicts.length > 0 &&
            !registeredIdSet.has(sec.id)
          ) {
            return false;
          }

          if (!q || courseMatchesQuery) return true;

          return (
            sec.group.toLowerCase().includes(q) ||
            sec.className.toLowerCase().includes(q) ||
            sec.room.toLowerCase().includes(q) ||
            sec.campus.toLowerCase().includes(q) ||
            sec.lecturers.some((l) => l.toLowerCase().includes(q))
          );
        });

        return { ...group, sections };
      })
      .filter((g) => g.sections.length > 0);
  }, [
    courseGroups,
    searchQuery,
    campusFilter,
    classFilter,
    dayFilter,
    hideConflicting,
    conflictMap,
    registeredIdSet,
  ]);

  const toggleCourseExpand = (code: string) => {
    setExpandedCourses((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedCourses(new Set(filteredGroups.map((g) => g.courseCode)));
  };

  const collapseAll = () => {
    setExpandedCourses(new Set());
  };

  return (
    <div className="flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header & Search */}
      <div className="p-3.5 border-b border-slate-200 bg-slate-50/70 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span>Danh sách môn học mở đăng ký</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
              {filteredGroups.length} môn
            </span>
          </h2>
          <div className="flex items-center gap-1.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={expandAll}
              className="text-indigo-600 hover:text-indigo-800 px-1.5 py-0.5 rounded hover:bg-indigo-50"
            >
              Mở tất cả
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={collapseAll}
              className="text-slate-600 hover:text-slate-900 px-1.5 py-0.5 rounded hover:bg-slate-200/60"
            >
              Thu gọn
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mã môn, tên môn, giảng viên, phòng, lớp..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Filter className="w-3.5 h-3.5" />
          </div>

          <select
            value={campusFilter}
            onChange={(e) => setCampusFilter(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">Tất cả cơ sở</option>
            {availableCampuses.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 max-w-[130px]"
          >
            <option value="">Tất cả lớp</option>
            {availableClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>

          <select
            value={dayFilter === null ? '' : String(dayFilter)}
            onChange={(e) =>
              setDayFilter(e.target.value ? Number(e.target.value) : null)
            }
            className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">Tất cả các thứ</option>
            {[2, 3, 4, 5, 6, 7, 8].map((d) => (
              <option key={d} value={d}>
                {DAY_LABELS[d]}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none ml-auto bg-white border border-slate-200 rounded-lg px-2.5 py-1 hover:bg-slate-50">
            <input
              type="checkbox"
              checked={hideConflicting}
              onChange={(e) => setHideConflicting(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Ẩn nhóm trùng lịch</span>
          </label>
        </div>
      </div>

      {/* Course Accordions */}
      <div className="divide-y divide-slate-200 max-h-[680px] overflow-y-auto">
        {filteredGroups.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Không tìm thấy môn học hoặc nhóm lớp phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          filteredGroups.map((group) => {
            const isExpanded =
              expandedCourses.has(group.courseCode) ||
              searchQuery.trim().length > 0;
            const registeredSec = registeredByCourse.get(group.courseCode);
            const color = getCourseColor(group.courseCode, allCourseCodes);

            return (
              <div key={group.courseCode} className="bg-white">
                {/* Course Group Header */}
                <button
                  type="button"
                  onClick={() => toggleCourseExpand(group.courseCode)}
                  className="w-full px-3.5 py-3 flex items-start justify-between gap-2 text-left hover:bg-slate-50/80 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${color.dot}`}
                      />
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {group.courseCode}
                      </span>
                      <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {group.credits} TC
                      </span>
                      <span className="text-[11px] text-slate-500">
                        ({group.sections.length} nhóm)
                      </span>
                      {registeredSec && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <Check className="w-3 h-3" />
                          Nhóm {registeredSec.group}
                          {registeredSec.practiceGroup !== '-'
                            ? ` • TH ${registeredSec.practiceGroup}`
                            : ''}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-800 mt-1 truncate">
                      {group.courseName}
                    </div>
                  </div>
                  <div className="text-slate-400 mt-0.5 shrink-0">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {/* Sections List */}
                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 space-y-2 bg-slate-50/50 border-t border-slate-100">
                    {group.sections.map((sec) => {
                      const isSelected = registeredIdSet.has(sec.id);
                      const isSameCourseOtherGroup =
                        !!registeredSec && !isSelected;
                      const conflicts = conflictMap.get(sec.id) || [];
                      const hasConflict = conflicts.length > 0;
                      const mergedSessions = summarizeSessions(sec.sessions);

                      return (
                        <div
                          key={sec.id}
                          onMouseEnter={() => onHoverSection(sec)}
                          onMouseLeave={() => onHoverSection(null)}
                          className={`rounded-xl border p-2.5 transition-all ${
                            isSelected
                              ? 'bg-emerald-50/70 border-emerald-400 ring-1 ring-emerald-400/40'
                              : hasConflict
                                ? 'bg-red-50/30 border-red-200 hover:border-red-300'
                                : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-xs'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-slate-900 text-white">
                                Nhóm {sec.group}
                              </span>
                              {sec.practiceGroup !== '-' && (
                                <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200">
                                  Tổ TH {sec.practiceGroup}
                                </span>
                              )}
                              <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                                {sec.className}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onToggleSection(sec)}
                              className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                isSelected
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : hasConflict
                                    ? 'bg-red-100 text-red-700 hover:bg-red-200 border border-red-200'
                                    : isSameCourseOtherGroup
                                      ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
                                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                              }`}
                            >
                              {isSelected
                                ? 'Đang chọn'
                                : hasConflict
                                  ? 'Trùng lịch'
                                  : isSameCourseOtherGroup
                                    ? 'Đổi nhóm'
                                    : 'Chọn'}
                            </button>
                          </div>

                          {/* Meta info: Room, Campus, Slots */}
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              <span className="font-medium text-slate-800">
                                {sec.room}
                              </span>
                              <span>({sec.campus})</span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3 h-3 text-slate-400" />
                              <span>
                                SL: {sec.remainingSlots}/{sec.totalSlots}
                              </span>
                            </span>
                          </div>

                          {/* Summarized sessions */}
                          <div className="mt-2 space-y-1">
                            {mergedSessions.map((ms) => (
                              <div
                                key={ms.key}
                                className={`text-[11px] px-2 py-1 rounded-md flex flex-wrap items-center justify-between gap-1 ${
                                  ms.isPractice
                                    ? 'bg-amber-50 text-amber-950 border border-amber-200/70'
                                    : 'bg-slate-50 text-slate-700 border border-slate-100'
                                }`}
                              >
                                <span className="inline-flex items-center gap-1 font-medium">
                                  <Clock className="w-3 h-3 opacity-60" />
                                  {ms.shortDay}, tiết {ms.startPeriod}→
                                  {ms.endPeriod}
                                  {ms.isPractice && (
                                    <span className="px-1 py-0 text-[9px] font-bold rounded bg-amber-200 text-amber-900">
                                      TH
                                    </span>
                                  )}
                                </span>
                                <span className="inline-flex items-center gap-1 text-slate-500">
                                  <User className="w-3 h-3 opacity-60" />
                                  {ms.lecturer}
                                </span>
                                <span className="w-full text-[10px] font-mono text-slate-500 truncate">
                                  {ms.dates.join(' | ')}
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Conflict warning */}
                          {hasConflict && !isSelected && (
                            <div className="mt-2 p-2 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-800 space-y-0.5">
                              <div className="font-semibold flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                                <span>Xung đột lịch học:</span>
                              </div>
                              {conflicts.slice(0, 2).map((c, idx) => (
                                <div key={idx} className="pl-4 text-[10px]">
                                  • Trùng <strong>{c.withCourseCode}</strong>{' '}
                                  (N{c.withGroup}) - {c.dayLabel} tiết{' '}
                                  {c.overlapStartPeriod}→{c.overlapEndPeriod} (
                                  {c.overlapDates
                                    .slice(0, 2)
                                    .map(formatISOToDisplayDate)
                                    .join(', ')}
                                  {c.overlapDates.length > 2
                                    ? ` +${c.overlapDates.length - 2} ngày`
                                    : ''}
                                  )
                                </div>
                              ))}
                              {conflicts.length > 2 && (
                                <div className="pl-4 text-[10px] opacity-80">
                                  ...và {conflicts.length - 2} buổi trùng khác
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

