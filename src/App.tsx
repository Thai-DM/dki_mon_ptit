import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  FileJson,
  GraduationCap,
  Wand2,
  X,
} from 'lucide-react';
import { DEFAULT_PORTAL_DATA, type RawPortalRow } from './data/defaultCourses';
import type { ConflictDetail, CourseSection } from './types/course';
import {
  findSessionConflicts,
  formatISOToDisplayDate,
  getAllWeeksFromSections,
  groupSectionsByCourse,
  parsePortalRows,
} from './utils/parser';
import { CourseCatalog } from './components/CourseCatalog';
import { TimetableGrid } from './components/TimetableGrid';
import { RegisteredPanel } from './components/RegisteredPanel';
import { AutoSchedulerModal } from './components/AutoSchedulerModal';
import { ImportModal } from './components/ImportModal';

const STORAGE_KEYS = {
  PORTAL_DATA: 'course_planner_portal_data_v2',
  REGISTERED_IDS: 'course_planner_registered_ids_v2',
};

interface ConflictToastState {
  candidate: CourseSection;
  conflicts: ConflictDetail[];
}

export function App() {
  const [rawRows, setRawRows] = useState<RawPortalRow[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PORTAL_DATA);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_PORTAL_DATA;
  });

  const allSections = useMemo(() => parsePortalRows(rawRows), [rawRows]);
  const courseGroups = useMemo(
    () => groupSectionsByCourse(allSections),
    [allSections]
  );
  const allCourseCodes = useMemo(
    () => courseGroups.map((g) => g.courseCode),
    [courseGroups]
  );
  const weeks = useMemo(
    () => getAllWeeksFromSections(allSections),
    [allSections]
  );

  const [registeredIds, setRegisteredIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.REGISTERED_IDS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [hoveredSection, setHoveredSection] = useState<CourseSection | null>(
    null
  );
  const [conflictToast, setConflictToast] = useState<ConflictToastState | null>(
    null
  );
  const [isAutoModalOpen, setIsAutoModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PORTAL_DATA, JSON.stringify(rawRows));
    } catch {
      // ignore quota errors
    }
  }, [rawRows]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.REGISTERED_IDS,
        JSON.stringify(registeredIds)
      );
    } catch {
      // ignore quota errors
    }
  }, [registeredIds]);

  const sectionById = useMemo(() => {
    const map = new Map<string, CourseSection>();
    for (const s of allSections) map.set(s.id, s);
    return map;
  }, [allSections]);

  const registeredSections = useMemo(
    () =>
      registeredIds
        .map((id) => sectionById.get(id))
        .filter((s): s is CourseSection => Boolean(s)),
    [registeredIds, sectionById]
  );

  const hoveredConflicts = useMemo(() => {
    if (!hoveredSection) return [];
    return findSessionConflicts(hoveredSection, registeredSections);
  }, [hoveredSection, registeredSections]);

  const totalCredits = useMemo(
    () => registeredSections.reduce((sum, s) => sum + s.credits, 0),
    [registeredSections]
  );

  const handleToggleSection = (section: CourseSection) => {
    setConflictToast(null);

    // If already selected -> remove it
    if (registeredIds.includes(section.id)) {
      setRegisteredIds((prev) => prev.filter((id) => id !== section.id));
      return;
    }

    // Check conflicts against other courses
    const conflicts = findSessionConflicts(section, registeredSections);
    if (conflicts.length > 0) {
      setConflictToast({ candidate: section, conflicts });
      return;
    }

    // Replace any other group of the same courseCode, then add
    setRegisteredIds((prev) => {
      const filtered = prev.filter((id) => {
        const existing = sectionById.get(id);
        return existing && existing.courseCode !== section.courseCode;
      });
      return [...filtered, section.id];
    });
  };

  const handleForceReplaceConflicts = () => {
    if (!conflictToast) return;
    const { candidate, conflicts } = conflictToast;
    const conflictingIds = new Set(conflicts.map((c) => c.withSectionId));

    setRegisteredIds((prev) => {
      const filtered = prev.filter((id) => {
        if (conflictingIds.has(id)) return false;
        const existing = sectionById.get(id);
        return existing && existing.courseCode !== candidate.courseCode;
      });
      return [...filtered, candidate.id];
    });
    setConflictToast(null);
  };

  const handleRemoveSection = (sectionId: string) => {
    setRegisteredIds((prev) => prev.filter((id) => id !== sectionId));
    setConflictToast(null);
  };

  const handleClearAll = () => {
    setRegisteredIds([]);
    setConflictToast(null);
  };

  const handleApplyAutoSchedule = (sections: CourseSection[]) => {
    setRegisteredIds(sections.map((s) => s.id));
    setConflictToast(null);
  };

  const handleImportRows = (rows: RawPortalRow[]) => {
    setRawRows(rows);
    setRegisteredIds([]);
    setConflictToast(null);
  };

  const handleResetDefault = () => {
    setRawRows(DEFAULT_PORTAL_DATA);
    setRegisteredIds([]);
    setConflictToast(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/70 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs no-print">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                Xếp Lịch Đăng Ký Tín Chỉ
              </h1>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" />
                <span>
                  {courseGroups.length} môn học • {allSections.length} nhóm lớp
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
              <span>Đã chọn:</span>
              <span className="text-indigo-700 font-bold">
                {registeredSections.length} môn
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-emerald-700 font-bold">
                {totalCredits} tín chỉ
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
            >
              <FileJson className="w-4 h-4 text-slate-500" />
              <span>Nhập JSON</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAutoModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 shadow-xs transition-all"
            >
              <Wand2 className="w-4 h-4" />
              <span>Tự động xếp lịch</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5">
        {/* Conflict Notification Banner */}
        {conflictToast && (
          <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-red-900">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  Không thể chọn {conflictToast.candidate.courseCode} (Nhóm{' '}
                  {conflictToast.candidate.group}
                  {conflictToast.candidate.practiceGroup !== '-'
                    ? ` - Tổ ${conflictToast.candidate.practiceGroup}`
                    : ''}
                  ) vì bị trùng lịch!
                </div>
                <div className="mt-1 space-y-0.5 text-red-800">
                  {conflictToast.conflicts.slice(0, 3).map((c, idx) => (
                    <div key={idx}>
                      • Trùng với <strong>{c.withCourseCode}</strong> (Nhóm{' '}
                      {c.withGroup}) vào {c.dayLabel}, tiết{' '}
                      {c.overlapStartPeriod}→{c.overlapEndPeriod} (ngày{' '}
                      {c.overlapDates
                        .slice(0, 3)
                        .map(formatISOToDisplayDate)
                        .join(', ')}
                      {c.overlapDates.length > 3
                        ? ` và ${c.overlapDates.length - 3} ngày khác`
                        : ''}
                      )
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={handleForceReplaceConflicts}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                Vẫn chọn & gỡ môn trùng
              </button>
              <button
                type="button"
                onClick={() => setConflictToast(null)}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Course Explorer */}
          <aside className="xl:col-span-4 no-print">
            <CourseCatalog
              courseGroups={courseGroups}
              allCourseCodes={allCourseCodes}
              registeredSections={registeredSections}
              onToggleSection={handleToggleSection}
              onHoverSection={setHoveredSection}
            />
          </aside>

          {/* Right: Timetable & Registered List */}
          <section className="xl:col-span-8 space-y-5 min-w-0">
            <TimetableGrid
              registeredSections={registeredSections}
              hoveredSection={hoveredSection}
              hoveredConflicts={hoveredConflicts}
              allCourseCodes={allCourseCodes}
              weeks={weeks}
              onRemoveSection={handleRemoveSection}
            />

            <RegisteredPanel
              registeredSections={registeredSections}
              allCourseCodes={allCourseCodes}
              onRemoveSection={handleRemoveSection}
              onClearAll={handleClearAll}
            />
          </section>
        </div>
      </main>

      {/* Modals */}
      <AutoSchedulerModal
        isOpen={isAutoModalOpen}
        onClose={() => setIsAutoModalOpen(false)}
        courseGroups={courseGroups}
        allSections={allSections}
        onApplySchedule={handleApplyAutoSchedule}
      />

      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportRows}
        onResetDefault={handleResetDefault}
      />
    </div>
  );
}

export default App;
