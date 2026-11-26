import React, { useEffect, useState } from 'react';
import { Receipt, CreditCard, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { apiFetch, formatCurrency } from '../api';
import type { AuthUser, FeeInvoiceRow, StudentRow } from '../types';

interface TuitionFeesViewProps {
  token: string;
  user: AuthUser;
}

export const TuitionFeesView: React.FC<TuitionFeesViewProps> = ({ token, user }) => {
  const [invoices, setInvoices] = useState<FeeInvoiceRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [showCreateInvoice, setShowCreateInvoice] = useState(false);
  const [invStudentId, setInvStudentId] = useState<number>(0);
  const [termLabel, setTermLabel] = useState('Fall 2026');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('450');
  const [dueDate, setDueDate] = useState('2026-12-15');

  const [payTarget, setPayTarget] = useState<FeeInvoiceRow | null>(null);
  const [payAmount, setPayAmount] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const feeRes = await apiFetch<{ invoices: FeeInvoiceRow[] }>('/api/fees', { token });
      setInvoices(feeRes.invoices);

      if (user.role === 'ADMIN') {
        const sRes = await apiFetch<{ students: StudentRow[] }>('/api/students', { token });
        setStudents(sRes.students);
        if (sRes.students.length > 0 && !invStudentId) {
          setInvStudentId(sRes.students[0].user_id);
        }
      }
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [token]);

  const handleIssueInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await apiFetch('/api/fees', {
        method: 'POST',
        token,
        body: {
          studentId: Number(invStudentId),
          termLabel,
          description,
          amount: Number(amount),
          dueDate,
        },
      });
      setBanner({ type: 'success', text: `Issued fee invoice "${description}".` });
      setShowCreateInvoice(false);
      setDescription('');
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setBanner(null);
    try {
      const res = await apiFetch<{ paidAmount: number; status: string }>(`/api/fees/${payTarget.invoice_id}/pay`, {
        method: 'POST',
        token,
        body: { payAmount: Number(payAmount) },
      });
      setBanner({
        type: 'success',
        text: `Payment recorded for invoice #${payTarget.invoice_id}. Status: ${res.status}.`,
      });
      setPayTarget(null);
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              {user.role === 'STUDENT' ? 'My Tuition & Fee Invoices' : 'Tuition & Campus Fee Ledger'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track semester tuition bills, lab fees, partial payments, and clearance status.
            </p>
          </div>
          {user.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => setShowCreateInvoice(true)}
              className="px-4 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Issue Invoice</span>
            </button>
          )}
        </div>

        {banner && (
          <div
            className={`mt-4 p-3 rounded-lg border text-xs flex items-center gap-2 ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{banner.text}</span>
          </div>
        )}

        <div className="mt-5 overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-3">Invoice</th>
                {user.role === 'ADMIN' && <th className="py-2.5 px-3">Student</th>}
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3">Due Date</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3 text-right">Paid</th>
                <th className="py-2.5 px-3 text-right">Balance</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    Loading fee invoices...
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const balance = Math.max(0, inv.amount - inv.paid_amount);
                  return (
                    <tr key={inv.invoice_id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                        #{inv.invoice_id} · {inv.term_label}
                      </td>
                      {user.role === 'ADMIN' && (
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-mono text-slate-500 mr-1.5">{inv.student_code}</span>
                          <span className="font-medium text-slate-900">{inv.student_name}</span>
                        </td>
                      )}
                      <td className="py-2.5 px-3 text-slate-700">{inv.description}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">{inv.due_date}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-800">{formatCurrency(inv.amount)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-600">{formatCurrency(inv.paid_amount)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-slate-900">
                        {formatCurrency(balance)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={
                            inv.status === 'Paid'
                              ? 'text-emerald-700 font-medium'
                              : inv.status === 'Partial'
                                ? 'text-sky-700 font-medium'
                                : 'text-amber-700 font-medium'
                          }
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {balance > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              setPayTarget(inv);
                              setPayAmount(String(balance));
                            }}
                            className="px-3 py-1 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-md inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CreditCard className="w-3 h-3" />
                            <span>{user.role === 'STUDENT' ? 'Pay Now' : 'Record Payment'}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400">Cleared</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Issue Invoice Modal */}
      {showCreateInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900">Issue Student Fee Invoice</h3>
              <button type="button" onClick={() => setShowCreateInvoice(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleIssueInvoice} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Student</label>
                <select
                  value={invStudentId}
                  onChange={(e) => setInvStudentId(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {students.map((s) => (
                    <option key={s.user_id} value={s.user_id}>
                      {s.code} · {s.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Term</label>
                  <input required value={termLabel} onChange={(e) => setTermLabel(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Due Date</label>
                  <input type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Description</label>
                <input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Winter Lab & Exam Registration" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Amount ($)</label>
                <input type="number" step="0.01" min="1" required value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums" />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateInvoice(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg cursor-pointer">
                  Issue Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-slate-900">Record Fee Payment</h3>
              <button type="button" onClick={() => setPayTarget(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Invoice #{payTarget.invoice_id} · {payTarget.description}
            </p>
            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={payTarget.amount - payTarget.paid_amount}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setPayTarget(null)} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg cursor-pointer">
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
