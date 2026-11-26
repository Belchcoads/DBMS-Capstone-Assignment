import React, { useEffect, useState } from 'react';
import { BookPlus, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { apiFetch } from '../api';
import type { AuthUser, CourseRow, Department, FacultyRow, StudentRow } from '../types';

interface CoursesCatalogViewProps {
  token: string;
  user: AuthUser;
}

export const CoursesCatalogView: React.FC<CoursesCatalogViewProps> = ({ token, user }) => {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [faculty, setFaculty] = useState<FacultyRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [showCreateCourse, setShowCreateCourse] = useState(false);
  const [courseCode, setCourseCode] = useState('CS-440');
  const [title, setTitle] = useState('');
  const [deptId, setDeptId] = useState<number>(1);
  const [facultyId, setFacultyId] = useState<number>(2);
  const [credits, setCredits] = useState('3');
  const [schedule, setSchedule] = useState('Mon / Wed 15:00–16:30');
  const [room, setRoom] = useState('TH-208');
  const [maxCapacity, setMaxCapacity] = useState('35');

  const [enrollModalCourse, setEnrollModalCourse] = useState<CourseRow | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<number>(0);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, dRes, fRes] = await Promise.all([
        apiFetch<{ courses: CourseRow[] }>('/api/courses', { token }),
        apiFetch<{ departments: Department[] }>('/api/departments', { token }),
        apiFetch<{ faculty: FacultyRow[] }>('/api/faculty', { token }),
      ]);
      setCourses(cRes.courses);
      const academicDepts = dRes.departments.filter((d) => d.dept_code !== 'ADM');
      setDepartments(academicDepts);
      if (academicDepts.length > 0) setDeptId(academicDepts[0].dept_id);
      setFaculty(fRes.faculty);
      if (fRes.faculty.length > 0) setFacultyId(fRes.faculty[0].user_id);

      if (user.role === 'ADMIN') {
        const sRes = await apiFetch<{ students: StudentRow[] }>('/api/students', { token });
        setStudents(sRes.students);
        if (sRes.students.length > 0) setSelectedStudentId(sRes.students[0].user_id);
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

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await apiFetch('/api/courses', {
        method: 'POST',
        token,
        body: {
          courseCode,
          title,
          deptId: Number(deptId),
          facultyId: Number(facultyId),
          credits: Number(credits),
          semesterLabel: 'Fall 2026',
          schedule,
          room,
          maxCapacity: Number(maxCapacity),
        },
      });
      setBanner({ type: 'success', text: `Created course ${courseCode} — ${title}.` });
      setShowCreateCourse(false);
      setTitle('');
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    }
  };

  const handleEnroll = async (courseId: number, studentId?: number) => {
    setBanner(null);
    try {
      await apiFetch('/api/enrollments', {
        method: 'POST',
        token,
        body: { courseId, studentId },
      });
      setBanner({ type: 'success', text: 'Course registration confirmed.' });
      setEnrollModalCourse(null);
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
              Fall 2026 Course Catalog &amp; Faculty Assignments
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Browse sections, lecture schedules, room assignments, and live seat availability.
            </p>
          </div>
          {user.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => setShowCreateCourse(true)}
              className="px-4 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookPlus className="w-3.5 h-3.5" />
              <span>Add Course</span>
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
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Course Title</th>
                <th className="py-2.5 px-3">Instructor</th>
                <th className="py-2.5 px-3">Schedule &amp; Room</th>
                <th className="py-2.5 px-3 text-right">Credits</th>
                <th className="py-2.5 px-3 text-right">Seats</th>
                {(user.role === 'STUDENT' || user.role === 'ADMIN') && (
                  <th className="py-2.5 px-3 text-right">Action</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading courses...
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.course_id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                      {c.course_code}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-900">{c.title}</div>
                      <div className="text-[11px] text-slate-500">{c.dept_name}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{c.faculty_name}</td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {c.schedule} · {c.room}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-800">{c.credits}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                      {c.enrolled_count}/{c.max_capacity}
                    </td>
                    {user.role === 'STUDENT' && (
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {c.is_enrolled ? (
                          <span className="text-emerald-700 font-medium">Registered</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleEnroll(c.course_id)}
                            className="px-3 py-1 text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-md cursor-pointer"
                          >
                            Register
                          </button>
                        )}
                      </td>
                    )}
                    {user.role === 'ADMIN' && (
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEnrollModalCourse(c)}
                          className="px-2.5 py-1 text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                        >
                          Enroll Student
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Course Modal */}
      {showCreateCourse && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900">Create New Course</h3>
              <button type="button" onClick={() => setShowCreateCourse(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCourse} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Course Code</label>
                  <input required value={courseCode} onChange={(e) => setCourseCode(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                </div>
                <div className="col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Course Title</label>
                  <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Machine Learning Systems" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Assigned Faculty</label>
                  <select value={facultyId} onChange={(e) => setFacultyId(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    {faculty.map((f) => (
                      <option key={f.user_id} value={f.user_id}>
                        {f.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div className="col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Schedule</label>
                  <input required value={schedule} onChange={(e) => setSchedule(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Room</label>
                  <input required value={room} onChange={(e) => setRoom(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Credits</label>
                  <input type="number" min="1" max="6" required value={credits} onChange={(e) => setCredits(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Max Capacity</label>
                <input type="number" min="5" required value={maxCapacity} onChange={(e) => setMaxCapacity(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums" />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateCourse(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg cursor-pointer">
                  Save Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Enroll Student Modal */}
      {enrollModalCourse && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Enroll Student in {enrollModalCourse.course_code}
              </h3>
              <button type="button" onClick={() => setEnrollModalCourse(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Select Student</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {students.map((s) => (
                    <option key={s.user_id} value={s.user_id}>
                      {s.code} · {s.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEnrollModalCourse(null)} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleEnroll(enrollModalCourse.course_id, selectedStudentId)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg cursor-pointer"
                >
                  Confirm Enrollment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
