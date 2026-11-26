import React, { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { apiFetch } from '../api';
import type { AuthUser, ClassAttendanceRow, CourseRow, EnrollmentRow } from '../types';

interface GradesAttendanceViewProps {
  token: string;
  user: AuthUser;
  defaultTab?: 'grades' | 'attendance';
}

export const GradesAttendanceView: React.FC<GradesAttendanceViewProps> = ({
  token,
  user,
  defaultTab = 'grades',
}) => {
  const [subTab, setSubTab] = useState<'grades' | 'attendance'>(defaultTab);
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [attendance, setAttendance] = useState<ClassAttendanceRow[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [courseFilter, setCourseFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Grade Edit Modal
  const [gradeTarget, setGradeTarget] = useState<EnrollmentRow | null>(null);
  const [scoreInput, setScoreInput] = useState('');
  const [gradeStatus, setGradeStatus] = useState<'Enrolled' | 'Completed'>('Completed');

  // Attendance Mark Modal
  const [showMarkAtt, setShowMarkAtt] = useState(false);
  const [attCourseId, setAttCourseId] = useState<number>(0);
  const [attStudentId, setAttStudentId] = useState<number>(0);
  const [attDate, setAttDate] = useState('2026-11-24');
  const [attStatus, setAttStatus] = useState<'Present' | 'Late' | 'Absent' | 'Excused'>('Present');
  const [attNotes, setAttNotes] = useState('');

  const canManage = user.role === 'ADMIN' || user.role === 'FACULTY';

  const loadData = async () => {
    setLoading(true);
    try {
      const cq = courseFilter ? `?courseId=${courseFilter}` : '';
      const [enRes, attRes, cRes] = await Promise.all([
        apiFetch<{ enrollments: EnrollmentRow[] }>(`/api/enrollments${cq}`, { token }),
        apiFetch<{ attendance: ClassAttendanceRow[] }>(`/api/attendance${cq}`, { token }),
        apiFetch<{ courses: CourseRow[] }>('/api/courses', { token }),
      ]);
      setEnrollments(enRes.enrollments);
      setAttendance(attRes.attendance);
      const visibleCourses =
        user.role === 'FACULTY' ? cRes.courses.filter((c) => c.faculty_id === user.userId) : cRes.courses;
      setCourses(visibleCourses);
      if (visibleCourses.length > 0 && !attCourseId) {
        setAttCourseId(visibleCourses[0].course_id);
      }
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [courseFilter, token]);

  useEffect(() => {
    setSubTab(defaultTab);
  }, [defaultTab]);

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeTarget) return;
    setBanner(null);
    try {
      const res = await apiFetch<{ letterGrade: string; score: number }>(`/api/enrollments/${gradeTarget.enrollment_id}/grade`, {
        method: 'PATCH',
        token,
        body: { score: Number(scoreInput), status: gradeStatus },
      });
      setBanner({
        type: 'success',
        text: `Updated ${gradeTarget.student_name} (${gradeTarget.course_code}): ${res.score}% (${res.letterGrade}).`,
      });
      setGradeTarget(null);
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    }
  };

  const handleDropCourse = async (enrollmentId: number) => {
    setBanner(null);
    try {
      await apiFetch(`/api/enrollments/${enrollmentId}`, { method: 'DELETE', token });
      setBanner({ type: 'success', text: 'Course dropped from active enrollments.' });
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    }
  };

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await apiFetch('/api/attendance', {
        method: 'POST',
        token,
        body: {
          courseId: Number(attCourseId),
          studentId: Number(attStudentId),
          sessionDate: attDate,
          status: attStatus,
          notes: attNotes || null,
        },
      });
      setBanner({ type: 'success', text: `Attendance saved for ${attDate}.` });
      setShowMarkAtt(false);
      setAttNotes('');
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    }
  };

  const rosterForAttCourse = enrollments.filter(
    (e) => e.course_id === attCourseId && e.status !== 'Dropped'
  );

  useEffect(() => {
    if (rosterForAttCourse.length > 0 && !rosterForAttCourse.some((r) => r.student_id === attStudentId)) {
      setAttStudentId(rosterForAttCourse[0].student_id);
    }
  }, [attCourseId, enrollments]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setSubTab('grades')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'grades' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {user.role === 'STUDENT' ? 'My Courses & Grades' : 'Enrollments & Gradebook'}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('attendance')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'attendance' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {user.role === 'STUDENT' ? 'My Class Attendance' : 'Class Attendance'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter by course"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.course_id} value={String(c.course_id)}>
                  {c.course_code} · {c.title}
                </option>
              ))}
            </select>

            {subTab === 'attendance' && canManage && (
              <button
                type="button"
                onClick={() => setShowMarkAtt(true)}
                className="px-4 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                <span>Mark Attendance</span>
              </button>
            )}
          </div>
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

        {subTab === 'grades' ? (
          <div className="mt-5 overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-3">Course</th>
                  {user.role !== 'STUDENT' && <th className="py-2.5 px-3">Student</th>}
                  <th className="py-2.5 px-3">Instructor</th>
                  <th className="py-2.5 px-3 text-right">Credits</th>
                  <th className="py-2.5 px-3 text-right">Score</th>
                  <th className="py-2.5 px-3 text-right">Grade</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      Loading enrollments...
                    </td>
                  </tr>
                ) : (
                  enrollments.map((en) => (
                    <tr key={en.enrollment_id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-mono font-semibold text-slate-800 mr-1.5">{en.course_code}</span>
                        <span className="text-slate-700">{en.course_title}</span>
                      </td>
                      {user.role !== 'STUDENT' && (
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-mono text-slate-500 mr-1.5">{en.student_code}</span>
                          <span className="font-medium text-slate-900">{en.student_name}</span>
                        </td>
                      )}
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{en.faculty_name}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">{en.credits}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-800">
                        {en.score !== null ? `${en.score}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                        {en.letter_grade || '—'}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={
                            en.status === 'Completed'
                              ? 'text-emerald-700 font-medium'
                              : en.status === 'Dropped'
                                ? 'text-slate-400 font-medium'
                                : 'text-sky-700 font-medium'
                          }
                        >
                          {en.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {canManage && en.status !== 'Dropped' && (
                          <button
                            type="button"
                            onClick={() => {
                              setGradeTarget(en);
                              setScoreInput(en.score !== null ? String(en.score) : '88');
                              setGradeStatus(en.status === 'Completed' ? 'Completed' : 'Enrolled');
                            }}
                            className="px-2.5 py-1 text-xs font-medium border border-slate-200 hover:bg-slate-100 rounded-md text-slate-700 cursor-pointer"
                          >
                            Enter Grade
                          </button>
                        )}
                        {user.role === 'STUDENT' && en.status === 'Enrolled' && (
                          <button
                            type="button"
                            onClick={() => void handleDropCourse(en.enrollment_id)}
                            className="px-2.5 py-1 text-xs font-medium border border-rose-200 hover:bg-rose-50 rounded-md text-rose-700 cursor-pointer"
                          >
                            Drop
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Course</th>
                  {user.role !== 'STUDENT' && <th className="py-2.5 px-3">Student</th>}
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {attendance.map((a) => (
                  <tr key={a.attendance_id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">{a.session_date}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-mono font-semibold text-slate-800 mr-1.5">{a.course_code}</span>
                      <span className="text-slate-700">{a.course_title}</span>
                    </td>
                    {user.role !== 'STUDENT' && (
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-mono text-slate-500 mr-1.5">{a.student_code}</span>
                        <span className="font-medium text-slate-900">{a.student_name}</span>
                      </td>
                    )}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={
                          a.status === 'Present'
                            ? 'text-emerald-700 font-medium'
                            : a.status === 'Late'
                              ? 'text-amber-700 font-medium'
                              : a.status === 'Absent'
                                ? 'text-rose-700 font-medium'
                                : 'text-slate-600 font-medium'
                        }
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">{a.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Enter Grade Modal */}
      {gradeTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-slate-900">Submit Grade</h3>
              <button type="button" onClick={() => setGradeTarget(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              {gradeTarget.student_name} · {gradeTarget.course_code}
            </p>
            <form onSubmit={handleSaveGrade} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Numeric Score (0–100)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  required
                  value={scoreInput}
                  onChange={(e) => setScoreInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Enrollment Status</label>
                <select
                  value={gradeStatus}
                  onChange={(e) => setGradeStatus(e.target.value as 'Enrolled' | 'Completed')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Enrolled">Enrolled (In Progress)</option>
                  <option value="Completed">Completed (Final Grade)</option>
                </select>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setGradeTarget(null)} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg cursor-pointer">
                  Save Grade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mark Attendance Modal */}
      {showMarkAtt && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-slate-900">Record Class Attendance</h3>
              <button type="button" onClick={() => setShowMarkAtt(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleMarkAttendance} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Course</label>
                <select
                  value={attCourseId}
                  onChange={(e) => setAttCourseId(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.course_id} value={c.course_id}>
                      {c.course_code} · {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Enrolled Student</label>
                <select
                  value={attStudentId}
                  onChange={(e) => setAttStudentId(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {rosterForAttCourse.map((r) => (
                    <option key={r.student_id} value={r.student_id}>
                      {r.student_code} · {r.student_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Session Date</label>
                  <input type="date" required value={attDate} onChange={(e) => setAttDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={attStatus}
                    onChange={(e) => setAttStatus(e.target.value as typeof attStatus)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Present">Present</option>
                    <option value="Late">Late</option>
                    <option value="Absent">Absent</option>
                    <option value="Excused">Excused</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Notes</label>
                <input value={attNotes} onChange={(e) => setAttNotes(e.target.value)} placeholder="Optional session remark" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setShowMarkAtt(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={rosterForAttCourse.length === 0} className="px-4 py-2 bg-slate-900 text-white rounded-lg cursor-pointer disabled:opacity-50">
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
