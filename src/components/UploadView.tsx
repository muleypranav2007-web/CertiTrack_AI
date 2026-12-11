import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { certificatesApi } from '../lib/api';
import {
  CERTIFICATE_TYPES,
  DIFFICULTY_LEVELS,
  type AppSection,
  type CertificateType,
  type DifficultyLevel,
  type StagedExtractionItem,
} from '../types';

interface UploadViewProps {
  onSaved: () => void;
  onNavigate: (section: AppSection) => void;
}

const SUGGESTED_PLATFORMS = [
  'Coursera',
  'edX',
  'Udemy',
  'NPTEL',
  'Cisco Networking Academy',
  'Google',
  'Microsoft',
  'AWS',
  'IBM',
  'LinkedIn Learning',
  'Udacity',
  'Oracle',
  'HackerRank',
];

export function UploadView({ onSaved, onNavigate }: UploadViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [savingAll, setSavingAll] = useState(false);
  const [stagedItems, setStagedItems] = useState<StagedExtractionItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setError(null);
    setSuccessMsg(null);
    setExtracting(true);
    try {
      const res = await certificatesApi.extractFiles(files);
      setStagedItems((prev) => [...prev, ...res.items]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract certificate files.');
    } finally {
      setExtracting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void processFiles(e.dataTransfer.files);
    }
  };

  const updateStagedField = (
    tempId: string,
    field: keyof StagedExtractionItem['extracted'],
    value: string
  ) => {
    setStagedItems((prev) =>
      prev.map((item) => {
        if (item.temp_id !== tempId) return item;
        const nextExtracted = { ...item.extracted, [field]: value };
        if (field === 'difficulty_level') {
          const lvl = value as DifficultyLevel;
          nextExtracted.level_score =
            lvl === 'Advanced' ? 3 : lvl === 'Intermediate' ? 2 : lvl === 'Beginner' ? 1 : 0;
        }
        return { ...item, extracted: nextExtracted };
      })
    );
  };

  const recheckDuplicates = async (item: StagedExtractionItem) => {
    try {
      const res = await certificatesApi.checkDuplicates({
        certificate_name: item.extracted.certificate_name,
        platform_name: item.extracted.platform_name,
        earning_date: item.extracted.earning_date,
        skills: item.extracted.skills,
        raw_text: item.extracted.raw_text,
      });
      setStagedItems((prev) =>
        prev.map((it) => (it.temp_id === item.temp_id ? { ...it, duplicates: res.duplicates } : it))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Duplicate re-check failed.');
    }
  };

  const removeStagedItem = (tempId: string) => {
    setStagedItems((prev) => prev.filter((it) => it.temp_id !== tempId));
  };

  const saveItems = async (itemsToSave: StagedExtractionItem[]) => {
    if (itemsToSave.length === 0) return;
    setError(null);
    setSuccessMsg(null);
    setSavingAll(true);

    try {
      const payload = itemsToSave.map((item) => ({
        stored_file_name: item.stored_file_name,
        original_file_name: item.original_file_name,
        file_mime: item.file_mime,
        platform_name: item.extracted.platform_name,
        certificate_name: item.extracted.certificate_name,
        badge_name: item.extracted.badge_name,
        earning_date: item.extracted.earning_date,
        certificate_type: item.extracted.certificate_type,
        difficulty_level: item.extracted.difficulty_level,
        skills: item.extracted.skills,
        confidence_score: item.extracted.confidence_score,
        difficulty_reason: item.extracted.difficulty_reason,
        raw_text: item.extracted.raw_text,
      }));

      const res = await certificatesApi.confirmCertificates(payload);
      const savedIds = new Set(itemsToSave.map((i) => i.temp_id));
      setStagedItems((prev) => prev.filter((i) => !savedIds.has(i.temp_id)));
      setSuccessMsg(
        `Saved ${res.saved_count} certificate${res.saved_count === 1 ? '' : 's'} and updated overall & platform-wise rankings.`
      );
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save certificates.');
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Drag & Drop Zone */}
      <section className="p-6 sm:p-8 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
        <div className="max-w-2xl">
          <h2 className="text-lg font-bold text-[#F8FAFC]">Multi-Certificate Upload & Extraction</h2>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Upload one or multiple PDF, JPG, JPEG, or PNG certificates. CertiTrack AI extracts text
            via PDF parsing or OCR, identifies platforms and skills, classifies type and difficulty
            separately, and checks for duplicates before final confirmation.
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`mt-5 rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
            dragging
              ? 'border-[#22D3EE] bg-[#2563EB]/10'
              : 'border-[#1E3A5F] bg-[#0B1F3A]/60 hover:border-[#3B82F6]'
          }`}
        >
          <UploadCloud className="w-10 h-10 mx-auto text-[#22D3EE]" />
          <p className="mt-3 text-sm font-semibold text-[#F8FAFC]">
            Drag and drop multiple certificate files here
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Supported formats: PDF, JPG, JPEG, PNG (up to 10 MB per file, max 12 files per batch)
          </p>

          <input
            ref={fileInputRef}
            id="certificate-file-input"
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={(e) => {
              if (e.target.files) {
                void processFiles(e.target.files);
              }
            }}
            className="sr-only"
          />

          <div className="mt-5">
            <label
              htmlFor="certificate-file-input"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              {extracting ? 'Extracting & Analyzing...' : 'Select Certificate Files'}
            </label>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-xl bg-red-500/10 border border-red-500/40 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mt-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-sm text-emerald-200 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="text-xs font-semibold text-[#22D3EE] hover:underline"
              >
                Open Library
              </button>
              <button
                type="button"
                onClick={() => onNavigate('rankings')}
                className="text-xs font-semibold text-[#22D3EE] hover:underline"
              >
                View Rankings
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Review Queue */}
      {stagedItems.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#F8FAFC]">
                Review Extracted Details ({stagedItems.length})
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Verify or edit AI-extracted fields before saving to your private database.
              </p>
            </div>
            <button
              type="button"
              disabled={savingAll}
              onClick={() => void saveItems(stagedItems)}
              className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4" />
              {savingAll ? 'Saving...' : `Confirm & Save All (${stagedItems.length})`}
            </button>
          </div>

          <datalist id="platform-suggestions">
            {SUGGESTED_PLATFORMS.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>

          {stagedItems.map((item, idx) => (
            <div
              key={item.temp_id}
              className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] space-y-5"
            >
              {/* Item Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#1E3A5F]">
                <div className="flex items-start gap-3 min-w-0">
                  <FileText className="w-5 h-5 text-[#22D3EE] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#F8FAFC] truncate">
                      {idx + 1}. {item.original_file_name}
                    </h3>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      <span>
                        Method: {item.extraction_method === 'pdf-text' ? 'PDF Text Extraction' : item.extraction_method === 'ocr-image' ? 'Image OCR' : 'Manual Entry'}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">
                        AI Confidence: {item.extracted.confidence_score}%
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void recheckDuplicates(item)}
                    aria-label={`Re-check duplicates for ${item.original_file_name}`}
                    className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] hover:bg-[#071426] border border-[#1E3A5F] text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Re-check Duplicates
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveItems([item])}
                    disabled={savingAll}
                    aria-label={`Save ${item.original_file_name}`}
                    className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-xs font-semibold text-white"
                  >
                    Save Certificate
                  </button>
                  <button
                    type="button"
                    onClick={() => removeStagedItem(item.temp_id)}
                    aria-label={`Discard ${item.original_file_name}`}
                    className="p-1.5 rounded-lg bg-[#0B1F3A] hover:bg-red-500/20 border border-[#1E3A5F] text-[#94A3B8] hover:text-red-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {item.extraction_warning && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200">
                  {item.extraction_warning}
                </div>
              )}

              {/* Duplicate Detection Warning */}
              {item.duplicates.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-300 text-sm font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Possible Duplicate Detected ({item.duplicates[0].similarity_percent}% TF-IDF Cosine Similarity)
                    </span>
                  </div>
                  <div className="text-xs text-[#F8FAFC] space-y-1.5">
                    {item.duplicates.slice(0, 2).map((dup) => (
                      <div
                        key={dup.certificate_id}
                        className="p-2.5 rounded-lg bg-[#071426]/80 border border-[#1E3A5F] flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-[#F8FAFC]">{dup.certificate_name}</p>
                          <p className="text-[#94A3B8] mt-0.5">
                            <span>{dup.platform_name}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{dup.earning_date}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{dup.matched_reasons.join(', ')}</span>
                          </p>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-amber-300">
                          {dup.similarity_percent}% match
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-[#94A3B8]">
                    CertiTrack AI never deletes certificates automatically. Review both entries and choose to save or discard.
                  </p>
                </div>
              )}

              {/* Editable Extracted Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                    Platform Name {!item.extracted.platform_detected && '(Enter manually if known)'}
                  </label>
                  <input
                    type="text"
                    list="platform-suggestions"
                    value={item.extracted.platform_name}
                    onChange={(e) => updateStagedField(item.temp_id, 'platform_name', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                    Certificate / Course Name
                  </label>
                  <input
                    type="text"
                    value={item.extracted.certificate_name}
                    onChange={(e) => updateStagedField(item.temp_id, 'certificate_name', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                    Badge Name
                  </label>
                  <input
                    type="text"
                    value={item.extracted.badge_name}
                    onChange={(e) => updateStagedField(item.temp_id, 'badge_name', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                    Earning Date (YYYY-MM-DD or Not Available)
                  </label>
                  <input
                    type="text"
                    value={item.extracted.earning_date}
                    onChange={(e) => updateStagedField(item.temp_id, 'earning_date', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm font-mono text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                    Certificate Type
                  </label>
                  <select
                    value={item.extracted.certificate_type}
                    onChange={(e) =>
                      updateStagedField(item.temp_id, 'certificate_type', e.target.value as CertificateType)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  >
                    {CERTIFICATE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={item.extracted.difficulty_level}
                    onChange={(e) =>
                      updateStagedField(item.temp_id, 'difficulty_level', e.target.value as DifficultyLevel)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  >
                    {DIFFICULTY_LEVELS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                    Skills (Comma-separated)
                  </label>
                  <input
                    type="text"
                    value={item.extracted.skills}
                    onChange={(e) => updateStagedField(item.temp_id, 'skills', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              {/* AI Difficulty Rationale */}
              <div className="pt-3 border-t border-[#1E3A5F] text-xs text-[#94A3B8] flex flex-wrap items-center justify-between gap-2">
                <p>
                  <span className="font-semibold text-[#22D3EE]">Difficulty Rationale: </span>
                  {item.extracted.difficulty_reason}
                </p>
                <span className="font-mono tabular-nums text-[#F8FAFC] shrink-0">
                  Level Score: {item.extracted.level_score}
                </span>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
