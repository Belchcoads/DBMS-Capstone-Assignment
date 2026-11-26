import React, { useEffect, useState } from 'react';
import { apiFetch, formatCurrency } from '../api';
import type { AuthUser } from '../types';

interface AcademicOverviewViewProps {
  token: string;
  user: AuthUser;
}

interface DeptSummaryRow {
  dept_code: string;
  dept_name: string;
  building: string;
  student_count: number;
  course_count: number;
}

export const AcademicOverviewView: React.FC<AcademicOverviewViewProps> = ({ token, user }) => {
  const [stats, setStats] = useState<Record<string, number | null>>({});
  const [deptSummary, setDeptSummary] = useState<DeptSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ stats: Record<string, number | null>; departmentSummary?: DeptSummaryRow[] }>('/api/overview', { token })
      .then((res) => {
        setStats(res.stats || {});
        setDeptSummary(res.departmentSummary || []);
      })
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
        Loading campus overview...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {user.role === 'ADMIN' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Active Students</p>
              <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
                {stats.total_students ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Across 4 departments</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Courses &amp; Faculty</p>
              <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
                {stats.total_courses ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.total_faculty ?? 0} faculty · {stats.total_enrollments ?? 0} seats filled
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Tuition Collected</p>
              <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
                {formatCurrency(stats.tuition_collected)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Of {formatCurrency(stats.tuition_billed)} billed
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Class Attendance Rate</p>
              <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
                {stats.attendance_rate !== null ? `${stats.attendance_rate}%` : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Fall 2026 term average</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
              Academic Departments Summary
            </h2>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3">Campus Building</th>
                    <th className="py-2.5 px-3 text-right">Students</th>
                    <th className="py-2.5 px-3 text-right">Courses Offered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {deptSummary.map((d) => (
                    <tr key={d.dept_code} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono text-slate-600">{d.dept_code}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{d.dept_name}</td>
                      <td className="py-2.5 px-3 text-slate-600">{d.building}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-800">{d.student_count}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-800">{d.course_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {user.role === 'FACULTY' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Assigned Courses</p>
            <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
              {stats.assigned_courses ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">Fall 2026 schedule</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Students in My Classes</p>
            <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
              {stats.enrolled_students ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">Active enrollments</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Pending Grade Submissions</p>
            <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
              {stats.pending_grades ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">Awaiting final score</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Course Attendance Rate</p>
            <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
              {stats.attendance_rate !== null ? `${stats.attendance_rate}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">Across assigned sections</p>
          </div>
        </div>
      )}

      {user.role === 'STUDENT' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Enrolled Courses</p>
            <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
              {stats.enrolled_courses ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">{stats.total_credits ?? 0} total credits</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Cumulative GPA</p>
            <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
              {stats.gpa !== null && stats.gpa !== undefined ? stats.gpa.toFixed(2) : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">4.00 grading scale</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">My Attendance</p>
            <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
              {stats.attendance_rate !== null ? `${stats.attendance_rate}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">Fall 2026 classes</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Tuition Balance Due</p>
            <p className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
              {formatCurrency(stats.balance_due)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{user.programOrTitle}</p>
          </div>
        </div>
      )}
    </div>
  );
};
