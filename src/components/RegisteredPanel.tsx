import React, { useState } from 'react';
import {
  BookOpen,
  CalendarPlus,
  Check,
  Copy,
  MapPin,
  Trash2,
  X,
} from 'lucide-react';
import type { CourseSection } from '../types/course';
import { buildICSContent } from '../utils/parser';
import { getCourseColor } from '../utils/colors';

interface RegisteredPanelProps {
  registeredSections: CourseSection[];
  allCourseCodes: string[];
  onRemoveSection: (sectionId: string) => void;
  onClearAll: () => void;
}

export const RegisteredPanel: React.FC<RegisteredPanelProps> = ({
  registeredSections,
  allCourseCodes,
  onRemoveSection,
  onClearAll,
}) => {
  const [copied, setCopied] = useState(false);

  const totalCredits = registeredSections.reduce((sum, s) => sum + s.credits, 0);

  const handleCopySummary = async () => {
    if (registeredSections.length === 0) return;
    const text = registeredSections
      .map(
        (s) =>
          `${s.courseCode} - ${s.courseName} | Nhóm ${s.group}${
            s.practiceGroup !== '-' ? ` | Tổ TH ${s.practiceGroup}` : ''
          } | Lớp ${s.className} | ${s.room} (${s.campus})`
      )
      .join('\n');
    try {
      await navigator.clipboard.writeText(
        `Danh sách môn dự kiến đăng ký (${totalCredits} TC):\n${text}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignore
    }
  };

  const handleExportICS = () => {
    if (registeredSections.length === 0) return;
    const ics = buildICSContent(registeredSections);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'thoi-khoa-bieu.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">
            Môn học đã chọn
          </h3>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
            {registeredSections.length} môn • {totalCredits} tín chỉ
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={registeredSections.length === 0}
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Đã sao chép</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy mã đăng ký</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={registeredSections.length === 0}
            onClick={handleExportICS}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 transition-colors"
            title="Xuất file lịch .ics để thêm vào Google Calendar / Outlook"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Xuất Google Calendar (.ics)</span>
          </button>

          {registeredSections.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa hết</span>
            </button>
          )}
        </div>
      </div>

      {registeredSections.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-500">
          Chưa có môn học nào được đăng ký. Chọn môn học từ danh sách bên trái để thêm vào lịch.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {registeredSections.map((sec) => {
            const color = getCourseColor(sec.courseCode, allCourseCodes);
            return (
              <div
                key={sec.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${color.dot}`} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {sec.courseCode}
                      </span>
                      <span className="text-xs font-semibold text-slate-800 truncate">
                        {sec.courseName}
                      </span>
                      <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                        Nhóm {sec.group}
                      </span>
                      {sec.practiceGroup !== '-' && (
                        <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                          Tổ TH {sec.practiceGroup}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500">
                        ({sec.credits} TC)
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                      <span>Lớp: {sec.className}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {sec.room} ({sec.campus})
                      </span>
                      <span>•</span>
                      <span>GV: {sec.lecturers.join(', ')}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveSection(sec.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  title="Bỏ chọn môn này"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
