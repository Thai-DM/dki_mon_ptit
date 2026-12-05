import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type {
  AutoSchedulePreferences,
  CourseGroup,
  CourseSection,
} from '../types/course';
import {
  SHORT_DAY_LABELS,
  generateAutoSchedules,
} from '../utils/parser';

interface AutoSchedulerModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseGroups: CourseGroup[];
  allSections: CourseSection[];
  onApplySchedule: (sections: CourseSection[]) => void;
}

export const AutoSchedulerModal: React.FC<AutoSchedulerModalProps> = ({
  isOpen,
  onClose,
  courseGroups,
  allSections,
  onApplySchedule,
}) => {
  const [selectedCourses, setSelectedCourses] = useState<string[]>(() =>
    courseGroups
      .filter((g) => g.sections.length > 1 || g.courseCode !== 'INT1342M')
      .slice(0, 5)
      .map((g) => g.courseCode)
  );
  const [preferredCampus, setPreferredCampus] = useState<string>('');
  const [avoidDays, setAvoidDays] = useState<number[]>([]);
  const [avoidMorning, setAvoidMorning] = useState(false);
  const [avoidAfternoon, setAvoidAfternoon] = useState(false);
  const [avoidEvening, setAvoidEvening] = useState(false);
  const [minimizeDaysAtSchool, setMinimizeDaysAtSchool] = useState(true);
  const [preferCompactGaps, setPreferCompactGaps] = useState(true);

  const availableCampuses = useMemo(() => {
    const set = new Set<string>();
    for (const s of allSections) {
      for (const c of s.campuses) set.add(c);
    }
    return Array.from(set).sort();
  }, [allSections]);

  const prefs: AutoSchedulePreferences = useMemo(
    () => ({
      selectedCourseCodes: selectedCourses,
      preferredCampus,
      avoidDays,
      avoidMorning,
      avoidAfternoon,
      avoidEvening,
      minimizeDaysAtSchool,
      preferCompactGaps,
      excludedLecturers: [],
    }),
    [
      selectedCourses,
      preferredCampus,
      avoidDays,
      avoidMorning,
      avoidAfternoon,
      avoidEvening,
      minimizeDaysAtSchool,
      preferCompactGaps,
    ]
  );

  const results = useMemo(() => {
    if (!isOpen) return [];
    return generateAutoSchedules(allSections, prefs, 20);
  }, [isOpen, allSections, prefs]);

  if (!isOpen) return null;

  const toggleCourse = (code: string) => {
    setSelectedCourses((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const toggleAvoidDay = (day: number) => {
    setAvoidDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const totalSelectedCredits = courseGroups
    .filter((g) => selectedCourses.includes(g.courseCode))
    .reduce((sum, g) => sum + g.credits, 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-indigo-50 via-white to-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Tự động xếp lịch thông minh
              </h2>
              <p className="text-xs text-slate-500">
                Tìm tất cả tổ hợp không trùng lịch theo từng ngày học thực tế và xếp hạng tối ưu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left: Constraints & Course selection */}
          <div className="lg:col-span-5 p-4 space-y-4 bg-slate-50/40">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  1. Chọn các môn muốn học ({selectedCourses.length} môn •{' '}
                  {totalSelectedCredits} TC)
                </label>
                <div className="flex gap-2 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCourses(courseGroups.map((g) => g.courseCode))
                    }
                    className="text-indigo-600 hover:underline"
                  >
                    Tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCourses([])}
                    className="text-slate-500 hover:underline"
                  >
                    Bỏ chọn
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {courseGroups.map((g) => {
                  const checked = selectedCourses.includes(g.courseCode);
                  return (
                    <label
                      key={g.courseCode}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-indigo-50/80 border-indigo-300 text-indigo-950'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCourse(g.courseCode)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div className="min-w-0">
                          <span className="font-mono font-bold mr-1.5">
                            {g.courseCode}
                          </span>
                          <span className="font-medium truncate">
                            {g.courseName}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {g.sections.length} nhóm
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Preferences */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                2. Ràng buộc & ưu tiên
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">
                  Ngày muốn nghỉ (tránh hoàn toàn):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[2, 3, 4, 5, 6, 7, 8].map((day) => {
                    const active = avoidDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleAvoidDay(day)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {SHORT_DAY_LABELS[day]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">
                  Ưu tiên cơ sở:
                </div>
                <select
                  value={preferredCampus}
                  onChange={(e) => setPreferredCampus(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-800"
                >
                  <option value="">Không ưu tiên cơ sở nào</option>
                  {availableCampuses.map((c) => (
                    <option key={c} value={c}>
                      Ưu tiên {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <label className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={avoidMorning}
                    onChange={(e) => setAvoidMorning(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Tránh buổi sáng (1–6)</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={avoidAfternoon}
                    onChange={(e) => setAvoidAfternoon(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Tránh buổi chiều (7–12)</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={avoidEvening}
                    onChange={(e) => setAvoidEvening(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Tránh buổi tối (13–14)</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={minimizeDaysAtSchool}
                    onChange={(e) => setMinimizeDaysAtSchool(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Ít ngày đến trường nhất</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={preferCompactGaps}
                    onChange={(e) => setPreferCompactGaps(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Ưu tiên các tiết học liền nhau (ít tiết trống giữa buổi)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right: Generated Schedule Results */}
          <div className="lg:col-span-7 p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>
                  Phương án gợi ý ({results.length} phương án tốt nhất)
                </span>
              </div>
            </div>

            {selectedCourses.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-xs text-slate-500">
                Hãy chọn ít nhất 1 môn học bên trái để hệ thống tìm tổ hợp lịch.
              </div>
            ) : results.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-rose-50/50 rounded-xl border border-rose-200 text-rose-800 space-y-2">
                <AlertCircle className="w-8 h-8 text-rose-500" />
                <div className="text-sm font-bold">
                  Không tìm thấy tổ hợp nào thỏa mãn tất cả ràng buộc!
                </div>
                <p className="text-xs max-w-md text-rose-700">
                  Hãy thử bỏ bớt ngày nghỉ, bỏ chọn tránh ca sáng/chiều/tối, hoặc giảm bớt số môn học.
                </p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-[520px] pr-1">
                {results.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-3.5 hover:border-indigo-300 hover:shadow-xs transition-all bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-indigo-600 text-white">
                          Phương án #{idx + 1}
                        </span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {item.daysAtSchool} ngày/tuần
                        </span>
                        <span className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                          {item.totalGaps} tiết trống
                        </span>
                        {item.campusSwitches > 0 && (
                          <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                            {item.campusSwitches} lần chuyển cơ sở trong ngày
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onApplySchedule(item.sections);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-indigo-600 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Áp dụng lịch này
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {item.sections.map((sec) => (
                        <div
                          key={sec.id}
                          className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-mono font-bold text-slate-900 mr-1">
                              {sec.courseCode}
                            </span>
                            <span className="font-semibold text-indigo-700 mr-1">
                              N{sec.group}
                              {sec.practiceGroup !== '-'
                                ? `/TH${sec.practiceGroup}`
                                : ''}
                            </span>
                            <span className="text-slate-500">
                              ({sec.days.map((d) => SHORT_DAY_LABELS[d]).join(', ')})
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 shrink-0">
                            {sec.campus}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

