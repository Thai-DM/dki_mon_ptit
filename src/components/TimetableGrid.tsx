import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Layers,
  MapPin,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type {
  ConflictDetail,
  CourseSection,
  ScheduleSession,
  WeekInfo,
} from '../types/course';
import {
  DAY_LABELS,
  PERIOD_TIMES,
  SHORT_DAY_LABELS,
  formatISOToDisplayDate,
} from '../utils/parser';
import { getCourseColor } from '../utils/colors';

interface TimetableGridProps {
  registeredSections: CourseSection[];
  hoveredSection: CourseSection | null;
  hoveredConflicts: ConflictDetail[];
  allCourseCodes: string[];
  weeks: WeekInfo[];
  onRemoveSection: (sectionId: string) => void;
}

interface VisualBlock {
  key: string;
  section: CourseSection;
  dayOfWeek: number;
  startPeriod: number;
  endPeriod: number;
  lecturer: string;
  isPractice: boolean;
  dateLabels: string[];
  isPreview: boolean;
  isConflicting: boolean;
  colIndex: number;
  totalCols: number;
}

const DAYS = [2, 3, 4, 5, 6, 7, 8];
const ROW_HEIGHT = 44; // px per period

function mergeSessionsForDisplay(
  sections: CourseSection[],
  selectedWeek: WeekInfo | null,
  isPreview: boolean,
  conflictingSectionIds: Set<string>,
  isHoveredConflict: boolean
): Omit<VisualBlock, 'colIndex' | 'totalCols'>[] {
  const blocks: Omit<VisualBlock, 'colIndex' | 'totalCols'>[] = [];

  for (const sec of sections) {
    // Group sessions in the same section that share day, startPeriod, endPeriod, lecturer, isPractice
    const grouped = new Map<
      string,
      { session: ScheduleSession; dates: string[] }
    >();

    for (const s of sec.sessions) {
      if (selectedWeek) {
        const matchingOccs = s.occurrences.filter(
          (d) => d >= selectedWeek.startDate && d <= selectedWeek.endDate
        );
        if (matchingOccs.length === 0) continue;

        const key = `${sec.id}|${s.dayOfWeek}|${s.startPeriod}|${s.endPeriod}|${s.lecturer}|${s.isPractice}`;
        const existing = grouped.get(key);
        const occLabels = matchingOccs.map((d) => formatISOToDisplayDate(d));
        if (existing) {
          existing.dates.push(...occLabels);
        } else {
          grouped.set(key, { session: s, dates: occLabels });
        }
      } else {
        const key = `${sec.id}|${s.dayOfWeek}|${s.startPeriod}|${s.endPeriod}|${s.lecturer}|${s.isPractice}`;
        const existing = grouped.get(key);
        if (existing) {
          if (!existing.dates.includes(s.displayDate)) {
            existing.dates.push(s.displayDate);
          }
        } else {
          grouped.set(key, { session: s, dates: [s.displayDate] });
        }
      }
    }

    for (const [key, item] of grouped) {
      blocks.push({
        key: `${isPreview ? 'preview' : 'reg'}-${key}`,
        section: sec,
        dayOfWeek: item.session.dayOfWeek,
        startPeriod: item.session.startPeriod,
        endPeriod: item.session.endPeriod,
        lecturer: item.session.lecturer,
        isPractice: item.session.isPractice,
        dateLabels: item.dates,
        isPreview,
        isConflicting: isPreview
          ? isHoveredConflict
          : conflictingSectionIds.has(sec.id),
      });
    }
  }

  return blocks;
}

function layoutDayBlocks(
  rawBlocks: Omit<VisualBlock, 'colIndex' | 'totalCols'>[]
): VisualBlock[] {
  if (rawBlocks.length === 0) return [];
  const sorted = [...rawBlocks].sort(
    (a, b) => a.startPeriod - b.startPeriod || a.endPeriod - b.endPeriod
  );

  // Cluster overlapping blocks
  const clusters: (typeof sorted)[] = [];
  let currentCluster: typeof sorted = [];
  let clusterEnd = -1;

  for (const b of sorted) {
    if (currentCluster.length === 0 || b.startPeriod <= clusterEnd) {
      currentCluster.push(b);
      clusterEnd = Math.max(clusterEnd, b.endPeriod);
    } else {
      clusters.push(currentCluster);
      currentCluster = [b];
      clusterEnd = b.endPeriod;
    }
  }
  if (currentCluster.length > 0) clusters.push(currentCluster);

  const result: VisualBlock[] = [];
  for (const cluster of clusters) {
    const colEnds: number[] = [];
    const assignedCols: number[] = [];

    for (const b of cluster) {
      let placed = -1;
      for (let c = 0; c < colEnds.length; c++) {
        if (colEnds[c] < b.startPeriod) {
          placed = c;
          colEnds[c] = b.endPeriod;
          break;
        }
      }
      if (placed === -1) {
        placed = colEnds.length;
        colEnds.push(b.endPeriod);
      }
      assignedCols.push(placed);
    }

    const totalCols = colEnds.length;
    cluster.forEach((b, idx) => {
      result.push({
        ...b,
        colIndex: assignedCols[idx],
        totalCols,
      });
    });
  }

  return result;
}

export const TimetableGrid: React.FC<TimetableGridProps> = ({
  registeredSections,
  hoveredSection,
  hoveredConflicts,
  allCourseCodes,
  weeks,
  onRemoveSection,
}) => {
  const [viewMode, setViewMode] = useState<'overview' | 'week'>('overview');
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number>(() => {
    const firstWithClass = weeks.findIndex((w) => w.hasClasses);
    return firstWithClass >= 0 ? firstWithClass : 0;
  });
  const [showEvening, setShowEvening] = useState<boolean>(false);
  const [activeBlock, setActiveBlock] = useState<CourseSection | null>(null);

  const activeWeek =
    viewMode === 'week' && weeks.length > 0
      ? weeks[Math.min(selectedWeekIndex, weeks.length - 1)]
      : null;

  const conflictingRegisteredIds = useMemo(
    () => new Set(hoveredConflicts.map((c) => c.withSectionId)),
    [hoveredConflicts]
  );

  // If hovered section is already registered, don't duplicate it as preview
  const effectivePreview = useMemo(() => {
    if (!hoveredSection) return null;
    if (registeredSections.some((r) => r.id === hoveredSection.id)) return null;
    return hoveredSection;
  }, [hoveredSection, registeredSections]);

  const maxPeriodNeeded = useMemo(() => {
    let maxP = 12;
    const checkSections = effectivePreview
      ? [...registeredSections, effectivePreview]
      : registeredSections;
    for (const sec of checkSections) {
      for (const s of sec.sessions) {
        if (s.endPeriod > maxP) maxP = s.endPeriod;
      }
    }
    return showEvening ? Math.max(14, maxP) : maxP;
  }, [registeredSections, effectivePreview, showEvening]);

  const periods = useMemo(
    () => Array.from({ length: maxPeriodNeeded }, (_, i) => i + 1),
    [maxPeriodNeeded]
  );

  const blocksByDay = useMemo(() => {
    const regBlocks = mergeSessionsForDisplay(
      registeredSections,
      activeWeek,
      false,
      conflictingRegisteredIds,
      false
    );
    const previewBlocks = effectivePreview
      ? mergeSessionsForDisplay(
          [effectivePreview],
          activeWeek,
          true,
          conflictingRegisteredIds,
          hoveredConflicts.length > 0
        )
      : [];

    const allBlocks = [...regBlocks, ...previewBlocks];
    const map = new Map<number, VisualBlock[]>();
    for (const d of DAYS) {
      const dayRaw = allBlocks.filter((b) => b.dayOfWeek === d);
      map.set(d, layoutDayBlocks(dayRaw));
    }
    return map;
  }, [
    registeredSections,
    effectivePreview,
    activeWeek,
    conflictingRegisteredIds,
    hoveredConflicts.length,
  ]);

  const getWeekDateForDay = (dayOfWeek: number): string => {
    if (!activeWeek) return '';
    const start = new Date(`${activeWeek.startDate}T00:00:00Z`);
    start.setUTCDate(start.getUTCDate() + (dayOfWeek - 2));
    return formatISOToDisplayDate(start.toISOString().slice(0, 10)).slice(0, 5);
  };

  return (
    <div className="flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                viewMode === 'overview'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Tổng quan học kỳ
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                viewMode === 'week'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Xem theo tuần
            </button>
          </div>

          {viewMode === 'week' && weeks.length > 0 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={selectedWeekIndex <= 0}
                onClick={() => setSelectedWeekIndex((i) => Math.max(0, i - 1))}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                title="Tuần trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <select
                value={selectedWeekIndex}
                onChange={(e) => setSelectedWeekIndex(Number(e.target.value))}
                className="text-xs font-medium bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                {weeks.map((w, idx) => (
                  <option key={w.weekNumber} value={idx}>
                    {w.label}
                    {!w.hasClasses ? ' (Nghỉ)' : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={selectedWeekIndex >= weeks.length - 1}
                onClick={() =>
                  setSelectedWeekIndex((i) => Math.min(weeks.length - 1, i + 1))
                }
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                title="Tuần sau"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showEvening || maxPeriodNeeded > 12}
              onChange={(e) => setShowEvening(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Hiện tiết tối (13–14)</span>
          </label>
          <span className="hidden sm:inline-flex items-center gap-1 text-slate-500">
            <Info className="w-3.5 h-3.5" />
            Rê chuột vào nhóm bên trái để xem trước
          </span>
        </div>
      </div>

      {/* Grid container */}
      <div className="overflow-x-auto">
        <div className="min-w-[760px]">
          {/* Day Headers */}
          <div className="grid grid-cols-[88px_repeat(7,minmax(0,1fr))] border-b border-slate-200 bg-slate-50/90 sticky top-0 z-10">
            <div className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-center border-r border-slate-200 flex items-center justify-center">
              Tiết / Giờ
            </div>
            {DAYS.map((day) => {
              const dateStr = getWeekDateForDay(day);
              return (
                <div
                  key={day}
                  className={`px-2 py-2 text-center border-r last:border-r-0 border-slate-200 ${
                    day >= 7 ? 'bg-slate-100/60' : ''
                  }`}
                >
                  <div className="text-xs font-bold text-slate-800">
                    <span className="hidden md:inline">{DAY_LABELS[day]}</span>
                    <span className="md:hidden">{SHORT_DAY_LABELS[day]}</span>
                  </div>
                  {dateStr && (
                    <div className="text-[11px] font-medium text-indigo-600 mt-0.5">
                      {dateStr}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Timetable Body */}
          <div className="relative grid grid-cols-[88px_repeat(7,minmax(0,1fr))]">
            {/* Left Period Labels Column */}
            <div className="border-r border-slate-200 bg-slate-50/50">
              {periods.map((p) => {
                const time = PERIOD_TIMES[p];
                const isShiftBreak = p === 6 || p === 12;
                return (
                  <div
                    key={p}
                    style={{ height: `${ROW_HEIGHT}px` }}
                    className={`flex flex-col items-center justify-center px-1 border-b ${
                      isShiftBreak
                        ? 'border-b-2 border-b-slate-300'
                        : 'border-slate-100'
                    }`}
                  >
                    <span className="text-xs font-bold text-slate-700 leading-none">
                      Tiết {p}
                    </span>
                    {time && (
                      <span className="text-[10px] text-slate-500 mt-1 leading-none font-mono">
                        {time.start}-{time.end}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 7 Day Columns */}
            {DAYS.map((day) => {
              const dayBlocks = blocksByDay.get(day) || [];
              return (
                <div
                  key={day}
                  className={`relative border-r last:border-r-0 border-slate-200 ${
                    day >= 7 ? 'bg-slate-50/40' : 'bg-white'
                  }`}
                  style={{ height: `${periods.length * ROW_HEIGHT}px` }}
                >
                  {/* Background Grid Lines */}
                  {periods.map((p) => {
                    const isShiftBreak = p === 6 || p === 12;
                    return (
                      <div
                        key={p}
                        style={{ height: `${ROW_HEIGHT}px` }}
                        className={`border-b ${
                          isShiftBreak
                            ? 'border-b-2 border-b-slate-200'
                            : 'border-slate-100'
                        }`}
                      />
                    );
                  })}

                  {/* Course Blocks */}
                  {dayBlocks.map((block) => {
                    const top = (block.startPeriod - 1) * ROW_HEIGHT + 2;
                    const height =
                      (block.endPeriod - block.startPeriod + 1) * ROW_HEIGHT - 4;
                    const widthPct = 100 / block.totalCols;
                    const leftPct = block.colIndex * widthPct;
                    const color = getCourseColor(
                      block.section.courseCode,
                      allCourseCodes
                    );
                    const isCompact = block.endPeriod - block.startPeriod === 0;

                    let cardClasses = `${color.bg} ${color.border} ${color.text} border border-l-4 ${color.accent} shadow-xs hover:shadow-md`;
                    if (block.isPreview) {
                      cardClasses = block.isConflicting
                        ? 'bg-red-100/90 border-2 border-dashed border-red-500 text-red-950 z-20'
                        : 'bg-indigo-100/80 border-2 border-dashed border-indigo-500 text-indigo-950 z-20';
                    } else if (block.isConflicting) {
                      cardClasses =
                        'bg-red-50 border-2 border-red-500 text-red-950 ring-2 ring-red-400/40 z-10';
                    }

                    return (
                      <div
                        key={block.key}
                        onClick={() => {
                          if (!block.isPreview) setActiveBlock(block.section);
                        }}
                        style={{
                          top: `${top}px`,
                          height: `${height}px`,
                          left: `calc(${leftPct}% + 2px)`,
                          width: `calc(${widthPct}% - 4px)`,
                        }}
                        className={`absolute rounded-lg px-1.5 py-1 overflow-hidden transition-all cursor-pointer flex flex-col justify-between select-none ${cardClasses}`}
                        title={`${block.section.courseCode} - ${block.section.courseName}\nNhóm ${block.section.group}${
                          block.section.practiceGroup !== '-'
                            ? ` (Tổ ${block.section.practiceGroup})`
                            : ''
                        }\nTiết ${block.startPeriod}→${block.endPeriod} | GV ${block.lecturer}\nPhòng: ${block.section.room} (${block.section.campus})\n${block.dateLabels.join(', ')}`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11px] font-bold truncate">
                              {block.section.courseCode}
                              {block.isPractice ? ' (TH)' : ''}
                            </span>
                            {!block.isPreview && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRemoveSection(block.section.id);
                                }}
                                className="opacity-60 hover:opacity-100 p-0.5 rounded hover:bg-black/10 shrink-0"
                                title="Hủy môn này"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>

                          {!isCompact && (
                            <div className="text-[11px] font-semibold leading-tight line-clamp-2 mt-0.5">
                              {block.section.courseName}
                            </div>
                          )}
                        </div>

                        <div className="text-[10px] leading-tight opacity-85 truncate space-y-0.5">
                          <div className="truncate font-medium">
                            N{block.section.group}
                            {block.section.practiceGroup !== '-'
                              ? `·TH${block.section.practiceGroup}`
                              : ''}{' '}
                            • {block.section.room}
                          </div>
                          {height >= 72 && (
                            <div className="truncate opacity-80">
                              GV {block.lecturer}
                            </div>
                          )}
                          {height >= 96 && (
                            <div className="truncate font-mono text-[9px] opacity-75">
                              {block.dateLabels.join(', ')}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty state banner */}
      {registeredSections.length === 0 && !effectivePreview && (
        <div className="px-4 py-3 bg-indigo-50/50 border-t border-indigo-100 text-xs text-indigo-800 flex items-center justify-center gap-2">
          <Info className="w-4 h-4 text-indigo-500 shrink-0" />
          <span>
            Chưa có môn học nào trong thời khóa biểu. Hãy chọn các nhóm lớp bên
            trái hoặc dùng tính năng <strong>Tự động xếp lịch</strong>.
          </span>
        </div>
      )}

      {/* Detail Modal when clicking a block */}
      {activeBlock && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveBlock(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                    {activeBlock.courseCode}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    Nhóm {activeBlock.group}
                    {activeBlock.practiceGroup !== '-'
                      ? ` • Tổ TH ${activeBlock.practiceGroup}`
                      : ''}
                  </span>
                  <span className="text-xs text-slate-500">
                    • {activeBlock.credits} TC
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {activeBlock.courseName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveBlock(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <User className="w-4 h-4 text-slate-400 shrink-0" />
                  <div>
                    <div className="text-slate-400">Lớp sinh viên</div>
                    <div className="font-semibold">{activeBlock.className}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <div>
                    <div className="text-slate-400">Phòng / Cơ sở</div>
                    <div className="font-semibold">
                      {activeBlock.room} ({activeBlock.campus})
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Chi tiết các buổi học
                </div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {activeBlock.sessions.map((s) => (
                    <div
                      key={s.id}
                      className={`text-xs px-3 py-2 rounded-lg border flex flex-wrap items-center justify-between gap-2 ${
                        s.isPractice
                          ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="font-medium">
                        {s.dayLabel}, tiết {s.startPeriod} → {s.endPeriod}
                        {s.isPractice && (
                          <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-200/80 text-amber-900">
                            TH
                          </span>
                        )}
                      </div>
                      <div className="text-slate-600">
                        GV {s.lecturer} •{' '}
                        <span className="font-mono">{s.displayDate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onRemoveSection(activeBlock.id);
                  setActiveBlock(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa khỏi thời khóa biểu
              </button>
              <button
                type="button"
                onClick={() => setActiveBlock(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

