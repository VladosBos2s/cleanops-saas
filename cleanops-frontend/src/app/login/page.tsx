'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  apiRequest,
  AuthUser,
  getDashboardPath,
  getStoredUser,
  getToken,
  LoginResponse,
  saveSession,
} from '@/lib/api';
import BrandLogo from '../components/BrandLogo';
import StaffAvatar from '../components/StaffAvatar';

type Mode = 'login' | 'setup-password' | 'register-org';

export default function LoginPortalPage() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [setupUserName, setSetupUserName] = useState('');

  // Multi-tenant organization registration fields
  const [organizationName, setOrganizationName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [currency, setCurrency] = useState('USD');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (token && user) {
      router.replace(getDashboardPath(user.role));
    }
  }, [router]);

  function applyDemoAccount(demoEmail: string, demoPassword: string) {
    setError(null);
    setInfo(null);
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setConfirmPassword('');
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      const data = await apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password: password || undefined,
        }),
      });

      if (data.requiresPasswordSetup) {
        setSetupUserName(data.name || email.trim());
        setPassword('');
        setConfirmPassword('');
        setMode('setup-password');
        setInfo('First-time sign-in detected. Create your personal password to activate access.');
        return;
      }

      if (data.token && data.user) {
        saveSession(data.token, data.user);
        router.replace(getDashboardPath(data.user.role));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleSetupPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 4) {
      setError('Password must be at least 4 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser }>('/auth/setup-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      saveSession(data.token, data.user);
      router.replace(getDashboardPath(data.user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set password');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterOrgSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await apiRequest<{ token: string; user: AuthUser }>('/auth/register-org', {
        method: 'POST',
        body: JSON.stringify({
          organizationName: organizationName.trim(),
          adminName: adminName.trim(),
          email: email.trim(),
          password,
          currency,
        }),
      });

      saveSession(data.token, data.user);
      router.replace(getDashboardPath(data.user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register company');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-zinc-100 console-grid-bg flex flex-col justify-between px-4 sm:px-6 py-8">
      {/* Top Return Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-100 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Public Storefront</span>
        </Link>
        <span className="font-mono text-[11px] text-zinc-500">
          MULTI-TENANT ISOLATED · JWT RBAC
        </span>
      </div>

      {/* Main Split Console */}
      <div className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left: Operational Context & Real Staff Demo Switcher */}
        <div className="lg:col-span-6 space-y-6">
          <BrandLogo variant="dark" title="CleanOps" subtitle="Operations OS" />

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-100 leading-tight">
              Dispatch, margin control & field checklists in one workspace.
            </h1>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Sign in as an operations coordinator to schedule conflict-checked jobs and track net
              margins, or open the mobile cleaner view to complete room-by-room inspections.
            </p>
          </div>

          {/* Interactive Demo Roster with Real Portraits */}
          <div className="bg-[#121417] border border-zinc-800/90 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                1-Click Sandbox Credentials
              </span>
              <span className="font-mono text-[10px] text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                SparklePro Tenant
              </span>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => applyDemoAccount('admin@cleanops.io', 'admin123')}
                className={`w-full flex items-center justify-between p-3 rounded-lg border text-left transition cursor-pointer ${
                  email === 'admin@cleanops.io'
                    ? 'bg-zinc-800/80 border-zinc-600'
                    : 'bg-[#0B0C0E] hover:bg-zinc-900 border-zinc-800/90'
                }`}
              >
                <div className="flex items-center gap-3">
                  <StaffAvatar name="Elena Rostova" email="admin@cleanops.io" size="sm" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-100">Elena Rostova</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[10px]">
                        ADMIN
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500 mt-0.5">
                      admin@cleanops.io · pass: admin123
                    </div>
                  </div>
                </div>
                <ShieldCheck className="w-4 h-4 text-zinc-500 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => applyDemoAccount('maria@cleanops.io', '1234')}
                className={`w-full flex items-center justify-between p-3 rounded-lg border text-left transition cursor-pointer ${
                  email === 'maria@cleanops.io'
                    ? 'bg-zinc-800/80 border-zinc-600'
                    : 'bg-[#0B0C0E] hover:bg-zinc-900 border-zinc-800/90'
                }`}
              >
                <div className="flex items-center gap-3">
                  <StaffAvatar name="Maria Kowalska" email="maria@cleanops.io" size="sm" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-100">Maria Kowalska</span>
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 font-mono text-[10px]">
                        CLEANER · 55%
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500 mt-0.5">
                      maria@cleanops.io · pass: 1234
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => applyDemoAccount('newbie@cleanops.io', '')}
                className={`w-full flex items-center justify-between p-3 rounded-lg border text-left transition cursor-pointer ${
                  email === 'newbie@cleanops.io'
                    ? 'bg-zinc-800/80 border-zinc-600'
                    : 'bg-[#0B0C0E] hover:bg-zinc-900 border-zinc-800/90'
                }`}
              >
                <div className="flex items-center gap-3">
                  <StaffAvatar name="David Miller" email="david@cleanops.io" size="sm" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-100">First-Login Flow</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono text-[10px]">
                        PASSWORDLESS ONBOARD
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500 mt-0.5">
                      newbie@cleanops.io · sets password on 1st sign-in
                    </div>
                  </div>
                </div>
                <KeyRound className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Authentication Card */}
        <div className="lg:col-span-6">
          <div className="bg-[#121417] border border-zinc-800 rounded-xl p-6 sm:p-8 shadow-2xl">
            {mode !== 'setup-password' && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0B0C0E] border border-zinc-800/90 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setInfo(null);
                  }}
                  className={`py-2 px-3 rounded-md text-xs font-medium transition cursor-pointer ${
                    mode === 'login'
                      ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-2xs'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Workspace Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register-org');
                    setError(null);
                    setInfo(null);
                  }}
                  className={`py-2 px-3 rounded-md text-xs font-medium transition cursor-pointer ${
                    mode === 'register-org'
                      ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-2xs'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  New Organization
                </button>
              </div>
            )}

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs">
                {error}
              </div>
            )}

            {info && (
              <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs">
                {info}
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Work Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@cleanops.io"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-zinc-300">Password</label>
                    <span className="text-[11px] text-zinc-500">
                      Leave blank for 1st-time cleaner setup
                    </span>
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <span>{loading ? 'Authenticating...' : 'Enter Operations Workspace'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {mode === 'setup-password' && (
              <form onSubmit={handleSetupPasswordSubmit} className="space-y-4">
                <div className="flex items-center gap-2.5 text-zinc-100 mb-1">
                  <Lock className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-base font-semibold">Activate Staff Credentials</h2>
                </div>
                <p className="text-xs text-zinc-400">
                  Account: <span className="text-zinc-200 font-medium">{setupUserName}</span> (
                  <span className="font-mono">{email}</span>)
                </p>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Create Password (min 4 chars)
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setPassword('');
                      setConfirmPassword('');
                      setInfo(null);
                      setError(null);
                    }}
                    className="px-4 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-sm transition cursor-pointer"
                  >
                    {loading ? 'Saving...' : 'Save Password & Continue'}
                  </button>
                </div>
              </form>
            )}

            {mode === 'register-org' && (
              <form onSubmit={handleRegisterOrgSubmit} className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <span>Provisions an isolated tenant database scope</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Company Name
                    </label>
                    <input
                      type="text"
                      required
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="NordicCare Cleaning"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="PLN">PLN (zł)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Owner / Lead Dispatcher Name
                  </label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@nordiccare.io"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-sm transition cursor-pointer"
                >
                  {loading ? 'Provisioning...' : 'Create Organization Workspace'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Console Footer */}
      <div className="max-w-5xl w-full mx-auto text-[11px] text-zinc-600 flex flex-wrap items-center justify-between gap-2">
        <span>CleanOps Multi-Tenant SaaS · PostgreSQL + Prisma RBAC</span>
        <span className="font-mono">STATUS: OPERATIONAL</span>
      </div>
    </div>
  );
}
