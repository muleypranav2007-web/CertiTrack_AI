import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { downloadExportFile, platformsApi } from '../lib/api';
import { CERTIFICATE_TYPES, DIFFICULTY_LEVELS, type PlatformSummary } from '../types';

const EXPORT_COLUMNS = [
  '1. Sr. No.',
  '2. Platform Name',
  '3. Certificate Name',
  '4. Badge Name',
  '5. Earning Date',
  '6. Certificate Type',
  '7. Difficulty Level',
  '8. Level Score',
  '9. Skills',
  '10. Overall Rank',
  '11. Platform Rank',
];

export function ExportsView() {
  const [platforms, setPlatforms] = useState<PlatformSummary[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState('All');
  const [selectedType, setSelectedType] = useState<string>(CERTIFICATE_TYPES[0]);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>(DIFFICULTY_LEVELS[2]);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void platformsApi.list().then((res) => {
      setPlatforms(res.platforms);
      if (res.platforms.length > 0) {
        setSelectedPlatform(res.platforms[0].platform_name);
      }
    });
  }, []);

  const triggerDownload = async (
    key: string,
    format: 'excel' | 'csv',
    reportType: string,
    filterValue = ''
  ) => {
    setError(null);
    setDownloadingKey(`${key}-${format}`);
    try {
      await downloadExportFile(format, reportType, filterValue);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setDownloadingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
        <div className="flex items-start gap-3.5">
          <FileSpreadsheet className="w-6 h-6 text-[#22D3EE] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold text-[#F8FAFC]">Structured Excel & CSV Reports</h2>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Generate formatted Excel workbooks (.xlsx with bold headers, auto-filters, and column
              sizing) or standard CSV exports containing your private certificate records in the
              exact 11-column schema.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-mono text-[#22D3EE]">
              {EXPORT_COLUMNS.map((col) => (
                <span key={col}>{col}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-500/10 border border-red-500/40 text-sm text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 1. Complete Certificate Records */}
        <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-base font-bold text-[#F8FAFC]">Complete Certificate Records</h3>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Master export of all certificates in your account with overall and platform-wise ranks.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={downloadingKey === 'all-excel'}
              onClick={() => void triggerDownload('all', 'excel', 'all')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              {downloadingKey === 'all-excel' ? 'Generating...' : 'Download Excel (.xlsx)'}
            </button>
            <button
              type="button"
              disabled={downloadingKey === 'all-csv'}
              onClick={() => void triggerDownload('all', 'csv', 'all')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#071426] border border-[#1E3A5F] text-[#F8FAFC] text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              {downloadingKey === 'all-csv' ? 'Generating...' : 'Download CSV'}
            </button>
          </div>
        </section>

        {/* 2. Overall Ranking Report */}
        <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-base font-bold text-[#F8FAFC]">Overall Ranking Report</h3>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Ranked certificates across all learning platforms sorted strictly by difficulty level.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={downloadingKey === 'overall-excel'}
              onClick={() => void triggerDownload('overall', 'excel', 'overall_ranking')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Excel (.xlsx)
            </button>
            <button
              type="button"
              disabled={downloadingKey === 'overall-csv'}
              onClick={() => void triggerDownload('overall', 'csv', 'overall_ranking')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#071426] border border-[#1E3A5F] text-[#F8FAFC] text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Download CSV
            </button>
          </div>
        </section>

        {/* 3. Platform-Wise Ranking Report */}
        <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#F8FAFC]">Platform-Wise Ranking Report</h3>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Export rankings for a specific learning platform or all platforms grouped together.
            </p>
            <select
              aria-label="Select platform for export"
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="mt-3 w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
            >
              <option value="All">All Platforms Grouped</option>
              {platforms.map((p) => (
                <option key={p.platform_id} value={p.platform_name}>
                  {p.platform_name} ({p.total_certificates})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                void triggerDownload(
                  'platform',
                  'excel',
                  selectedPlatform === 'All' ? 'platform_ranking' : 'platform',
                  selectedPlatform
                )
              }
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() =>
                void triggerDownload(
                  'platform',
                  'csv',
                  selectedPlatform === 'All' ? 'platform_ranking' : 'platform',
                  selectedPlatform
                )
              }
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#071426] border border-[#1E3A5F] text-[#F8FAFC] text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Download CSV
            </button>
          </div>
        </section>

        {/* 4. Certificate Type & Difficulty Level Reports */}
        <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] space-y-5">
          <div>
            <h3 className="text-base font-bold text-[#F8FAFC]">Category & Difficulty Reports</h3>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Filter exports by specific certificate type or difficulty level.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select certificate type for export"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
              >
                {CERTIFICATE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void triggerDownload('type', 'excel', 'certificate_type', selectedType)}
                className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold"
              >
                Excel
              </button>
              <button
                type="button"
                onClick={() => void triggerDownload('type', 'csv', 'certificate_type', selectedType)}
                className="px-3.5 py-2 rounded-xl bg-[#0B1F3A] border border-[#1E3A5F] text-[#F8FAFC] text-xs font-semibold"
              >
                CSV
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select difficulty level for export"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
              >
                {DIFFICULTY_LEVELS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  void triggerDownload('diff', 'excel', 'difficulty', selectedDifficulty)
                }
                className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold"
              >
                Excel
              </button>
              <button
                type="button"
                onClick={() =>
                  void triggerDownload('diff', 'csv', 'difficulty', selectedDifficulty)
                }
                className="px-3.5 py-2 rounded-xl bg-[#0B1F3A] border border-[#1E3A5F] text-[#F8FAFC] text-xs font-semibold"
              >
                CSV
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
