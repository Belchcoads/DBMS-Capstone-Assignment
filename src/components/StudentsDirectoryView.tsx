import React, { useEffect, useMemo, useState } from 'react';
import { UserPlus, Search, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { apiFetch } from '../api';
import type { Department, StudentRow } from '../types';

interface StudentsDirectoryViewProps {
  token: string;
  isAdmin: boolean;
}

export const StudentsDirectoryView: React.FC<StudentsDirectoryViewProps> = ({ token, isAdmin }) => {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [code, setCode] = useState('STU-2026-011');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [deptId, setDeptId] = useState<number>(1);
  const [programOrTitle, setProgramOrTitle] = useState('B.S. Computer Science');
  const [semester, setSemester] = useState('1');
  const [tuitionAmount, setTuitionAmount] = useState('6400');

  const loadData = async () => {
    setLoading(true);
    try {
      const [stuRes, deptRes] = await Promise.all([
        apiFetch<{ students: StudentRow[] }>('/api/students', { token }),
        apiFetch<{ departments: Department[] }>('/api/departments', { token }),
      ]);
      setStudents(stuRes.students);
      const academicDepts = deptRes.departments.filter((d) => d.dept_code !== 'ADM');
      setDepartments(academicDepts);
      if (academicDepts.length > 0) setDeptId(academicDepts[0].dept_id);
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleAdmitStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await apiFetch('/api/students', {
        method: 'POST',
        token,
        body: {
          code,
          fullName,
          email,
          deptId: Number(deptId),
          programOrTitle,
          semester: Number(semester),
          tuitionAmount: Number(tuitionAmount),
        },
      });
      setBanner({ type: 'success', text: `Admitted ${fullName} (${code}) and issued Fall 2026 tuition invoice.` });
      setShowAdd(false);
      setFullName('');
      setEmail('');
      setCode(`STU-2026-${String(students.length + 2).padStart(3, '0')}`);
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    }
  };

  const handleStatusChange = async (userId: number, status: 'Active' | 'On Leave' | 'Graduated') => {
    try {
      await apiFetch(`/api/students/${userId}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.dept_name.toLowerCase().includes(q) ||
        s.program_or_title.toLowerCase().includes(q)
    );
  }, [students, search]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">Student Directory</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Active academic records, degree programs, enrolled courses, and cumulative GPAs.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="px-4 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Admit Student</span>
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

        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="relative w-full max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student ID, name, or program..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400"
            />
          </div>
          <span className="text-xs text-slate-500 tabular-nums">{filtered.length} students</span>
        </div>

        <div className="mt-4 overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-3">Student ID</th>
                <th className="py-2.5 px-3">Name</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Program</th>
                <th className="py-2.5 px-3 text-right">Sem</th>
                <th className="py-2.5 px-3 text-right">Courses</th>
                <th className="py-2.5 px-3 text-right">GPA</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Loading student records...
                  </td>
                </tr>
              ) : (
                filtered.map((st) => (
                  <tr key={st.user_id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">{st.code}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900">{st.full_name}</div>
                      <div className="text-[11px] text-slate-500">{st.email}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{st.dept_name}</td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{st.program_or_title}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">{st.semester ?? '—'}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">{st.course_count}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-slate-900">
                      {st.gpa !== null ? st.gpa.toFixed(2) : '—'}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {isAdmin ? (
                        <select
                          value={st.status}
                          onChange={(e) =>
                            void handleStatusChange(st.user_id, e.target.value as StudentRow['status'])
                          }
                          aria-label={`Academic status for ${st.full_name}`}
                          className="text-xs font-medium bg-transparent border border-slate-200 rounded px-2 py-1 text-slate-800"
                        >
                          <option value="Active">Active</option>
                          <option value="On Leave">On Leave</option>
                          <option value="Graduated">Graduated</option>
                        </select>
                      ) : (
                        <span className={st.status === 'Active' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                          {st.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900">Admit New Student</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdmitStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Student ID</label>
                  <input required value={code} onChange={(e) => setCode(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Department</label>
                  <select value={deptId} onChange={(e) => setDeptId(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    {departments.map((d) => (
                      <option key={d.dept_id} value={d.dept_id}>
                        {d.dept_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Full Name</label>
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Maya Patel" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">College Email</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="maya.patel@college.edu" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Degree Program</label>
                  <input required value={programOrTitle} onChange={(e) => setProgramOrTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Semester</label>
                  <input type="number" min="1" max="8" required value={semester} onChange={(e) => setSemester(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Initial Semester Tuition ($)</label>
                <input type="number" min="100" required value={tuitionAmount} onChange={(e) => setTuitionAmount(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums" />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg cursor-pointer">
                  Admit Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
