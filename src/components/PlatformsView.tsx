import React, { useEffect, useState } from 'react';
import { Download, FolderKanban } from 'lucide-react';
import { downloadExportFile, platformsApi } from '../lib/api';
import type { CertificateRecord, PlatformSummary } from '../types';

interface PlatformsViewProps {
  refreshSignal: number;
  onInspect: (cert: CertificateRecord) => void;
}

export function PlatformsView({ refreshSignal, onInspect }: PlatformsViewProps) {
  const [platforms, setPlatforms] = useState<PlatformSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedCerts, setSelectedCerts] = useState<CertificateRecord[]>([]);
  const [selectedName, setSelectedName] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadPlatforms = async () => {
    setLoading(true);
    try {
      const res = await platformsApi.list();
      setPlatforms(res.platforms);
      if (res.platforms.length > 0) {
        const target =
          res.platforms.find((p) => p.platform_id === selectedId) ?? res.platforms[0];
        setSelectedId(target.platform_id);
        setSelectedName(target.platform_name);
        const detail = await platformsApi.getById(target.platform_id);
        setSelectedCerts(detail.certificates);
      } else {
        setSelectedId(null);
        setSelectedCerts([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPlatforms();
  }, [refreshSignal]);

  const selectPlatform = async (platform: PlatformSummary) => {
    setSelectedId(platform.platform_id);
    setSelectedName(platform.platform_name);
    const detail = await platformsApi.getById(platform.platform_id);
    setSelectedCerts(detail.certificates);
  };

  const handleExport = async (format: 'excel' | 'csv', platformName: string) => {
    setExporting(true);
    try {
      await downloadExportFile(format, 'platform', platformName);
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] animate-pulse" />;
  }

  if (platforms.length === 0) {
    return (
      <div className="p-10 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] text-center">
        <FolderKanban className="w-8 h-8 mx-auto text-[#22D3EE] mb-3" />
        <h2 className="text-lg font-bold text-[#F8FAFC]">No learning platforms recorded yet</h2>
        <p className="text-sm text-[#94A3B8] mt-1">
          Upload certificates and CertiTrack AI will automatically group them by platform without creating duplicates.
        </p>
      </div>
    );
  }

  const activePlatform = platforms.find((p) => p.platform_id === selectedId) ?? platforms[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Platform List */}
      <div className="lg:col-span-4 space-y-2.5">
        <h2 className="text-sm font-semibold text-[#94A3B8] px-1">
          Grouped Learning Platforms ({platforms.length})
        </h2>
        {platforms.map((platform) => {
          const active = platform.platform_id === activePlatform.platform_id;
          return (
            <button
              key={platform.platform_id}
              type="button"
              onClick={() => void selectPlatform(platform)}
              className={`w-full p-4 rounded-2xl border text-left transition-colors ${
                active
                  ? 'bg-[#102A4C] border-[#3B82F6] shadow-[0_0_20px_rgba(37,99,235,0.18)]'
                  : 'bg-[#0B1F3A] border-[#1E3A5F] hover:bg-[#102A4C]/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-[#F8FAFC] truncate">
                  {platform.platform_name}
                </span>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#22D3EE]">
                  {platform.total_certificates} cert{platform.total_certificates === 1 ? '' : 's'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#94A3B8] font-mono tabular-nums">
                Adv {platform.advanced_count} · Int {platform.intermediate_count} · Beg{' '}
                {platform.beginner_count}
                {platform.unclassified_count > 0 ? ` · Uncl ${platform.unclassified_count}` : ''}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Platform Details */}
      <div className="lg:col-span-8 space-y-5">
        <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1E3A5F]">
            <div>
              <h2 className="text-xl font-bold text-[#F8FAFC]">{selectedName}</h2>
              <p className="text-xs text-[#94A3B8] mt-1 font-mono tabular-nums">
                Total Certificates: {activePlatform.total_certificates} · Advanced:{' '}
                {activePlatform.advanced_count} · Intermediate: {activePlatform.intermediate_count} ·
                Beginner: {activePlatform.beginner_count}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExport('excel', selectedName)}
                className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export Excel
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExport('csv', selectedName)}
                className="px-3.5 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#071426] border border-[#1E3A5F] text-[#F8FAFC] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#1E3A5F] text-xs text-[#94A3B8]">
                  <th className="py-2.5 pr-3 font-medium">Platform Rank</th>
                  <th className="py-2.5 px-3 font-medium">Certificate Name</th>
                  <th className="py-2.5 px-3 font-medium">Type</th>
                  <th className="py-2.5 px-3 font-medium">Difficulty</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E3A5F]/60">
                {selectedCerts.map((cert) => (
                  <tr
                    key={cert.certificate_id}
                    onClick={() => onInspect(cert)}
                    className="hover:bg-[#0B1F3A]/50 cursor-pointer"
                  >
                    <td className="py-3 pr-3 font-mono tabular-nums font-bold text-[#22D3EE]">
                      {cert.platform_rank ? `#${cert.platform_rank}` : 'Unranked'}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#F8FAFC] max-w-[280px] truncate">
                      {cert.certificate_name}
                    </td>
                    <td className="py-3 px-3 text-[#94A3B8] whitespace-nowrap">
                      {cert.certificate_type}
                    </td>
                    <td className="py-3 px-3 text-[#22D3EE] whitespace-nowrap">
                      {cert.difficulty_level} (L{cert.level_score})
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-xs text-[#94A3B8] whitespace-nowrap">
                      {cert.earning_date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
