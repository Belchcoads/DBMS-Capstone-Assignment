import React, { useEffect, useState } from 'react';
import { Lock, ArrowRight, GraduationCap } from 'lucide-react';
import { apiFetch } from '../api';
import type { AuthUser, DemoAccount } from '../types';

interface LoginViewProps {
  onLoginSuccess: (token: string, user: AuthUser) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('dean.vance@college.edu');
  const [password, setPassword] = useState('Admin#2026');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ accounts: DemoAccount[] }>('/api/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => {});
  }, []);

  const submitLogin = async (targetEmail: string, targetPass: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: { email: targetEmail, password: targetPass },
      });
      onLoginSuccess(res.token, res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            CampusCore
          </span>
          <div className="hidden sm:flex items-center gap-4 text-xs text-slate-500">
            <span>Students &amp; Admissions</span>
            <span aria-hidden="true">·</span>
            <span>Courses &amp; Grading</span>
            <span aria-hidden="true">·</span>
            <span>Attendance &amp; Tuition</span>
          </div>
          <span className="text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
            Fall 2026 Term
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-3">
                Academic &amp; Campus Operations
              </p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 mb-4 text-balance">
                Unified College Management Portal
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed mb-8">
                Manage student admissions, course catalogs, faculty rosters, class attendance, gradebooks,
                and semester tuition invoices from one connected academic workspace.
              </p>

              <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <span className="text-sm font-medium text-slate-900">Registrar &amp; Admin</span>
                  <span className="text-xs text-slate-500 text-right">
                    Admit students, open courses, issue &amp; collect fees
                  </span>
                </div>
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <span className="text-sm font-medium text-slate-900">Faculty</span>
                  <span className="text-xs text-slate-500 text-right">
                    Manage assigned rosters, mark attendance, submit grades
                  </span>
                </div>
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <span className="text-sm font-medium text-slate-900">Student Self-Service</span>
                  <span className="text-xs text-slate-500 text-right">
                    Register for courses, track GPA &amp; attendance, pay tuition
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 flex items-center gap-3 text-xs text-slate-500">
              <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
              <span>4 academic departments · 8 active courses · Fall 2026 semester</span>
            </div>
          </section>

          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-slate-900 mb-1">
                <Lock className="w-4 h-4 text-slate-700" />
                <h2 className="font-display text-xl font-semibold">Campus Portal Sign In</h2>
              </div>
              <p className="text-xs text-slate-500 mb-6">
                Sign in with your college email or select one of the role accounts below.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                    College Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                    placeholder="name@college.edu"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                    placeholder="Enter password"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{loading ? 'Signing In...' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-700">Demo Portal Accounts</span>
                <span className="text-xs text-slate-400">Click to sign in</span>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.code}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.demoPasscode);
                      void submitLogin(acc.email, acc.demoPasscode);
                    }}
                    className="w-full px-3.5 py-2.5 text-left bg-white hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {acc.fullName}
                        <span className="font-normal text-slate-400 mx-1.5">·</span>
                        <span
                          className={
                            acc.role === 'ADMIN'
                              ? 'text-emerald-700 font-medium'
                              : acc.role === 'FACULTY'
                                ? 'text-sky-700 font-medium'
                                : 'text-slate-600 font-medium'
                          }
                        >
                          {acc.label}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 font-mono truncate">
                        {acc.email} / {acc.demoPasscode}
                      </div>
                    </div>
                    <span className="text-xs font-medium text-slate-700 shrink-0 whitespace-nowrap">
                      Sign in
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between text-xs text-slate-500">
          <span>CampusCore College Portal</span>
          <div className="flex items-center gap-4">
            <a
              href="/CampusCore_5_Phase_Project_Report.docx"
              download="CampusCore_5_Phase_Project_Report.docx"
              className="text-slate-700 hover:text-slate-900 underline underline-offset-2 font-medium"
            >
              5-Phase Report (.docx)
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/campuscore-source.zip"
              download="campuscore-source.zip"
              className="text-slate-700 hover:text-slate-900 underline underline-offset-2 font-medium"
            >
              Download Source (.zip)
            </a>
            <span aria-hidden="true">·</span>
            <span>Academic Year 2026–2027</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
