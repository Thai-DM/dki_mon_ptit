import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileJson,
  FileUp,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { parsePortalRows, type RawPortalEntry } from '../utils/parser';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (rows: RawPortalEntry[]) => void;
  onResetDefault: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onImport,
  onResetDefault,
}) => {
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [previewInfo, setPreviewInfo] = useState<{
    courses: number;
    sections: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleValidate = (text: string) => {
    setRawText(text);
    setError(null);
    setPreviewInfo(null);
    if (!text.trim()) return;

    try {
      const parsed = JSON.parse(text);
      const sections = parsePortalRows(parsed);
      if (sections.length === 0) {
        setError('Không tìm thấy hàng dữ liệu môn học hợp lệ nào trong JSON.');
        return;
      }
      const uniqueCourses = new Set(sections.map((s) => s.courseCode)).size;
      setPreviewInfo({ courses: uniqueCourses, sections: sections.length });
    } catch (e) {
      setError(
        e instanceof Error
          ? `Lỗi định dạng JSON: ${e.message}`
          : 'Không thể đọc dữ liệu JSON.'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleValidate(content);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleSubmit = () => {
    try {
      const parsed = JSON.parse(rawText);
      const sections = parsePortalRows(parsed);
      if (sections.length === 0) {
        setError('Không tìm thấy môn học hợp lệ nào.');
        return;
      }
      onImport(parsed as RawPortalEntry[]);
      setRawText('');
      setPreviewInfo(null);
      onClose();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Không thể nhập dữ liệu JSON.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileJson className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Nhập dữ liệu môn học (JSON)
              </h2>
              <p className="text-xs text-slate-500">
                Chọn file .json (như tkb_ptit.json) hoặc dán dữ liệu JSON từ cổng đăng ký tín chỉ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600">
              Hỗ trợ cả định dạng Object (maMH, tenMH, tkb...) và Array từ bảng HTML
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 shrink-0"
            >
              <FileUp className="w-3.5 h-3.5" />
              Chọn file .json
            </button>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => handleValidate(e.target.value)}
            rows={10}
            placeholder='[ { "maMH": "INT1416", "tenMH": "...", "tkb": "..." }, ... ]'
            className="w-full font-mono text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 bg-slate-50"
          />

          {error && (
            <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {previewInfo && (
            <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>
                Hợp lệ! Tìm thấy <strong>{previewInfo.courses} môn học</strong> với{' '}
                <strong>{previewInfo.sections} nhóm lớp</strong>.
              </span>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onResetDefault();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Khôi phục tkb_ptit.json mặc định
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200/70"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!previewInfo}
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              <Upload className="w-3.5 h-3.5" />
              Nạp dữ liệu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
