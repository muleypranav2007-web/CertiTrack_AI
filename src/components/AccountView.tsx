import React, { useState } from 'react';
import { Database, KeyRound, Shield, Trash2 } from 'lucide-react';
import { authApi, certificatesApi } from '../lib/api';
import type { AuthUser } from '../types';

interface AccountViewProps {
  user: AuthUser;
  onDataChanged: () => void;
  onLogout: () => void;
}

export function AccountView({ user, onDataChanged, onLogout }: AccountViewProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [sampleMsg, setSampleMsg] = useState<string | null>(null);
  const [workingSample, setWorkingSample] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword || newPassword.length < 8) {
      setPwError('Enter your current password and a new password of at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }

    setSavingPw(true);
    try {
      const res = await authApi.changePassword(currentPassword, newPassword, confirmPassword);
      setPwSuccess(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setSavingPw(false);
    }
  };

  const handleLoadSamples = async () => {
    setWorkingSample(true);
    setSampleMsg(null);
    try {
      const res = await certificatesApi.loadSample();
      setSampleMsg(res.message);
      onDataChanged();
    } finally {
      setWorkingSample(false);
    }
  };

  const handleClearSamples = async () => {
    setWorkingSample(true);
    setSampleMsg(null);
    try {
      const res = await certificatesApi.clearSamples();
      setSampleMsg(`Removed ${res.removed} sample certificate record${res.removed === 1 ? '' : 's'}.`);
      onDataChanged();
    } finally {
      setWorkingSample(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] space-y-4">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-[#22D3EE]" />
          <h2 className="text-lg font-bold text-[#F8FAFC]">Private Account Profile</h2>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2 border-t border-[#1E3A5F]">
          <div>
            <dt className="text-xs text-[#94A3B8]">Full Name</dt>
            <dd className="mt-1 font-semibold text-[#F8FAFC]">{user.full_name}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#94A3B8]">Email Address</dt>
            <dd className="mt-1 font-mono text-[#F8FAFC]">{user.email}</dd>
          </div>
        </dl>
        <p className="text-xs text-[#94A3B8]">
          All uploaded certificates, platform groupings, rankings, and exports are strictly isolated
          to your private account ID.
        </p>
      </section>

      <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] space-y-4">
        <div className="flex items-center gap-3">
          <KeyRound className="w-5 h-5 text-[#22D3EE]" />
          <h2 className="text-lg font-bold text-[#F8FAFC]">Update Password</h2>
        </div>

        {pwError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-xs text-red-200">
            {pwError}
          </div>
        )}
        {pwSuccess && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200">
            {pwSuccess}
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-3.5 max-w-md">
          <div>
            <label htmlFor="cur-pw" className="block text-xs text-[#94A3B8] mb-1">
              Current Password
            </label>
            <input
              id="cur-pw"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label htmlFor="new-pw" className="block text-xs text-[#94A3B8] mb-1">
              New Password (min 8 chars)
            </label>
            <input
              id="new-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label htmlFor="conf-pw" className="block text-xs text-[#94A3B8] mb-1">
              Confirm New Password
            </label>
            <input
              id="conf-pw"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC]"
            />
          </div>
          <button
            type="submit"
            disabled={savingPw}
            className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-semibold disabled:opacity-60"
          >
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>

      <section className="p-6 rounded-2xl bg-[#102A4C] border border-[#1E3A5F] space-y-4">
        <div className="flex items-center gap-3">
          <Database className="w-5 h-5 text-[#22D3EE]" />
          <h2 className="text-lg font-bold text-[#F8FAFC]">Sample Dataset Controls</h2>
        </div>
        <p className="text-sm text-[#94A3B8]">
          Load clearly marked sample certificates for testing analytics and rankings, or clear
          sample records at any time while preserving your uploaded certificates.
        </p>
        {sampleMsg && (
          <p className="text-xs text-[#22D3EE]" role="status">
            {sampleMsg}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={workingSample}
            onClick={() => void handleLoadSamples()}
            className="px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#071426] border border-[#1E3A5F] text-sm font-medium text-[#22D3EE]"
          >
            Load Sample Certificates
          </button>
          <button
            type="button"
            disabled={workingSample}
            onClick={() => void handleClearSamples()}
            className="px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-red-500/15 border border-[#1E3A5F] text-sm font-medium text-red-300 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            Remove Sample Certificates
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="ml-auto px-4 py-2 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            Sign Out
          </button>
        </div>
      </section>
    </div>
  );
}
