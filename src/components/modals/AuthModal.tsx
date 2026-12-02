import React, { useEffect, useState } from 'react';
import { Shield, X } from 'lucide-react';
import { api, setAuthToken } from '../../services/api';
import type { AuthUser, UserRole } from '../../types/mining';

export function AuthModal({
  open,
  onClose,
  authUser,
  onAuthSuccess,
}: {
  open: boolean;
  onClose: () => void;
  authUser: AuthUser | null;
  onAuthSuccess: (user: AuthUser | null) => void;
}) {
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [name, setName] = useState('Operations Admin');
  const [email, setEmail] = useState('operations@moil-analytics.local');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('ADMIN');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const st = await api.authStatus();
        setAdminSetupRequired(st.adminSetupRequired);
      } catch {
        // Ignore
      }
    })();
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = adminSetupRequired
        ? await api.claimAdmin({ name, email, password, role })
        : await api.login({ password, role, name });
      setAuthToken(res.token);
      onAuthSuccess(res.user);
      setPassword('');
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore
    }
    setAuthToken(null);
    onAuthSuccess(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {authUser
                ? 'Active Operator Session'
                : adminSetupRequired
                ? 'Initial Operator Admin Setup'
                : 'Operator Sign-In'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        {authUser ? (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded bg-slate-50 dark:bg-slate-800/70 space-y-1">
              <div className="font-semibold text-slate-900 dark:text-slate-100">{authUser.name}</div>
              <div className="text-slate-500 font-mono">{authUser.email}</div>
              <div className="text-emerald-700 dark:text-emerald-400 font-mono">Role: {authUser.role}</div>
            </div>
            <p className="text-slate-500 dark:text-slate-400">
              Authorized for equipment maintenance updates, dataset governance, and audit-logged approvals.
            </p>
            <button
              onClick={handleLogout}
              className="w-full py-2 px-4 rounded-md border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 font-medium hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <p className="text-slate-500 dark:text-slate-400">
              {adminSetupRequired
                ? 'Claim the initial administrator password to authorize equipment maintenance updates and dataset deletion.'
                : 'Sign in with your operator password to authorize protected maintenance and dataset mutations.'}
            </p>

            {error && (
              <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            {adminSetupRequired && (
              <>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 mb-1">Operator Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-slate-600 dark:text-slate-300 mb-1">Operational Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="ADMIN">ADMIN (Full Platform Control)</option>
                <option value="MINE_MANAGER">MINE MANAGER (Maintenance & Approvals)</option>
                <option value="GEOLOGIST">GEOLOGIST (Reserves & Datasets)</option>
                <option value="OPERATOR">OPERATOR (Maintenance Logs)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-300 mb-1">
                {adminSetupRequired ? 'Create Passcode (min 6 chars)' : 'Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 px-4 rounded-md bg-slate-900 dark:bg-amber-600 text-white font-medium hover:bg-slate-800 dark:hover:bg-amber-500 disabled:opacity-60"
            >
              {submitting
                ? 'Authenticating...'
                : adminSetupRequired
                ? 'Claim Admin & Start Session'
                : 'Sign In'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
