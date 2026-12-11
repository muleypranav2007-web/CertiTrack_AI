import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, Database, Layers, Sparkles, Trophy, UploadCloud } from 'lucide-react';
import { analyticsApi, certificatesApi } from '../lib/api';
import type { AppSection, CertificateRecord, DashboardData } from '../types';

interface DashboardViewProps {
  onNavigate: (section: AppSection) => void;
  onInspectCertificate: (cert: CertificateRecord) => void;
  refreshSignal: number;
  onDataChanged: () => void;
}

export function DashboardView({
  onNavigate,
  onInspectCertificate,
  refreshSignal,
  onDataChanged,
}: DashboardViewProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyticsApi.getDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, [refreshSignal]);

  const handleLoadSample = async () => {
    setLoadingSample(true);
    try {
      await certificatesApi.loadSample();
      onDataChanged();
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sample dataset.');
    } finally {
      setLoadingSample(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/40 text-red-200">
        <p className="font-semibold">Unable to load dashboard</p>
        <p className="text-sm mt-1">{error}</p>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="mt-4 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-sm font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data || data.metrics.total_certificates === 0) {
    return (
      <div className="rounded-2xl bg-[#102A4C] border border-[#1E3A5F] p-8 sm:p-12 text-center max-w-2xl mx-auto mt-6">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0B1F3A] border border-[#1E3A5F] flex items-center justify-center mb-5">
          <Award className="w-7 h-7 text-[#22D3EE]" />
        </div>
        <h2 className="text-2xl font-bold text-[#F8FAFC]">Your certificate vault is ready</h2>
        <p className="mt-2.5 text-sm sm:text-base text-[#94A3B8] max-w-lg mx-auto">
          Upload PDF or image certificates from Coursera, Udemy, AWS, NPTEL, Google, Cisco, or any
          issuer. CertiTrack AI will extract fields, classify difficulty, detect duplicates, and rank
          your credentials automatically.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
            Upload Certificates
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            disabled={loadingSample}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#071426] border border-[#1E3A5F] text-[#22D3EE] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            {loadingSample ? 'Loading Sample Dataset...' : 'Load Sample Dataset'}
          </button>
        </div>
      </div>
    );
  }

  const { metrics } = data;
  const maxTypeCount = Math.max(1, ...data.type_distribution.map((t) => t.count));
  const maxDiffCount = Math.max(1, ...data.difficulty_distribution.map((d) => d.count));

  return (
    <div className="space-y-6">
      {/* Sample data clear indicator if sample records exist */}
      {metrics.sample_count > 0 && (
        <div className="px-4 py-3 rounded-xl bg-[#0B1F3A] border border-[#1E3A5F] flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-[#94A3B8]">
            Includes{' '}
            <span className="font-mono tabular-nums text-[#22D3EE] font-semibold">
              {metrics.sample_count}
            </span>{' '}
            clearly labeled sample records alongside your uploaded certificates.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="text-sm font-medium text-[#22D3EE] hover:text-[#3B82F6] inline-flex items-center gap-1 whitespace-nowrap"
          >
            Upload real certificates
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Primary 4 KPI Cards */}
      <section aria-label="Primary metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
          <p className="text-xs font-medium text-[#94A3B8]">Total Certificates Uploaded</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#F8FAFC]">
            {metrics.total_certificates}
          </p>
          <p className="mt-1 text-xs text-[#22D3EE]">Private account records</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
          <p className="text-xs font-medium text-[#94A3B8]">Total Learning Platforms</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#F8FAFC]">
            {metrics.total_platforms}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">Deduplicated issuers</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
          <p className="text-xs font-medium text-[#94A3B8]">Professional Certifications</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#F8FAFC]">
            {metrics.professional_certifications}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">Proctored & industry credentials</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
          <p className="text-xs font-medium text-[#94A3B8]">Advanced-Level Certificates</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#22D3EE]">
            {metrics.advanced_certificates}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">Level 3 · Highest rank priority</p>
        </div>
      </section>

      {/* Secondary Structured Breakdown Bar (Zero nested cards, hairline dividers) */}
      <section
        aria-label="Category and difficulty breakdown"
        className="rounded-2xl bg-[#102A4C] border border-[#1E3A5F] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#1E3A5F]"
      >
        <div className="p-4">
          <p className="text-xs text-[#94A3B8]">Participation</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#F8FAFC]">
            {metrics.participation_certificates}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#94A3B8]">Course Completion</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#F8FAFC]">
            {metrics.completion_certificates}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#94A3B8]">Skill Badges</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#F8FAFC]">
            {metrics.skill_badges}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#94A3B8]">Beginner (Level 1)</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#F8FAFC]">
            {metrics.beginner_certificates}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#94A3B8]">Intermediate (Level 2)</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#F8FAFC]">
            {metrics.intermediate_certificates}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#94A3B8]">Unclassified</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#94A3B8]">
            {metrics.unclassified_certificates}
          </p>
        </div>
      </section>

      {/* Distribution Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC]">Certificate Type Distribution</h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Classified independently of difficulty level
              </p>
            </div>
            <Layers className="w-4 h-4 text-[#22D3EE]" />
          </div>
          <div className="space-y-3">
            {data.type_distribution.map((item) => {
              const pct = Math.round((item.count / maxTypeCount) * 100);
              return (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F8FAFC] truncate pr-2">{item.name}</span>
                    <span className="font-mono tabular-nums text-[#94A3B8]">{item.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#071426] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4] transition-all duration-300"
                      style={{ width: `${item.count > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold text-[#F8FAFC]">Difficulty-Level Distribution</h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Assessed from curriculum depth, prerequisites, and exams
                </p>
              </div>
              <Sparkles className="w-4 h-4 text-[#22D3EE]" />
            </div>

            <div className="space-y-4">
              {[
                { label: 'Advanced', sub: 'Level 3 · Score 3', color: 'from-[#06B6D4] to-[#22D3EE]' },
                { label: 'Intermediate', sub: 'Level 2 · Score 2', color: 'from-[#2563EB] to-[#3B82F6]' },
                { label: 'Beginner', sub: 'Level 1 · Score 1', color: 'from-[#3B82F6]/70 to-[#06B6D4]/70' },
                { label: 'Unclassified', sub: 'No Level · Score 0', color: 'from-[#64748B] to-[#94A3B8]' },
              ].map((spec) => {
                const count =
                  data.difficulty_distribution.find((d) => d.name === spec.label)?.count ?? 0;
                const pct = Math.round((count / maxDiffCount) * 100);
                return (
                  <div key={spec.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-[#F8FAFC]">{spec.label}</span>
                        <span className="text-[#94A3B8] ml-2">{spec.sub}</span>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-[#F8FAFC]">
                        {count}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#071426] overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${spec.color} transition-all duration-300`}
                        style={{ width: `${count > 0 ? Math.max(6, pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#1E3A5F] flex items-center justify-between gap-4">
            <p className="text-xs text-[#94A3B8]">
              Quick Upload: analyze new PDF or image certificates anytime.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Quick Upload
            </button>
          </div>
        </section>
      </div>

      {/* Platform Stats & Top-Ranked Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#F8FAFC]">Platform-Wise Statistics</h2>
            <button
              type="button"
              onClick={() => onNavigate('platforms')}
              className="text-xs font-medium text-[#22D3EE] hover:underline"
            >
              Manage platforms
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#1E3A5F] text-xs text-[#94A3B8]">
                  <th className="py-2 pr-3 font-medium">Platform</th>
                  <th className="py-2 px-2 text-right font-medium">Total</th>
                  <th className="py-2 px-2 text-right font-medium">Adv</th>
                  <th className="py-2 px-2 text-right font-medium">Int</th>
                  <th className="py-2 pl-2 text-right font-medium">Beg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E3A5F]/60">
                {data.platform_stats.map((p) => (
                  <tr key={p.platform_id} className="hover:bg-[#0B1F3A]/60">
                    <td className="py-2.5 pr-3 font-medium text-[#F8FAFC]">{p.platform_name}</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#22D3EE] font-semibold">
                      {p.total_certificates}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#F8FAFC]">
                      {p.advanced_count}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#F8FAFC]">
                      {p.intermediate_count}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-[#94A3B8]">
                      {p.beginner_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#22D3EE]" />
              <h2 className="text-base font-bold text-[#F8FAFC]">Top-Ranked Certificates</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rankings')}
              className="text-xs font-medium text-[#22D3EE] hover:underline"
            >
              Full rankings
            </button>
          </div>
          {data.top_ranked_certificates.length === 0 ? (
            <p className="text-sm text-[#94A3B8] py-4">
              No ranked certificates yet. Classify difficulty levels to generate rankings.
            </p>
          ) : (
            <div className="divide-y divide-[#1E3A5F]/60">
              {data.top_ranked_certificates.map((cert) => (
                <button
                  key={cert.certificate_id}
                  type="button"
                  onClick={() => onInspectCertificate(cert)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#0B1F3A]/50 px-2 -mx-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F8FAFC] truncate">
                      {cert.certificate_name}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-0.5 truncate">
                      <span>{cert.platform_name}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{cert.difficulty_level}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Score {cert.level_score}</span>
                      {cert.is_sample === 1 && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-[#22D3EE]">Sample</span>
                        </>
                      )}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#22D3EE] shrink-0">
                    #{cert.overall_rank}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recently Uploaded Certificates */}
      <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#F8FAFC]">Recently Uploaded Certificates</h2>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="text-xs font-medium text-[#22D3EE] hover:underline"
          >
            View all in library
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#1E3A5F] text-xs text-[#94A3B8]">
                <th className="py-2 pr-3 font-medium">Certificate</th>
                <th className="py-2 px-3 font-medium">Platform</th>
                <th className="py-2 px-3 font-medium">Type</th>
                <th className="py-2 px-3 font-medium">Difficulty</th>
                <th className="py-2 px-3 font-medium">Earned</th>
                <th className="py-2 pl-3 text-right font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E3A5F]/60">
              {data.recent_certificates.map((cert) => (
                <tr
                  key={cert.certificate_id}
                  onClick={() => onInspectCertificate(cert)}
                  className="hover:bg-[#0B1F3A]/60 cursor-pointer"
                >
                  <td className="py-2.5 pr-3 font-medium text-[#F8FAFC] max-w-[280px] truncate">
                    {cert.certificate_name}
                  </td>
                  <td className="py-2.5 px-3 text-[#94A3B8] whitespace-nowrap">{cert.platform_name}</td>
                  <td className="py-2.5 px-3 text-[#94A3B8] whitespace-nowrap">{cert.certificate_type}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="text-[#22D3EE] font-medium">{cert.difficulty_level}</span>
                    <span className="text-xs text-[#94A3B8] font-mono tabular-nums ml-1.5">
                      (L{cert.level_score})
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-[#94A3B8] whitespace-nowrap">
                    {cert.earning_date}
                  </td>
                  <td className="py-2.5 pl-3 text-right text-xs whitespace-nowrap">
                    <span className={cert.is_sample === 1 ? 'text-[#94A3B8]' : 'text-[#22D3EE]'}>
                      {cert.is_sample === 1 ? 'Sample' : 'Uploaded'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
