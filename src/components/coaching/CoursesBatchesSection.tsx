import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Users,
  Plus,
  Trash2,
  Edit,
  GraduationCap,
  Sparkles,
  X
} from 'lucide-react';
import { useCourseStore } from '../../store/useCourseStore';
import { useStudentStore } from '../../store/useStudentStore';
import { Course, Batch, SUPPORTED_STANDARDS } from '../../types';

export function CoursesBatchesSection() {
  const { courses, batches, loadCoursesAndBatches, addCourse, updateCourse, deleteCourse, addBatch, updateBatch, deleteBatch } = useCourseStore();
  const { students, loadStudents } = useStudentStore();

  const [activeTab, setActiveTab] = useState<'batches' | 'courses'>('batches');
  const [isAddCourseModalOpen, setIsAddCourseModalOpen] = useState(false);
  const [isAddBatchModalOpen, setIsAddBatchModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);

  // Course Form
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [courseStandard, setCourseStandard] = useState('Class 10');
  const [courseStream, setCourseStream] = useState('Foundation');
  const [courseSubjects, setCourseSubjects] = useState('Physics, Chemistry, Maths');
  const [courseDuration, setCourseDuration] = useState(12);
  const [courseFee, setCourseFee] = useState(40000);
  const [courseInstallments, setCourseInstallments] = useState(3);

  // Batch Form
  const [batchName, setBatchName] = useState('');
  const [batchCourseId, setBatchCourseId] = useState('');
  const [batchStandard, setBatchStandard] = useState('Class 10');
  const [batchTiming, setBatchTiming] = useState('04:30 PM - 06:30 PM');
  const [batchDays, setBatchDays] = useState('Mon, Wed, Fri');
  const [batchClassroom, setBatchClassroom] = useState('Room 101');
  const [batchFaculty, setBatchFaculty] = useState('Er. R. K. Verma');
  const [batchCapacity, setBatchCapacity] = useState(35);

  useEffect(() => {
    loadCoursesAndBatches();
    loadStudents();
  }, []);

  const openAddCourse = () => {
    setEditingCourse(null);
    setCourseCode('');
    setCourseName('');
    setCourseStandard('Class 10');
    setCourseStream('Foundation');
    setCourseSubjects('Physics, Chemistry, Maths');
    setCourseDuration(12);
    setCourseFee(40000);
    setCourseInstallments(3);
    setIsAddCourseModalOpen(true);
  };

  const openEditCourse = (course: Course) => {
    setEditingCourse(course);
    setCourseCode(course.code || '');
    setCourseName(course.name || '');
    setCourseStandard(course.standard || 'Class 10');
    setCourseStream(course.stream || 'Foundation');
    setCourseSubjects((course.subjects || []).join(', '));
    setCourseDuration(course.durationMonths || 12);
    setCourseFee(course.totalFee || 0);
    setCourseInstallments(course.installmentCount || 1);
    setIsAddCourseModalOpen(true);
  };

  const openAddBatch = () => {
    setEditingBatch(null);
    setBatchName('');
    setBatchCourseId(courses[0]?.id || '');
    setBatchStandard(courses[0]?.standard || 'Class 10');
    setBatchTiming('04:30 PM - 06:30 PM');
    setBatchDays('Mon, Wed, Fri');
    setBatchClassroom('Room 101');
    setBatchFaculty('');
    setBatchCapacity(35);
    setIsAddBatchModalOpen(true);
  };

  const openEditBatch = (batch: Batch) => {
    setEditingBatch(batch);
    setBatchName(batch.name || '');
    setBatchCourseId(batch.courseId || courses[0]?.id || '');
    setBatchStandard(batch.standard || 'Class 10');
    setBatchTiming(batch.timing || '');
    setBatchDays((batch.days || []).join(', '));
    setBatchClassroom(batch.classroom || '');
    setBatchFaculty(batch.facultyName || '');
    setBatchCapacity(batch.maxCapacity || 35);
    setIsAddBatchModalOpen(true);
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseName || !courseStandard) return;

    const payload = {
      code: courseCode || `CRS-${Date.now().toString().slice(-4)}`,
      name: courseName,
      standard: courseStandard,
      stream: courseStream,
      subjects: courseSubjects.split(',').map((s) => s.trim()).filter(Boolean),
      durationMonths: Number(courseDuration) || 12,
      totalFee: Number(courseFee) || 0,
      admissionFee: Math.round((Number(courseFee) || 0) * 0.2),
      installmentCount: Number(courseInstallments) || 1,
      isActive: true
    };

    if (editingCourse) {
      await updateCourse(editingCourse.id, payload);
    } else {
      await addCourse(payload);
    }

    setIsAddCourseModalOpen(false);
    setEditingCourse(null);
    setCourseName('');
    setCourseCode('');
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName) return;

    const selectedCourse = courses.find((c) => c.id === batchCourseId) || courses[0];
    const payload = {
      name: batchName,
      courseId: selectedCourse?.id || '',
      courseName: selectedCourse?.name || 'General Course',
      standard: batchStandard,
      timing: batchTiming,
      days: batchDays.split(',').map((d) => d.trim()).filter(Boolean),
      classroom: batchClassroom,
      facultyName: batchFaculty,
      maxCapacity: Number(batchCapacity) || 40
    };

    if (editingBatch) {
      await updateBatch(editingBatch.id, payload);
    } else {
      await addBatch({
        ...payload,
        currentStrength: 0,
        academicYear: '2026-2027',
        isActive: true
      });
    }

    setIsAddBatchModalOpen(false);
    setEditingBatch(null);
    setBatchName('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-[#C88A35]" />
            Courses & Batches Scheduling
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Configure subjects, academic fee structures, classroom schedules and teacher allocations
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-stone-100 p-1 rounded-xl flex">
            <button
              onClick={() => setActiveTab('batches')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'batches' ? 'bg-[#14213D] text-[#E0A96D] shadow-xs' : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              Batches ({batches.length})
            </button>
            <button
              onClick={() => setActiveTab('courses')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'courses' ? 'bg-[#14213D] text-[#E0A96D] shadow-xs' : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              Courses ({courses.length})
            </button>
          </div>

          {activeTab === 'batches' ? (
            <button
              onClick={openAddBatch}
              className="px-3.5 py-2 bg-[#C88A35] hover:bg-[#B37929] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Batch
            </button>
          ) : (
            <button
              onClick={openAddCourse}
              className="px-3.5 py-2 bg-[#C88A35] hover:bg-[#B37929] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Course
            </button>
          )}
        </div>
      </div>

      {/* BATCHES VIEW */}
      {activeTab === 'batches' && (
        batches.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200/80 p-12 text-center shadow-xs flex flex-col items-center justify-center max-w-lg mx-auto my-6">
            <div className="w-16 h-16 rounded-2xl bg-[#C88A35]/10 text-[#C88A35] flex items-center justify-center mb-4">
              <BookOpen className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-base text-stone-900">No Batches Created Yet</h3>
            <p className="text-xs text-stone-500 mt-1.5 max-w-sm text-center leading-relaxed">
              Create your first classroom batch with timings, days, and assigned teacher to schedule student sessions.
            </p>
            <button
              onClick={openAddBatch}
              className="mt-5 px-4 py-2.5 bg-[#C88A35] hover:bg-[#B37929] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Add Your First Batch
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {batches.map((batch) => {
              const enrolledStudents = students.filter((s) => s.batchIds.includes(batch.id));
              const occupancyPct = Math.round((enrolledStudents.length / (batch.maxCapacity || 40)) * 100);

              return (
                <div
                  key={batch.id}
                  className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs hover:border-emerald-300 transition-all space-y-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          {batch.standard}
                        </span>
                        <h3 className="font-bold text-gray-900 text-base mt-1.5">{batch.name}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">{batch.courseName}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => openEditBatch(batch)}
                          className="text-gray-400 hover:text-blue-600 p-1 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
                          title="Edit Batch"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete batch "${batch.name}"?`)) deleteBatch(batch.id);
                          }}
                          className="text-gray-400 hover:text-red-500 p-1 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete Batch"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Batch Details List */}
                    <div className="space-y-2 mt-4 text-xs">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>{batch.timing}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                        <div className="flex flex-wrap gap-1">
                          {batch.days.map((day) => (
                            <span key={day} className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
                              {day}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Users className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>Faculty: <strong>{batch.facultyName || 'TBD'}</strong></span>
                      </div>
                      {batch.classroom && (
                        <div className="text-[11px] text-gray-400 pl-6">
                          Classroom: {batch.classroom}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Capacity Progress Bar */}
                  <div className="pt-3 border-t border-gray-100">
                    <div className="flex justify-between items-center text-xs mb-1">
                      <span className="text-gray-500">Students Enrolled</span>
                      <span className="font-mono font-bold text-gray-800">
                        {enrolledStudents.length} / {batch.maxCapacity}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          occupancyPct > 90 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, occupancyPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* COURSES VIEW */}
      {activeTab === 'courses' && (
        courses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200/80 p-12 text-center shadow-xs flex flex-col items-center justify-center max-w-lg mx-auto my-6">
            <div className="w-16 h-16 rounded-2xl bg-[#14213D]/10 text-[#14213D] flex items-center justify-center mb-4">
              <GraduationCap className="w-8 h-8 text-[#C88A35]" />
            </div>
            <h3 className="font-bold text-base text-stone-900">No Courses Added Yet</h3>
            <p className="text-xs text-stone-500 mt-1.5 max-w-sm text-center leading-relaxed">
              Add courses (LKG, UKG, Class 1-10) with subjects, tuition fee structure, and installment schedules.
            </p>
            <button
              onClick={() => setIsAddCourseModalOpen(true)}
              className="mt-5 px-4 py-2.5 bg-[#C88A35] hover:bg-[#B37929] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Add Your First Course
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md">
                      {course.code}
                    </span>
                    <h3 className="font-bold text-gray-900 text-base mt-1.5">{course.name}</h3>
                    <span className="text-xs text-gray-500">{course.standard} • {course.stream}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEditCourse(course)}
                      className="text-gray-400 hover:text-blue-600 p-1 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
                      title="Edit Course"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete course "${course.name}"?`)) deleteCourse(course.id);
                      }}
                      className="text-gray-400 hover:text-red-500 p-1 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                      title="Delete Course"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {course.description && (
                  <p className="text-xs text-gray-500 mt-2 line-clamp-2">{course.description}</p>
                )}

                {/* Subjects tags */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {course.subjects.map((sub) => (
                    <span key={sub} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium border border-slate-200/60">
                      {sub}
                    </span>
                  ))}
                </div>
              </div>

              {/* Fee and installment metrics */}
              <div className="pt-3 border-t border-gray-100 bg-gray-50/60 -mx-5 -mb-5 p-4 rounded-b-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase">Standard Fee</span>
                  <span className="font-mono text-base font-bold text-emerald-800">
                    ₹{course.totalFee.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400 block uppercase">Installments</span>
                  <span className="text-xs font-semibold text-gray-700">
                    {course.installmentCount} Partitions ({course.durationMonths} Mo)
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
        )
      )}

      {/* CREATE / EDIT COURSE MODAL */}
      {isAddCourseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-900 text-white">
              <h3 className="font-bold text-sm">
                {editingCourse ? `Edit Course: ${editingCourse.name}` : 'Add New Academic Course'}
              </h3>
              <button
                onClick={() => {
                  setIsAddCourseModalOpen(false);
                  setEditingCourse(null);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCourse} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-gray-700 font-medium mb-1">Course Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Class 10 - Mathematics & Science"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Course Code</label>
                  <input
                    type="text"
                    placeholder="e.g. CRS-101"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Class / Standard *</label>
                  <select
                    value={courseStandard}
                    onChange={(e) => setCourseStandard(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-800"
                    required
                  >
                    {SUPPORTED_STANDARDS.map((std) => (
                      <option key={std} value={std}>
                        {std}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Stream / Category</label>
                  <input
                    type="text"
                    value={courseStream}
                    onChange={(e) => setCourseStream(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-1">Subjects (Comma separated)</label>
                <input
                  type="text"
                  value={courseSubjects}
                  onChange={(e) => setCourseSubjects(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Total Fee (₹) *</label>
                  <input
                    type="number"
                    value={courseFee}
                    onChange={(e) => setCourseFee(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Installments</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={courseInstallments}
                    onChange={(e) => setCourseInstallments(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Duration (Mo)</label>
                  <input
                    type="number"
                    min={1}
                    max={36}
                    value={courseDuration}
                    onChange={(e) => setCourseDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddCourseModalOpen(false);
                    setEditingCourse(null);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-gray-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold cursor-pointer"
                >
                  {editingCourse ? 'Save Changes' : 'Save Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT BATCH MODAL */}
      {isAddBatchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-900 text-white">
              <h3 className="font-bold text-sm">
                {editingBatch ? `Edit Batch: ${editingBatch.name}` : 'Schedule New Batch'}
              </h3>
              <button
                onClick={() => {
                  setIsAddBatchModalOpen(false);
                  setEditingBatch(null);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateBatch} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">Batch Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Class 10 Alpha Morning"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Associated Course</label>
                  <select
                    value={batchCourseId}
                    onChange={(e) => setBatchCourseId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                  >
                    <option value="">-- General Course --</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.standard})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Class / Standard *</label>
                  <select
                    value={batchStandard}
                    onChange={(e) => setBatchStandard(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                  >
                    {SUPPORTED_STANDARDS.map((std) => (
                      <option key={std} value={std}>
                        {std}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Timings (e.g. 7 AM - 9 AM)</label>
                  <input
                    type="text"
                    value={batchTiming}
                    onChange={(e) => setBatchTiming(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Days (e.g. Mon, Wed, Fri)</label>
                  <input
                    type="text"
                    value={batchDays}
                    onChange={(e) => setBatchDays(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Assigned Faculty</label>
                  <input
                    type="text"
                    value={batchFaculty}
                    onChange={(e) => setBatchFaculty(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Classroom / Room</label>
                  <input
                    type="text"
                    placeholder="e.g. Room 101"
                    value={batchClassroom}
                    onChange={(e) => setBatchClassroom(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Max Capacity</label>
                  <input
                    type="number"
                    value={batchCapacity}
                    onChange={(e) => setBatchCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddBatchModalOpen(false);
                    setEditingBatch(null);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-gray-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold cursor-pointer"
                >
                  {editingBatch ? 'Save Changes' : 'Schedule Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
