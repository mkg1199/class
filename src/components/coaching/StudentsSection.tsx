import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Phone,
  Mail,
  Calendar,
  BookOpen,
  Award,
  MoreVertical,
  Edit,
  Trash2,
  IdCard,
  CreditCard,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowLeft,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useStudentStore } from '../../store/useStudentStore';
import { useCourseStore } from '../../store/useCourseStore';
import { useFeeStore } from '../../store/useFeeStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { Student, Gender, AcademicBoard, SUPPORTED_STANDARDS, SUPPORTED_SUBJECTS, StudentSubjectFee } from '../../types';

interface StudentsSectionProps {
  onNavigateToFeeCounter?: (studentId: string) => void;
}

export function StudentsSection({ onNavigateToFeeCounter }: StudentsSectionProps) {
  const { students, loadStudents, addStudent, updateStudent, deleteStudent, generateNextEnrollmentNo } = useStudentStore();
  const { batches, loadCoursesAndBatches } = useCourseStore();
  const { createFeePlanForStudent, syncStudentFeeTotal, loadFeeData } = useFeeStore();
  const { shopProfile } = useSettingsStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStandard, setSelectedStandard] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');

  // Modals state
  const [isAdmissionModalOpen, setIsAdmissionModalOpen] = useState(false);
  const [selectedStudentForIdCard, setSelectedStudentForIdCard] = useState<Student | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Admission Form State
  const [name, setName] = useState('');
  const [enrollmentNo, setEnrollmentNo] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [dob, setDob] = useState('');
  const [bloodGroup, setBloodGroup] = useState('B+');
  const [standard, setStandard] = useState('Class 10');
  const [stream, setStream] = useState('Foundation');
  const [schoolName, setSchoolName] = useState('');
  const [board, setBoard] = useState<AcademicBoard>('CBSE');
  const [fatherName, setFatherName] = useState('');
  const [parentMobile, setParentMobile] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [scholarshipPct, setScholarshipPct] = useState<number>(0);
  const [scholarshipReason, setScholarshipReason] = useState<string>('');
  const [studentStatus, setStudentStatus] = useState<'active' | 'inactive'>('active');
  const [manualTotalFee, setManualTotalFee] = useState<number>(0);
  const [customInstallments, setCustomInstallments] = useState<number>(1);
  const [showMoreDetails, setShowMoreDetails] = useState<boolean>(false);
  const [age, setAge] = useState<string>('');
  const [enrollmentDate, setEnrollmentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [feeStartDate, setFeeStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [feeEndDate, setFeeEndDate] = useState<string>('');
  const [feeCycleType, setFeeCycleType] = useState<'1_month' | '1_year' | 'custom'>('1_month');
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<StudentSubjectFee[]>([]);

  useEffect(() => {
    loadStudents();
    loadCoursesAndBatches();
    if (typeof window !== 'undefined' && window.location.search.includes('new_student=1')) {
      openNewAdmission();
    }
  }, []);

  const syncSubjectTotal = (nextSubjects: StudentSubjectFee[]) => {
    setSelectedSubjects(nextSubjects);
    const sum = nextSubjects.reduce((acc, s) => acc + (Number(s.fee) || 0), 0);
    setManualTotalFee(sum);
  };

  const toggleSubject = (subjectName: string) => {
    const exists = selectedSubjects.some((s) => s.name === subjectName);
    const next = exists
      ? selectedSubjects.filter((s) => s.name !== subjectName)
      : [...selectedSubjects, { name: subjectName, fee: 500 }];
    syncSubjectTotal(next);
  };

  const updateSubjectFee = (subjectName: string, fee: number) => {
    const next = selectedSubjects.map((s) =>
      s.name === subjectName ? { ...s, fee: Math.max(0, fee) } : s
    );
    syncSubjectTotal(next);
  };

  const selectSubjectPreset = (count: number | 'all' | 'clear') => {
    if (count === 'clear') {
      syncSubjectTotal([]);
      return;
    }
    const list = count === 'all' ? [...SUPPORTED_SUBJECTS] : SUPPORTED_SUBJECTS.slice(0, count);
    const next = list.map((name) => {
      const existing = selectedSubjects.find((s) => s.name === name);
      return existing || { name, fee: 500 };
    });
    syncSubjectTotal(next);
  };

  const toggleBatchSelection = (batchId: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(batchId) ? prev.filter((id) => id !== batchId) : [...prev, batchId]
    );
  };

  const computeFeeEndDate = (startStr: string, cycle: '1_month' | '1_year') => {
    const base = startStr ? new Date(startStr) : new Date();
    if (cycle === '1_month') {
      base.setMonth(base.getMonth() + 1);
    } else {
      base.setFullYear(base.getFullYear() + 1);
    }
    return base.toISOString().split('T')[0];
  };

  const openNewAdmission = async () => {
    const nextNo = await generateNextEnrollmentNo();
    const today = new Date().toISOString().split('T')[0];
    setEditingStudent(null);
    setEnrollmentNo(nextNo);
    setName('');
    setRollNo('');
    setAge('');
    setGender('male');
    setDob('');
    setBloodGroup('B+');
    setStandard('Class 10');
    setStream('General');
    setSchoolName('');
    setBoard('CBSE');
    setFatherName('');
    setParentMobile('');
    setWhatsappNumber('');
    setEmail('');
    setAddress('');
    setEnrollmentDate(today);
    setFeeStartDate(today);
    setFeeCycleType('1_month');
    setFeeEndDate(computeFeeEndDate(today, '1_month'));
    setSelectedBatchIds([]);
    setSelectedSubjects([]);
    setScholarshipPct(0);
    setScholarshipReason('');
    setStudentStatus('active');
    setManualTotalFee(0);
    setCustomInstallments(1);
    setIsAdmissionModalOpen(true);
  };

  const openEditStudent = (student: Student) => {
    setEditingStudent(student);
    setEnrollmentNo(student.enrollmentNo || '');
    setName(student.name || '');
    setRollNo(student.rollNo || '');
    setAge(student.age !== undefined ? String(student.age) : '');
    setGender(student.gender || 'male');
    setDob(student.dob || '');
    setBloodGroup(student.bloodGroup || 'B+');
    setStandard(student.standard || 'Class 10');
    setStream(student.stream || 'General');
    setSchoolName(student.schoolName || '');
    setBoard((student.board as AcademicBoard) || 'CBSE');
    setFatherName(student.fatherName || '');
    setParentMobile(student.parentMobile || '');
    setWhatsappNumber(student.whatsappNumber || '');
    setEmail(student.email || '');
    setAddress(student.address || '');
    setEnrollmentDate(student.enrollmentDate || student.joiningDate || new Date().toISOString().split('T')[0]);
    setFeeStartDate(student.feeStartDate || student.enrollmentDate || student.joiningDate || new Date().toISOString().split('T')[0]);
    setFeeEndDate(student.feeEndDate || '');
    setSelectedBatchIds(student.batchIds || []);
    setSelectedSubjects(student.subjects || []);
    setScholarshipPct(student.discountScholarshipPct || 0);
    setScholarshipReason('');
    setStudentStatus(student.status === 'inactive' ? 'inactive' : 'active');
    setManualTotalFee(student.totalFeeAssigned || 0);
    setCustomInstallments(1);
    setIsAdmissionModalOpen(true);
  };

  const handleAdmissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !parentMobile || !standard) return;

    try {
      const baseFee = Math.max(0, Number(manualTotalFee) || 0);
      const discount = Math.round((baseFee * scholarshipPct) / 100);
      const netAssigned = Math.max(0, baseFee - discount);
      const parsedAge = age ? Number(age) : undefined;

      if (editingStudent) {
        await updateStudent(editingStudent.id, {
          enrollmentNo,
          name,
          rollNo,
          age: parsedAge,
          gender,
          dob,
          bloodGroup,
          standard,
          stream,
          subjects: selectedSubjects,
          schoolName,
          board,
          fatherName,
          parentMobile,
          whatsappNumber: whatsappNumber || parentMobile,
          email,
          address,
          joiningDate: enrollmentDate || editingStudent.joiningDate,
          enrollmentDate,
          feeStartDate,
          feeEndDate,
          batchIds: selectedBatchIds,
          status: studentStatus,
          discountScholarshipPct: scholarshipPct,
          totalFeeAssigned: netAssigned
        });
        await syncStudentFeeTotal(editingStudent.id, netAssigned);
        setEditingStudent(null);
        setIsAdmissionModalOpen(false);
        return;
      }

      const newStudent = await addStudent({
        enrollmentNo,
        name,
        rollNo,
        age: parsedAge,
        gender,
        dob,
        bloodGroup,
        standard,
        stream,
        subjects: selectedSubjects,
        schoolName,
        board,
        fatherName,
        parentMobile,
        whatsappNumber: whatsappNumber || parentMobile,
        email,
        address,
        joiningDate: enrollmentDate || new Date().toISOString().split('T')[0],
        enrollmentDate,
        feeStartDate,
        feeEndDate,
        batchIds: selectedBatchIds,
        status: 'active',
        discountScholarshipPct: scholarshipPct,
        totalFeeAssigned: netAssigned,
        totalFeePaid: 0,
        feeBalanceDue: netAssigned
      });

      // Automatically create custom fee plan if user entered a fee > 0
      if (baseFee > 0) {
        await createFeePlanForStudent(
          newStudent,
          {
            id: 'custom-' + Date.now(),
            code: 'CUSTOM',
            name: selectedSubjects.length > 0
              ? `${standard} (${selectedSubjects.map((s) => s.name).join(', ')})`
              : `${standard} Tuition Fee`,
            standard,
            stream,
            subjects: selectedSubjects.map((s) => s.name),
            durationMonths: 12,
            totalFee: baseFee,
            admissionFee: 0,
            installmentCount: Math.max(1, Number(customInstallments) || 1),
            isActive: true,
            createdAt: new Date().toISOString()
          },
          scholarshipPct,
          scholarshipReason
        );
      }

      setIsAdmissionModalOpen(false);
    } catch (err: any) {
      alert('Error saving student: ' + err?.message);
    }
  };

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchSearch =
        !searchTerm.trim() ||
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.enrollmentNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.rollNo && s.rollNo.includes(searchTerm)) ||
        s.parentMobile.includes(searchTerm);

      const matchStandard = selectedStandard === 'all' || s.standard === selectedStandard;
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;

      return matchSearch && matchStandard && matchStatus;
    });
  }, [students, searchTerm, selectedStandard, statusFilter]);

  const allStandards = useMemo(() => {
    return [...SUPPORTED_STANDARDS];
  }, []);

  if (isAdmissionModalOpen) {
    const netPayablePreview = Math.max(
      0,
      manualTotalFee - Math.round((manualTotalFee * scholarshipPct) / 100)
    );

    return (
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Top Bar: Back + Pop Out Separate Window */}
        <div className="bg-white rounded-2xl border border-stone-200/80 px-5 py-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIsAdmissionModalOpen(false);
                setEditingStudent(null);
              }}
              className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
                {editingStudent ? (
                  <Edit className="w-4 h-4 text-[#C88A35]" />
                ) : (
                  <UserPlus className="w-4 h-4 text-[#C88A35]" />
                )}
                {editingStudent ? `Edit Student: ${editingStudent.name}` : 'New Student Admission'}
              </h1>
              <p className="text-[11px] text-stone-500">
                Simple inline form • Class LKG to Class 12
              </p>
            </div>
          </div>

          {!editingStudent && (
            <button
              type="button"
              onClick={() => {
                const url = `${window.location.origin}${window.location.pathname}?new_student=1#students`;
                window.open(url, '_blank', 'width=880,height=740,noopener,noreferrer');
              }}
              className="px-3 py-1.5 bg-[#14213D] hover:bg-[#1E3158] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="Open Admission Form in a Separate Browser Window"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#E0A96D]" />
              Open Separate Window
            </button>
          )}
        </div>

        {/* Simple Inline Form */}
        <form
          onSubmit={handleAdmissionSubmit}
          className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4 text-xs"
        >
          {/* Row 1: Student Name */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
            <label className="sm:col-span-4 font-semibold text-stone-700">
              Student Full Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="sm:col-span-8 px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-[#C88A35]/30 focus:border-[#C88A35]"
              required
              autoFocus
            />
          </div>

          {/* Row 2: Class / Standard & Age */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
            <label className="sm:col-span-4 font-semibold text-stone-700">
              Class / Standard & Age *
            </label>
            <div className="sm:col-span-8 grid grid-cols-3 gap-2.5">
              <select
                value={standard}
                onChange={(e) => setStandard(e.target.value)}
                className="col-span-2 px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-sm text-stone-900 font-medium focus:outline-hidden focus:ring-2 focus:ring-[#C88A35]/30 focus:border-[#C88A35]"
                required
              >
                {SUPPORTED_STANDARDS.map((std) => (
                  <option key={std} value={std}>
                    {std}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={3}
                max={25}
                placeholder="Age (yrs)"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="px-3 py-2.5 border border-stone-300 rounded-xl font-mono text-sm text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-[#C88A35]/30 focus:border-[#C88A35]"
              />
            </div>
          </div>

          {/* Row 3: Parent Mobile / WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
            <label className="sm:col-span-4 font-semibold text-stone-700">
              Parent Mobile / WhatsApp *
            </label>
            <input
              type="tel"
              placeholder="10-digit mobile number"
              value={parentMobile}
              onChange={(e) => setParentMobile(e.target.value)}
              className="sm:col-span-8 px-3.5 py-2.5 border border-stone-300 rounded-xl font-mono text-sm text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-[#C88A35]/30 focus:border-[#C88A35]"
              required
            />
          </div>

          {/* Row 4: Enrollment Date, Fee Start & Fee End Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-start gap-1.5 sm:gap-4">
            <label className="sm:col-span-4 font-semibold text-stone-700 pt-1">
              Enrollment & Fee Dates
            </label>
            <div className="sm:col-span-8 space-y-2">
              {/* 1 Month (Default) / 1 Year (Optional) Quick Selector */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setFeeCycleType('1_month');
                    setFeeEndDate(computeFeeEndDate(feeStartDate, '1_month'));
                  }}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    feeCycleType === '1_month'
                      ? 'bg-[#14213D] text-[#E0A96D] border-[#14213D]'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  1 Month Fee
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFeeCycleType('1_year');
                    setFeeEndDate(computeFeeEndDate(feeStartDate, '1_year'));
                  }}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    feeCycleType === '1_year'
                      ? 'bg-[#14213D] text-[#E0A96D] border-[#14213D]'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  1 Year (Optional)
                </button>
                <span className="text-[10px] text-stone-400">
                  {feeCycleType === '1_month' ? 'Monthly cycle selected' : feeCycleType === '1_year' ? 'Yearly cycle selected' : 'Custom dates'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <span className="block text-[10px] text-stone-500 mb-0.5">Enrollment Date</span>
                  <input
                    type="date"
                    value={enrollmentDate}
                    onChange={(e) => setEnrollmentDate(e.target.value)}
                    className="w-full px-2.5 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                  />
                </div>
                <div>
                  <span className="block text-[10px] text-stone-500 mb-0.5">Fee Start Date</span>
                  <input
                    type="date"
                    value={feeStartDate}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      setFeeStartDate(nextStart);
                      if (feeCycleType === '1_month' || feeCycleType === '1_year') {
                        setFeeEndDate(computeFeeEndDate(nextStart, feeCycleType));
                      }
                    }}
                    className="w-full px-2.5 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                  />
                </div>
                <div>
                  <span className="block text-[10px] text-stone-500 mb-0.5">Fee End Date</span>
                  <input
                    type="date"
                    value={feeEndDate}
                    onChange={(e) => {
                      setFeeCycleType('custom');
                      setFeeEndDate(e.target.value);
                    }}
                    className="w-full px-2.5 py-2 border border-stone-300 rounded-xl text-xs text-stone-900"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Row 5: Batch Group Assignment (Batch 1, 2, 3, 4...) */}
          {batches.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-start gap-1.5 sm:gap-4">
              <label className="sm:col-span-4 font-semibold text-stone-700 pt-1">
                Batch Group
              </label>
              <div className="sm:col-span-8 flex flex-wrap gap-2">
                {batches.map((b) => {
                  const active = selectedBatchIds.includes(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => toggleBatchSelection(b.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#14213D] text-[#E0A96D] border-[#14213D] shadow-xs'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {b.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Row 6: Subject-Wise Fees & Auto-Calculation */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-start gap-1.5 sm:gap-4">
            <div className="sm:col-span-4 pt-1">
              <label className="font-semibold text-stone-700 block">
                Subjects & Fee (₹)
              </label>
              <span className="text-[10px] text-stone-400 block mt-0.5">
                Auto-calculates Total Fee
              </span>
            </div>
            <div className="sm:col-span-8 space-y-2.5">
              {/* Quick Preset Pills: 1, 2, 3, All */}
              <div className="flex flex-wrap items-center gap-1.5">
                {([1, 2, 3] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => selectSubjectPreset(n)}
                    className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-[11px] font-semibold cursor-pointer"
                  >
                    {n} Subject{n > 1 ? 's' : ''}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => selectSubjectPreset('all')}
                  className="px-2.5 py-1 bg-[#FAF7F0] hover:bg-[#F2EDE4] text-[#C88A35] border border-[#E5E1DA] rounded-lg text-[11px] font-bold cursor-pointer"
                >
                  All Subjects
                </button>
                {selectedSubjects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => selectSubjectPreset('clear')}
                    className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[11px] font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Subject Checkboxes with Inline Fee Input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUPPORTED_SUBJECTS.map((subj) => {
                  const found = selectedSubjects.find((s) => s.name === subj);
                  const checked = !!found;
                  return (
                    <div
                      key={subj}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors ${
                        checked
                          ? 'bg-emerald-50/70 border-emerald-300'
                          : 'bg-stone-50 border-stone-200'
                      }`}
                    >
                      <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSubject(subj)}
                          className="rounded border-stone-300 text-emerald-600"
                        />
                        <span className={`text-xs font-semibold truncate ${checked ? 'text-emerald-950' : 'text-stone-700'}`}>
                          {subj}
                        </span>
                      </label>
                      {checked && (
                        <input
                          type="number"
                          min={0}
                          value={found.fee}
                          onChange={(e) => updateSubjectFee(subj, Number(e.target.value) || 0)}
                          className="w-20 px-2 py-1 border border-emerald-300 rounded-lg bg-white font-mono font-bold text-xs text-right text-stone-900"
                          title={`${subj} fee (₹)`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 7: Total Fee & Installments */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
            <label className="sm:col-span-4 font-semibold text-stone-700">
              Total Fee (₹) & Installments
            </label>
            <div className="sm:col-span-8 grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min={0}
                placeholder="Fee amount (₹)"
                value={manualTotalFee || ''}
                onChange={(e) => setManualTotalFee(Number(e.target.value) || 0)}
                className="px-3.5 py-2.5 border border-stone-300 rounded-xl font-mono font-bold text-sm text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-[#C88A35]/30 focus:border-[#C88A35]"
              />
              {!editingStudent ? (
                <select
                  value={customInstallments}
                  onChange={(e) => setCustomInstallments(Number(e.target.value))}
                  className="px-3 py-2.5 border border-stone-300 rounded-xl bg-white text-xs font-semibold text-stone-800"
                >
                  <option value={1}>1 (One-Time)</option>
                  <option value={2}>2 Installments</option>
                  <option value={3}>3 Installments</option>
                  <option value={4}>4 Installments</option>
                  <option value={6}>6 Installments</option>
                  <option value={12}>12 (Monthly)</option>
                </select>
              ) : (
                <select
                  value={studentStatus}
                  onChange={(e) => setStudentStatus(e.target.value as 'active' | 'inactive')}
                  className="px-3 py-2.5 border border-stone-300 rounded-xl bg-white text-xs font-semibold text-stone-800"
                >
                  <option value="active">Status: Active</option>
                  <option value="inactive">Status: Inactive</option>
                </select>
              )}
            </div>
          </div>

          {manualTotalFee > 0 && (
            <div className="sm:ml-[33.333%] p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
              <span className="text-emerald-800 font-medium">Net Payable Fee:</span>
              <span className="font-mono font-bold text-emerald-900 text-sm">
                ₹{netPayablePreview.toLocaleString('en-IN')}
              </span>
            </div>
          )}

          {/* Optional Details Toggle */}
          <div className="pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setShowMoreDetails((prev) => !prev)}
              className="text-xs font-semibold text-[#C88A35] hover:text-[#B37929] flex items-center gap-1 cursor-pointer"
            >
              {showMoreDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              {showMoreDetails ? 'Hide Optional Details' : 'More Details (Optional: Roll No, Father Name, Discount, Address...)'}
            </button>

            {showMoreDetails && (
              <div className="mt-4 space-y-3 pt-3 border-t border-stone-100">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">Enrollment ID</label>
                    <input
                      type="text"
                      value={enrollmentNo}
                      onChange={(e) => setEnrollmentNo(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono bg-stone-50"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">Roll Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 01"
                      value={rollNo}
                      onChange={(e) => setRollNo(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">Concession (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={scholarshipPct}
                      onChange={(e) => setScholarshipPct(Number(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">Father / Guardian</label>
                    <input
                      type="text"
                      placeholder="Father's name"
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">School Name</label>
                    <input
                      type="text"
                      placeholder="School name"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">Board</label>
                    <select
                      value={board}
                      onChange={(e) => setBoard(e.target.value as AcademicBoard)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white"
                    >
                      <option value="CBSE">CBSE</option>
                      <option value="ICSE">ICSE</option>
                      <option value="State Board">State Board</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">WhatsApp (if different)</label>
                    <input
                      type="tel"
                      placeholder="Defaults to mobile"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-stone-600 font-medium mb-1">Address</label>
                    <input
                      type="text"
                      placeholder="House No, Street, Area, City"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-stone-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsAdmissionModalOpen(false);
                setEditingStudent(null);
              }}
              className="px-4 py-2.5 border border-stone-300 rounded-xl text-stone-700 hover:bg-stone-50 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
            >
              {editingStudent ? 'Save Changes' : 'Confirm Admission'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Quick Action */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-[#C88A35]" />
            Student Directory & Admissions
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Total Enrolled: {students.filter((s) => s.status === 'active').length} Active Students
          </p>
        </div>

        <button
          onClick={openNewAdmission}
          className="px-4 py-2.5 bg-[#C88A35] hover:bg-[#B37929] active:scale-98 text-white rounded-xl font-semibold shadow-xs shadow-[#C88A35]/20 flex items-center gap-2 transition-all cursor-pointer text-sm"
        >
          <UserPlus className="w-4 h-4" />
          New Admission
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Tabs */}
          {(['active', 'all', 'inactive'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#14213D] text-[#E0A96D] shadow-xs'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {tab}
            </button>
          ))}

          {/* Standard Filter Dropdown */}
          <select
            value={selectedStandard}
            onChange={(e) => setSelectedStandard(e.target.value)}
            className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-700 font-medium focus:outline-hidden"
          >
            <option value="all">All Standards / Classes</option>
            {allStandards.map((std) => (
              <option key={std} value={std}>
                {std}
              </option>
            ))}
          </select>
        </div>

        {/* Search Field */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search student by name, phone, roll..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      {/* Students Data Table (Desktop) / Cards (Mobile) */}
      {/* Mobile Card List View (< md) */}
      <div className="md:hidden space-y-3">
        {filteredStudents.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-xs">
            No students found matching your search.
          </div>
        ) : (
          filteredStudents.map((student) => {
            const hasDue = (student.feeBalanceDue || 0) > 0;

            return (
              <div
                key={student.id}
                className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-800 font-bold flex items-center justify-center text-base border border-emerald-500/30">
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm">{student.name}</h3>
                      <div className="flex items-center gap-2 text-[11px] text-gray-500 font-mono mt-0.5">
                        <span className="text-emerald-700 font-bold">{student.standard}</span>
                        <span>•</span>
                        <span>{student.enrollmentNo}</span>
                        {student.rollNo && <span>• Roll: {student.rollNo}</span>}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${
                      hasDue ? 'bg-red-50 text-red-700 border border-red-200/60' : 'bg-emerald-50 text-emerald-800 border border-emerald-200/60'
                    }`}
                  >
                    {hasDue ? `Due ₹${(student.feeBalanceDue || 0).toLocaleString('en-IN')}` : 'Cleared ✓'}
                  </span>
                </div>

                {/* Parent info & school */}
                <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1 border-t border-gray-100">
                  <span className="truncate max-w-[180px]">{student.schoolName || student.fatherName || 'Guardian'}</span>
                  <span className="font-mono text-gray-700">{student.parentMobile}</span>
                </div>

                {/* 1-Tap Quick Action Buttons */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <a
                    href={`tel:${student.parentMobile}`}
                    className="py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-200"
                  >
                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                    Call
                  </a>
                  <a
                    href={`https://wa.me/91${student.parentMobile.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-emerald-200"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                    WhatsApp
                  </a>
                  <button
                    onClick={() => setSelectedStudentForIdCard(student)}
                    className="py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-200"
                  >
                    <IdCard className="w-3.5 h-3.5 text-purple-600" />
                    ID Card
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {onNavigateToFeeCounter && (
                    <button
                      onClick={() => onNavigateToFeeCounter(student.id)}
                      className="py-2 bg-[#FAF7F0] hover:bg-[#F2EDE4] text-[#C88A35] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-[#E5E1DA]"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Collect Fee
                    </button>
                  )}
                  <button
                    onClick={() => openEditStudent(student)}
                    className="py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-blue-200"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={async () => {
                      if (confirm(`Are you sure you want to delete student ${student.name}?`)) {
                        await deleteStudent(student.id);
                        await loadFeeData();
                      }
                    }}
                    className="py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-red-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Floating Action Button on Mobile for + New Admission */}
      <div className="md:hidden fixed bottom-20 right-4 z-30">
        <button
          onClick={openNewAdmission}
          className="w-14 h-14 rounded-2xl bg-[#C88A35] hover:bg-[#B37929] text-white shadow-xl shadow-[#C88A35]/30 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
          title="New Student Admission"
        >
          <UserPlus className="w-6 h-6" />
        </button>
      </div>

      {/* Desktop Data Table (hidden on mobile) */}
      <div className="hidden md:block bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] border-b border-stone-200 text-stone-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Student Name & ID</th>
                <th className="py-3 px-3">Class & School</th>
                <th className="py-3 px-3">Parent Contact</th>
                <th className="py-3 px-3">Fee Status</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-stone-400">
                    No students found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-[#FAF7F0] transition-colors">
                    {/* Student Name & ID */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#14213D] text-[#E0A96D] font-bold flex items-center justify-center text-sm border border-[#C88A35]/30">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <span className="font-bold text-stone-900 text-sm block">{student.name}</span>
                          <span className="font-mono text-[10px] text-stone-400">
                            {student.enrollmentNo} {student.rollNo && `• Roll: ${student.rollNo}`}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Class & School */}
                    <td className="py-3.5 px-3">
                      <span className="font-semibold text-stone-800 block">{student.standard}</span>
                      <span className="text-stone-400 text-[10px] truncate max-w-[150px] block">
                        {student.schoolName || student.stream || 'N/A'}
                      </span>
                    </td>

                    {/* Parent Contact */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-1.5 text-stone-700 font-mono">
                        <Phone className="w-3 h-3 text-stone-400" />
                        <span>{student.parentMobile}</span>
                      </div>
                      <span className="text-[10px] text-stone-400 block">{student.fatherName || 'Guardian'}</span>
                    </td>

                    {/* Fee Status */}
                    <td className="py-3.5 px-3">
                      <div className="font-mono font-bold text-xs">
                        {(student.feeBalanceDue || 0) <= 0 ? (
                          <span className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md text-[10px] border border-emerald-200">
                            CLEARED
                          </span>
                        ) : (
                          <span className="text-red-700 bg-red-50 px-2 py-0.5 rounded-md text-[10px] border border-red-200">
                            DUE: ₹{(student.feeBalanceDue || 0).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-stone-400 block mt-0.5">
                        Paid: ₹{(student.totalFeePaid || 0).toLocaleString('en-IN')}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-3">
                      <button
                        onClick={() =>
                          updateStudent(student.id, {
                            status: student.status === 'active' ? 'inactive' : 'active'
                          })
                        }
                        title="Click to toggle Active / Inactive"
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md uppercase cursor-pointer transition-colors ${
                          student.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {student.status}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {onNavigateToFeeCounter && (
                          <button
                            onClick={() => onNavigateToFeeCounter(student.id)}
                            className="p-1.5 hover:bg-emerald-50 text-emerald-700 rounded-lg transition-colors cursor-pointer"
                            title="Collect Fee"
                          >
                            <CreditCard className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => openEditStudent(student)}
                          className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors cursor-pointer"
                          title="Edit Student Details"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setSelectedStudentForIdCard(student)}
                          className="p-1.5 hover:bg-[#FAF7F0] text-[#C88A35] rounded-lg transition-colors cursor-pointer"
                          title="View Student ID Card"
                        >
                          <IdCard className="w-4 h-4" />
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm(`Are you sure you want to delete student ${student.name}?`)) {
                              await deleteStudent(student.id);
                              await loadFeeData();
                            }
                          }}
                          className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors cursor-pointer"
                          title="Delete Student"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* STUDENT ID CARD MODAL */}
      {selectedStudentForIdCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <IdCard className="w-4 h-4 text-emerald-600" />
                Student Identity Card
              </h3>
              <button
                onClick={() => setSelectedStudentForIdCard(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Printable ID Card Container */}
            <div className="border-2 border-emerald-600 rounded-2xl overflow-hidden shadow-md bg-white text-gray-800 p-5 relative">
              {/* Header */}
              <div className="text-center pb-3 border-b-2 border-emerald-600">
                <h4 className="font-black text-sm uppercase tracking-tight text-slate-900">
                  {shopProfile.shopName && !shopProfile.shopName.toLowerCase().includes('retail') ? shopProfile.shopName : 'WebRajya Tuition'}
                </h4>
                <p className="text-[9px] text-emerald-700 font-bold uppercase">{shopProfile.tagline}</p>
                <p className="text-[9px] text-gray-500 font-mono mt-0.5">{shopProfile.phone}</p>
              </div>

              {/* Photo & Main Details */}
              <div className="flex gap-4 items-center my-4">
                <div className="w-20 h-24 bg-gray-100 border border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 shrink-0">
                  <Users className="w-8 h-8 opacity-40 mb-1" />
                  <span className="text-[8px]">Photo</span>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-gray-900 text-sm">{selectedStudentForIdCard.name}</div>
                  <div className="text-[10px] text-gray-600 font-mono">
                    ID: <strong className="text-emerald-800">{selectedStudentForIdCard.enrollmentNo}</strong>
                  </div>
                  <div className="text-[10px] text-gray-600">
                    Class: <span className="font-medium text-gray-900">{selectedStudentForIdCard.standard}</span>
                  </div>
                  <div className="text-[10px] text-gray-600">
                    Roll: <span className="font-mono">{selectedStudentForIdCard.rollNo || 'N/A'}</span> • Blood: {selectedStudentForIdCard.bloodGroup || 'B+'}
                  </div>
                  <div className="text-[10px] text-gray-600 font-mono">
                    Parent: {selectedStudentForIdCard.parentMobile}
                  </div>
                </div>
              </div>

              {/* Barcode & Footer */}
              <div className="pt-2 border-t border-dashed border-gray-300 flex items-center justify-between">
                <div className="text-[8px] text-gray-400 font-mono">
                  VALID: 2026-2027<br />
                  Emergency: {shopProfile.phone}
                </div>
                <div className="text-right">
                  <div className="h-6 border-b border-gray-400 w-20 mb-0.5"></div>
                  <span className="text-[8px] text-gray-500 block">Director Signature</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedStudentForIdCard(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
