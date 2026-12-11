import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Edit3, X } from 'lucide-react';
import { certificatesApi } from '../lib/api';
import {
  CERTIFICATE_TYPES,
  DIFFICULTY_LEVELS,
  type CertificateRecord,
  type DuplicateMatch,
} from '../types';

interface CertificateDetailModalProps {
  certificate: CertificateRecord;
  initialEditMode?: boolean;
  onClose: () => void;
  onUpdated: (updated: CertificateRecord) => void;
}

export function CertificateDetailModal({
  certificate,
  initialEditMode = false,
  onClose,
  onUpdated,
}: CertificateDetailModalProps) {
  const [editing, setEditing] = useState(initialEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);

  const [form, setForm] = useState({
    platform_name: certificate.platform_name,
    certificate_name: certificate.certificate_name,
    badge_name: certificate.badge_name,
    earning_date: certificate.earning_date,
    certificate_type: certificate.certificate_type,
    difficulty_level: certificate.difficulty_level,
    skills: certificate.skills,
    difficulty_reason: certificate.difficulty_reason,
  });

  useEffect(() => {
    let cancelled = false;

    const loadExtras = async () => {
      try {
        const detail = await certificatesApi.getById(certificate.certificate_id);
        if (!cancelled) {
          setDuplicates(detail.duplicates);
        }
      } catch {
        // Ignore non-critical duplicate lookup error
      }
    };

    void loadExtras();
    return () => {
      cancelled = true;
    };
  }, [certificate.certificate_id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await certificatesApi.update(certificate.certificate_id, form);
      setEditing(false);
      onUpdated(res.certificate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Details for ${certificate.certificate_name}`}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0B1F3A] border border-[#1E3A5F] shadow-2xl">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#1E3A5F] flex items-center justify-between gap-4 sticky top-0 bg-[#0B1F3A] z-10">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#F8FAFC] truncate">
              {certificate.certificate_name}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              <span>{certificate.platform_name}</span>
              <span aria-hidden="true"> · </span>
              <span>{certificate.certificate_type}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">
                Overall Rank: {certificate.overall_rank ? `#${certificate.overall_rank}` : 'Unranked'}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="px-3.5 py-1.5 rounded-xl bg-[#102A4C] hover:bg-[#2563EB] border border-[#1E3A5F] text-xs font-semibold text-[#F8FAFC] inline-flex items-center gap-1.5 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Details
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate details"
              className="p-2 rounded-xl bg-[#102A4C] border border-[#1E3A5F] text-[#94A3B8] hover:text-[#F8FAFC]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Metadata / Edit Column */}
          <div>
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-xs text-red-200">
                {error}
              </div>
            )}

            {editing ? (
              <form onSubmit={handleSave} className="space-y-3.5">
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1">Platform Name</label>
                  <input
                    type="text"
                    value={form.platform_name}
                    onChange={(e) => setForm({ ...form, platform_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1">Certificate Name</label>
                  <input
                    type="text"
                    value={form.certificate_name}
                    onChange={(e) => setForm({ ...form, certificate_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1">Badge Name</label>
                    <input
                      type="text"
                      value={form.badge_name}
                      onChange={(e) => setForm({ ...form, badge_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1">Earning Date</label>
                    <input
                      type="text"
                      value={form.earning_date}
                      onChange={(e) => setForm({ ...form, earning_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm font-mono text-[#F8FAFC]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1">Certificate Type</label>
                    <select
                      value={form.certificate_type}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          certificate_type: e.target.value as CertificateRecord['certificate_type'],
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
                    >
                      {CERTIFICATE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1">Difficulty Level</label>
                    <select
                      value={form.difficulty_level}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          difficulty_level: e.target.value as CertificateRecord['difficulty_level'],
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
                    >
                      {DIFFICULTY_LEVELS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1">Skills</label>
                  <input
                    type="text"
                    value={form.skills}
                    onChange={(e) => setForm({ ...form, skills: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-4 py-2 rounded-xl bg-[#102A4C] border border-[#1E3A5F] text-xs font-semibold text-[#94A3B8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4 text-sm">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-[#1E3A5F] pb-4">
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Platform</dt>
                    <dd className="font-medium text-[#F8FAFC] mt-0.5">{certificate.platform_name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Badge Name</dt>
                    <dd className="font-medium text-[#F8FAFC] mt-0.5">{certificate.badge_name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Earning Date</dt>
                    <dd className="font-mono tabular-nums text-[#F8FAFC] mt-0.5">
                      {certificate.earning_date}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Certificate Type</dt>
                    <dd className="font-medium text-[#F8FAFC] mt-0.5">{certificate.certificate_type}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Difficulty Level</dt>
                    <dd className="font-semibold text-[#22D3EE] mt-0.5">
                      {certificate.difficulty_level} (Score {certificate.level_score})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Rankings</dt>
                    <dd className="font-mono tabular-nums text-[#F8FAFC] mt-0.5">
                      Overall {certificate.overall_rank ? `#${certificate.overall_rank}` : 'Unranked'} · Platform{' '}
                      {certificate.platform_rank ? `#${certificate.platform_rank}` : 'Unranked'}
                    </dd>
                  </div>
                </dl>

                <div>
                  <p className="text-xs text-[#94A3B8]">Extracted Skills</p>
                  <p className="mt-1 text-sm text-[#F8FAFC]">{certificate.skills}</p>
                </div>

                <div>
                  <p className="text-xs text-[#94A3B8]">
                    AI Difficulty Reasoning (Confidence {certificate.confidence_score}%)
                  </p>
                  <p className="mt-1 text-xs text-[#F8FAFC]/90 leading-relaxed">
                    {certificate.difficulty_reason || 'Manually verified difficulty classification.'}
                  </p>
                </div>

                {duplicates.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Similar Certificates in Library</span>
                    </div>
                    {duplicates.slice(0, 2).map((dup) => (
                      <p key={dup.certificate_id} className="text-xs text-[#F8FAFC]">
                        {dup.certificate_name} ({dup.platform_name}) —{' '}
                        <span className="font-mono text-amber-300">{dup.similarity_percent}% match</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
