import React, { useEffect, useState } from 'react';
import { Info, Trophy } from 'lucide-react';
import { analyticsApi } from '../lib/api';
import type { CertificateRecord, RankingsData } from '../types';

interface RankingsViewProps {
  refreshSignal: number;
  onInspect: (cert: CertificateRecord) => void;
}

export function RankingsView({ refreshSignal, onInspect }: RankingsViewProps) {
  const [data, setData] = useState<RankingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overall' | 'platform'>('overall');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await analyticsApi.getRankings();
        if (!cancelled) setData(res);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [refreshSignal]);

  if (loading) {
    return <div className="h-64 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {/* Ranking Methodology Notice */}
      <section className="p-5 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] flex items-start gap-3.5">
        <Info className="w-5 h-5 text-[#22D3EE] shrink-0 mt-0.5" />
        <div className="text-sm space-y-1">
          <p className="font-semibold text-[#F8FAFC]">
            Difficulty-Only Competition Ranking Policy
          </p>
          <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            Rankings are computed strictly from assigned difficulty level (Advanced = Level 3,
            Intermediate = Level 2, Beginner = Level 1) using standard competition ranking for ties
            (e.g., 1, 1, 3). Certificate type, platform popularity, and upload date do not alter
            rank scores. Rankings measure assigned certificate difficulty level only—not an
            individual&apos;s overall knowledge or professional ability.
          </p>
        </div>
      </section>

      {/* Segmented View Toggle */}
      <div className="flex items-center gap-1 p-1 bg-[#0B1F3A] border border-[#1E3A5F] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('overall')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'overall'
              ? 'bg-[#2563EB] text-white'
              : 'text-[#94A3B8] hover:text-[#F8FAFC]'
          }`}
        >
          Overall Ranking
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('platform')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'platform'
              ? 'bg-[#2563EB] text-white'
              : 'text-[#94A3B8] hover:text-[#F8FAFC]'
          }`}
        >
          Platform-Wise Ranking
        </button>
      </div>

      {/* Overall Ranking Table */}
      {activeTab === 'overall' && (
        <section className="rounded-2xl bg-[#102A4C] border border-[#1E3A5F] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#1E3A5F] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#22D3EE]" />
              <h2 className="text-base font-bold text-[#F8FAFC]">
                Overall Certificate Ranking ({data?.overall_ranked.length ?? 0})
              </h2>
            </div>
          </div>

          {!data || data.overall_ranked.length === 0 ? (
            <p className="p-8 text-sm text-[#94A3B8] text-center">
              No classified certificates available for ranking yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#1E3A5F] bg-[#0B1F3A] text-xs text-[#94A3B8]">
                    <th className="py-3 px-4 font-medium">Rank</th>
                    <th className="py-3 px-4 font-medium">Certificate Name</th>
                    <th className="py-3 px-4 font-medium">Platform</th>
                    <th className="py-3 px-4 font-medium">Certificate Type</th>
                    <th className="py-3 px-4 font-medium">Difficulty Level</th>
                    <th className="py-3 px-4 font-medium text-right">Score</th>
                    <th className="py-3 px-4 font-medium text-right">Earning Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E3A5F]/60">
                  {data.overall_ranked.map((cert) => (
                    <tr
                      key={cert.certificate_id}
                      onClick={() => onInspect(cert)}
                      className="hover:bg-[#0B1F3A]/60 cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono tabular-nums font-bold text-[#22D3EE]">
                        #{cert.overall_rank}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#F8FAFC] max-w-[300px] truncate">
                        {cert.certificate_name}
                      </td>
                      <td className="py-3 px-4 text-[#F8FAFC] whitespace-nowrap">
                        {cert.platform_name}
                      </td>
                      <td className="py-3 px-4 text-[#94A3B8] whitespace-nowrap">
                        {cert.certificate_type}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#22D3EE] whitespace-nowrap">
                        {cert.difficulty_level}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#F8FAFC]">
                        {cert.level_score}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[#94A3B8] whitespace-nowrap">
                        {cert.earning_date}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Platform-Wise Ranking Groups */}
      {activeTab === 'platform' && (
        <div className="space-y-5">
          {!data || data.platform_wise.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] text-center text-sm text-[#94A3B8]">
              No platforms available for ranking yet.
            </div>
          ) : (
            data.platform_wise.map((group) => (
              <section
                key={group.platform_id}
                className="rounded-2xl bg-[#102A4C] border border-[#1E3A5F] overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-[#1E3A5F] bg-[#0B1F3A] flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#F8FAFC]">{group.platform_name}</h2>
                  <span className="text-xs font-mono tabular-nums text-[#94A3B8]">
                    {group.ranked.length} ranked · {group.unclassified.length} unclassified
                  </span>
                </div>
                {group.ranked.length === 0 ? (
                  <p className="p-5 text-sm text-[#94A3B8]">
                    All certificates on this platform are currently Unclassified.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#1E3A5F] text-xs text-[#94A3B8]">
                          <th className="py-2.5 px-4 font-medium">Platform Rank</th>
                          <th className="py-2.5 px-4 font-medium">Certificate Name</th>
                          <th className="py-2.5 px-4 font-medium">Certificate Type</th>
                          <th className="py-2.5 px-4 font-medium">Difficulty</th>
                          <th className="py-2.5 px-4 font-medium text-right">Score</th>
                          <th className="py-2.5 px-4 font-medium text-right">Earning Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E3A5F]/60">
                        {group.ranked.map((cert) => (
                          <tr
                            key={cert.certificate_id}
                            onClick={() => onInspect(cert)}
                            className="hover:bg-[#0B1F3A]/50 cursor-pointer"
                          >
                            <td className="py-2.5 px-4 font-mono tabular-nums font-bold text-[#22D3EE]">
                              #{cert.platform_rank}
                            </td>
                            <td className="py-2.5 px-4 font-semibold text-[#F8FAFC] max-w-[300px] truncate">
                              {cert.certificate_name}
                            </td>
                            <td className="py-2.5 px-4 text-[#94A3B8] whitespace-nowrap">
                              {cert.certificate_type}
                            </td>
                            <td className="py-2.5 px-4 text-[#22D3EE] whitespace-nowrap">
                              {cert.difficulty_level}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#F8FAFC]">
                              {cert.level_score}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-[#94A3B8] whitespace-nowrap">
                              {cert.earning_date}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ))
          )}
        </div>
      )}

      {/* Unclassified Certificates Excluded from Ranked Levels */}
      {data && data.unclassified.length > 0 && (
        <section className="rounded-2xl bg-[#102A4C] border border-[#1E3A5F] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#1E3A5F]">
            <h2 className="text-base font-bold text-[#F8FAFC]">
              Unclassified Certificates ({data.unclassified.length})
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Excluded from ranked levels (Score 0). Click any record to review and assign a difficulty level manually.
            </p>
          </div>
          <div className="divide-y divide-[#1E3A5F]/60">
            {data.unclassified.map((cert) => (
              <button
                key={cert.certificate_id}
                type="button"
                onClick={() => onInspect(cert)}
                className="w-full px-6 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#0B1F3A]/50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F8FAFC] truncate">
                    {cert.certificate_name}
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    {cert.platform_name} · {cert.certificate_type} · {cert.earning_date}
                  </p>
                </div>
                <span className="text-xs font-mono text-[#94A3B8] shrink-0">Unranked</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
