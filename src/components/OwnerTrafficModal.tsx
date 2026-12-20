import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BarChart3,
  Lock,
  LogOut,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { COMPUTER_PARTS, PARTS_BY_ID, PartId } from '../data/computerParts';
import {
  isVerifiedOwner,
  OWNER_EMAIL,
  signInOwnerWithGoogle,
  signOutOwner,
} from '../lib/firebase';
import {
  clearRecentTrafficLogs,
  fetchTrafficStats,
  PublicSiteConfig,
  savePublicSiteConfig,
  TrafficStats,
} from '../lib/trafficService';

interface OwnerTrafficModalProps {
  open: boolean;
  onClose: () => void;
  authReady: boolean;
  user: User | null;
  siteConfig: PublicSiteConfig;
  onSiteConfigUpdated: (next: PublicSiteConfig) => void;
}

export const OwnerTrafficModal: React.FC<OwnerTrafficModalProps> = ({
  open,
  onClose,
  authReady,
  user,
  siteConfig,
  onSiteConfigUpdated,
}) => {
  const [stats, setStats] = useState<TrafficStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState(siteConfig.announcement);
  const [featuredPart, setFeaturedPart] = useState<PartId>(siteConfig.featuredPart);
  const [savingConfig, setSavingConfig] = useState(false);
  const [clearingLogs, setClearingLogs] = useState(false);

  const ownerAllowed = isVerifiedOwner(user);

  useEffect(() => {
    setAnnouncement(siteConfig.announcement);
    setFeaturedPart(siteConfig.featuredPart);
  }, [siteConfig]);

  const loadStats = useCallback(async () => {
    if (!ownerAllowed) return;
    setLoadingStats(true);
    setAuthError(null);
    try {
      const data = await fetchTrafficStats();
      setStats(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load traffic statistics.');
    } finally {
      setLoadingStats(false);
    }
  }, [ownerAllowed]);

  useEffect(() => {
    if (open && authReady && ownerAllowed) {
      void loadStats();
    }
  }, [open, authReady, ownerAllowed, loadStats]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInOwnerWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      if (msg.includes('auth/popup-blocked')) {
        setAuthError(
          'Your browser blocked the Google sign-in popup. Please allow popups for this site or open the app in a standalone tab, then try again.'
        );
      } else {
        setAuthError(msg);
      }
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setActionMessage(null);
    setAuthError(null);
    try {
      const next: PublicSiteConfig = {
        announcement: announcement.trim().slice(0, 180),
        featuredPart,
      };
      await savePublicSiteConfig(next);
      onSiteConfigUpdated(next);
      setActionMessage('Site settings saved.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleClearLogs = async () => {
    setClearingLogs(true);
    setActionMessage(null);
    setAuthError(null);
    try {
      const deleted = await clearRecentTrafficLogs();
      setActionMessage(`Cleared ${deleted} recent traffic entries.`);
      await loadStats();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to clear logs.');
    } finally {
      setClearingLogs(false);
    }
  };

  const maxDaily = stats
    ? Math.max(1, ...stats.dailyTraffic.map((d) => d.visits + d.views))
    : 1;
  const maxPartViews = stats
    ? Math.max(1, ...stats.topParts.map((p) => p.views))
    : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05080f]/92 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Owner Traffic and Site Settings"
    >
      <div className="w-full max-w-[920px] max-h-[88vh] rounded-2xl border border-slate-700/80 bg-[#0b0f17] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-[#0e1420] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-sky-400">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-white truncate">
                Owner Traffic &amp; Controls
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Restricted strictly to {OWNER_EMAIL}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => void signOutOwner()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
              aria-label="Close owner traffic modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {!authReady ? (
            <p className="text-sm text-slate-300">Checking authentication status...</p>
          ) : !user ? (
            <div className="max-w-md mx-auto py-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-sky-400">
                <Lock className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-semibold text-white">
                Owner Sign-In Required
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Public visitors can explore all 3D computer diagrams freely, while visitor counts,
                traffic analytics, and site updates are locked exclusively to{' '}
                <strong className="text-white">{OWNER_EMAIL}</strong>.
              </p>
              {authError && (
                <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-900/60 rounded-lg p-2.5">
                  {authError}
                </p>
              )}
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : !ownerAllowed ? (
            <div className="max-w-md mx-auto py-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-rose-950/50 border border-rose-900/60 flex items-center justify-center mx-auto text-rose-400">
                <ShieldAlert className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-semibold text-white">
                Access Denied
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                You are signed in as <strong className="text-white">{user.email}</strong>. Only{' '}
                <strong className="text-sky-300">{OWNER_EMAIL}</strong> is authorized to view
                traffic statistics or modify site settings.
              </p>
              <button
                type="button"
                onClick={() => void signOutOwner()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Switch Google Account</span>
              </button>
            </div>
          ) : (
            <>
              {/* Verified Owner Header Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="text-xs text-slate-300">
                  Signed in as <strong className="text-emerald-400">{user.email}</strong>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadStats()}
                    disabled={loadingStats}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingStats ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Refresh Traffic</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleClearLogs()}
                    disabled={clearingLogs}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-900/70 bg-rose-950/30 hover:bg-rose-950/60 text-xs font-medium text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{clearingLogs ? 'Clearing...' : 'Clear Recent Logs'}</span>
                  </button>
                </div>
              </div>

              {authError && (
                <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-900/70 rounded-lg p-3">
                  {authError}
                </div>
              )}

              {actionMessage && (
                <div className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-900/70 rounded-lg p-3">
                  {actionMessage}
                </div>
              )}

              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-800 bg-[#0f1521] p-4">
                  <div className="text-xs text-slate-400">Total Website Visits</div>
                  <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
                    {stats ? stats.totalVisits.toLocaleString() : '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0f1521] p-4">
                  <div className="text-xs text-slate-400">Unique Sessions (Recent)</div>
                  <div className="font-mono text-2xl font-bold text-sky-400 tabular-nums mt-1">
                    {stats ? stats.uniqueSessionsRecent.toLocaleString() : '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0f1521] p-4">
                  <div className="text-xs text-slate-400">3D Part Views (PC)</div>
                  <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums mt-1">
                    {stats ? stats.totalPartViews.toLocaleString() : '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0f1521] p-4">
                  <div className="text-xs text-slate-400">Separate 3D Views</div>
                  <div className="font-mono text-2xl font-bold text-amber-400 tabular-nums mt-1">
                    {stats ? stats.totalSoloViews.toLocaleString() : '—'}
                  </div>
                </div>
              </div>

              {/* Daily Traffic & Most Viewed Parts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-xl border border-slate-800 bg-[#0f1521] p-5 space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    Daily Traffic (Recent Days)
                  </h3>
                  {!stats || stats.dailyTraffic.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No recent visit events recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {stats.dailyTraffic.map((row) => {
                        const pct = Math.round(((row.visits + row.views) / maxDaily) * 100);
                        return (
                          <div key={row.day} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono text-slate-200 tabular-nums">
                                {row.day}
                              </span>
                              <span className="font-mono text-slate-400 tabular-nums">
                                {row.visits} visits · {row.views} part views
                              </span>
                            </div>
                            <div className="h-2 rounded-sm bg-slate-900 overflow-hidden">
                              <div
                                className="h-full bg-sky-500 rounded-sm"
                                style={{ width: `${Math.max(6, pct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0f1521] p-5 space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    Most Viewed 3D Computer Parts
                  </h3>
                  {!stats || stats.topParts.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No component inspections recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {stats.topParts.slice(0, 6).map((item) => {
                        const partInfo = PARTS_BY_ID[item.partId];
                        const pct = Math.round((item.views / maxPartViews) * 100);
                        return (
                          <div key={item.partId} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-200">
                                {partInfo?.shortName ?? item.partId}
                              </span>
                              <span className="font-mono text-slate-400 tabular-nums">
                                {item.views} views
                              </span>
                            </div>
                            <div className="h-2 rounded-sm bg-slate-900 overflow-hidden">
                              <div
                                className="h-full rounded-sm"
                                style={{
                                  width: `${Math.max(8, pct)}%`,
                                  backgroundColor: partInfo?.accentHex ?? '#38BDF8',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Owner-Only Site Announcement & Default Part Controls */}
              <form
                onSubmit={(e) => void handleSaveSettings(e)}
                className="rounded-xl border border-slate-800 bg-[#0f1521] p-5 space-y-4"
              >
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    Owner Site Settings (Only You Can Change)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Publish a short educational note or set the default starting 3D component for
                    visitors.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label
                      htmlFor="owner-announcement"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Public Educational Notice (max 180 chars)
                    </label>
                    <input
                      id="owner-announcement"
                      type="text"
                      maxLength={180}
                      value={announcement}
                      onChange={(e) => setAnnouncement(e.target.value)}
                      placeholder="e.g., Welcome students! Click CPU Cutaway to inspect the silicon cores."
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="owner-featured-part"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Default Starting 3D Focus
                    </label>
                    <select
                      id="owner-featured-part"
                      value={featuredPart}
                      onChange={(e) => setFeaturedPart(e.target.value as PartId)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    >
                      {COMPUTER_PARTS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingConfig}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingConfig ? 'Saving...' : 'Save Owner Settings'}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
