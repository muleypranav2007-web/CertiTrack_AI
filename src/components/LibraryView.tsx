import React, { useEffect, useState } from 'react';
import { Edit3, Eye, LayoutGrid, Search, Table as TableIcon, Trash2 } from 'lucide-react';
import { certificatesApi, platformsApi } from '../lib/api';
import {
  CERTIFICATE_TYPES,
  DIFFICULTY_LEVELS,
  type AppSection,
  type CertificateRecord,
  type PlatformSummary,
} from '../types';

interface LibraryViewProps {
  refreshSignal: number;
  onInspect: (cert: CertificateRecord, editMode?: boolean) => void;
  onDataChanged: () => void;
  onNavigate: (section: AppSection) => void;
}

export function LibraryView({
  refreshSignal,
  onInspect,
  onDataChanged,
  onNavigate,
}: LibraryViewProps) {
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [platforms, setPlatforms] = useState<PlatformSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [sortBy, setSortBy] = useState('rank');

  const [pendingDelete, setPendingDelete] = useState<CertificateRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [certRes, platRes] = await Promise.all([
        certificatesApi.list({
          search,
          platform: platformFilter,
          certificate_type: typeFilter,
          difficulty_level: difficultyFilter,
          sort_by: sortBy,
        }),
        platformsApi.list(),
      ]);
      setCertificates(certRes.certificates);
      setPlatforms(platRes.platforms);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [refreshSignal, search, platformFilter, typeFilter, difficultyFilter, sortBy]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await certificatesApi.remove(pendingDelete.certificate_id);
      setPendingDelete(null);
      onDataChanged();
      await loadData();
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setPlatformFilter('All');
    setTypeFilter('All');
    setDifficultyFilter('All');
    setSortBy('rank');
  };

  return (
    <div className="space-y-5">
      {/* Search & Filter Toolbar */}
      <section className="p-4 sm:p-5 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search certificates by name, platform, or skills"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search certificate name, platform, badge, or skills..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#071426] border border-[#1E3A5F] rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                viewMode === 'table' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Card view"
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                viewMode === 'cards' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Cards
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            aria-label="Filter by platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
          >
            <option value="All">All Platforms</option>
            {platforms.map((p) => (
              <option key={p.platform_id} value={p.platform_name}>
                {p.platform_name} ({p.total_certificates})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by certificate type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
          >
            <option value="All">All Certificate Types</option>
            {CERTIFICATE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by difficulty level"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
          >
            <option value="All">All Difficulty Levels</option>
            {DIFFICULTY_LEVELS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort certificates"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
          >
            <option value="rank">Sort: Difficulty Rank</option>
            <option value="earning_date_desc">Sort: Earning Date (Newest)</option>
            <option value="earning_date_asc">Sort: Earning Date (Oldest)</option>
            <option value="upload_date_desc">Sort: Recently Uploaded</option>
          </select>
        </div>
      </section>

      {/* Results */}
      {loading ? (
        <div className="h-48 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] animate-pulse" />
      ) : certificates.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] text-center">
          <p className="text-base font-semibold text-[#F8FAFC]">No matching certificates found</p>
          <p className="text-sm text-[#94A3B8] mt-1">
            Try clearing active filters or upload new certificates to your library.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-[#0B1F3A] border border-[#1E3A5F] text-sm font-medium text-[#F8FAFC]"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
            >
              Upload Certificates
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <>
          <div className="hidden md:block rounded-2xl bg-[#102A4C] border border-[#1E3A5F] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#1E3A5F] bg-[#0B1F3A] text-xs text-[#94A3B8]">
                    <th className="py-3 pl-4 pr-2 font-medium">Sr.</th>
                    <th className="py-3 px-2.5 font-medium">Certificate Name</th>
                    <th className="py-3 px-2.5 font-medium">Platform</th>
                    <th className="py-3 px-2.5 font-medium">Type</th>
                    <th className="py-3 px-2.5 font-medium">Difficulty</th>
                    <th className="py-3 px-2.5 font-medium">Earned</th>
                    <th className="py-3 px-2.5 font-medium text-right">Rank</th>
                    <th className="py-3 pl-2.5 pr-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E3A5F]/60">
                  {certificates.map((cert, index) => (
                    <tr key={cert.certificate_id} className="hover:bg-[#0B1F3A]/50">
                      <td className="py-3 pl-4 pr-2 font-mono tabular-nums text-xs text-[#94A3B8]">
                        {index + 1}
                      </td>
                      <td className="py-3 px-2.5 max-w-[210px]">
                        <p className="font-semibold text-[#F8FAFC] truncate" title={cert.certificate_name}>
                          {cert.certificate_name}
                        </p>
                        <p className="text-xs text-[#94A3B8] truncate mt-0.5">
                          {cert.skills}
                          {cert.is_sample === 1 && (
                            <span className="text-[#22D3EE]"> · Sample</span>
                          )}
                        </p>
                      </td>
                      <td className="py-3 px-2.5 text-[#F8FAFC] max-w-[140px] truncate" title={cert.platform_name}>
                        {cert.platform_name}
                      </td>
                      <td className="py-3 px-2.5 text-[#94A3B8] max-w-[165px] truncate" title={cert.certificate_type}>
                        {cert.certificate_type}
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <span className="font-medium text-[#22D3EE]">{cert.difficulty_level}</span>
                        <span className="text-xs font-mono tabular-nums text-[#94A3B8] ml-1">
                          (L{cert.level_score})
                        </span>
                      </td>
                      <td className="py-3 px-2.5 font-mono tabular-nums text-xs text-[#94A3B8] whitespace-nowrap">
                        {cert.earning_date}
                      </td>
                      <td className="py-3 px-2.5 text-right font-mono tabular-nums font-semibold text-[#F8FAFC] whitespace-nowrap">
                        {cert.overall_rank ? `#${cert.overall_rank}` : 'Unranked'}
                      </td>
                      <td className="py-3 pl-2.5 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onInspect(cert, false)}
                            aria-label={`View ${cert.certificate_name}`}
                            className="p-1.5 rounded-lg bg-[#0B1F3A] hover:bg-[#2563EB] border border-[#1E3A5F] text-[#94A3B8] hover:text-white transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspect(cert, true)}
                            aria-label={`Edit ${cert.certificate_name}`}
                            className="p-1.5 rounded-lg bg-[#0B1F3A] hover:bg-[#2563EB] border border-[#1E3A5F] text-[#94A3B8] hover:text-white transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(cert)}
                            aria-label={`Delete ${cert.certificate_name}`}
                            className="p-1.5 rounded-lg bg-[#0B1F3A] hover:bg-red-500/20 border border-[#1E3A5F] text-[#94A3B8] hover:text-red-300 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:hidden">
            {certificates.map((cert) => (
              <div
                key={cert.certificate_id}
                className="p-4 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-[#94A3B8]">
                    <span>{cert.platform_name}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">{cert.earning_date}</span>
                    {cert.is_sample === 1 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="text-[#22D3EE]">Sample</span>
                      </>
                    )}
                  </p>
                  <h3 className="mt-1 text-sm font-bold text-[#F8FAFC] leading-snug">
                    {cert.certificate_name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#94A3B8]">
                    <span>{cert.certificate_type}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="text-[#22D3EE] font-medium">
                      {cert.difficulty_level} (L{cert.level_score})
                    </span>
                  </p>
                </div>
                <div className="pt-3 border-t border-[#1E3A5F] flex items-center justify-between">
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#F8FAFC]">
                    Rank: {cert.overall_rank ? `#${cert.overall_rank}` : 'Unranked'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onInspect(cert, false)}
                      aria-label={`View ${cert.certificate_name}`}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-[#1E3A5F] text-xs font-medium text-[#F8FAFC]"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspect(cert, true)}
                      aria-label={`Edit ${cert.certificate_name}`}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-[#1E3A5F] text-xs font-medium text-[#94A3B8]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(cert)}
                      aria-label={`Delete ${cert.certificate_name}`}
                      className="p-1.5 rounded-lg bg-[#0B1F3A] border border-[#1E3A5F] text-[#94A3B8]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {certificates.map((cert) => (
            <div
              key={cert.certificate_id}
              className="p-5 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs text-[#94A3B8]">
                  <span>{cert.platform_name}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">{cert.earning_date}</span>
                  {cert.is_sample === 1 && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="text-[#22D3EE]">Sample</span>
                    </>
                  )}
                </p>
                <h3 className="mt-1.5 text-base font-bold text-[#F8FAFC] leading-snug">
                  {cert.certificate_name}
                </h3>
                <p className="mt-2 text-xs text-[#94A3B8]">
                  <span>{cert.certificate_type}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[#22D3EE] font-medium">
                    {cert.difficulty_level} (Score {cert.level_score})
                  </span>
                </p>
                <p className="mt-2 text-xs text-[#94A3B8] line-clamp-2">{cert.skills}</p>
              </div>

              <div className="pt-3 border-t border-[#1E3A5F] flex items-center justify-between">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#F8FAFC]">
                  Overall: {cert.overall_rank ? `#${cert.overall_rank}` : 'Unranked'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onInspect(cert, false)}
                    aria-label={`View ${cert.certificate_name}`}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-[#1E3A5F] text-xs font-medium text-[#F8FAFC] hover:bg-[#2563EB]"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspect(cert, true)}
                    aria-label={`Edit ${cert.certificate_name}`}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-[#1E3A5F] text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(cert)}
                    aria-label={`Delete ${cert.certificate_name}`}
                    className="p-1.5 rounded-lg bg-[#0B1F3A] border border-[#1E3A5F] text-[#94A3B8] hover:text-red-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm certificate deletion"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0B1F3A] border border-[#1E3A5F] p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#F8FAFC]">Delete Certificate?</h3>
            <p className="text-sm text-[#94A3B8]">
              Are you sure you want to permanently remove{' '}
              <span className="text-[#F8FAFC] font-semibold">{pendingDelete.certificate_name}</span>?
              Overall and platform-wise rankings will recalculate automatically.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-xl bg-[#102A4C] border border-[#1E3A5F] text-sm font-medium text-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void confirmDelete()}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
