import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  User,
  CreditCard,
  QrCode,
  DollarSign,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Clock,
  Smartphone,
  Share2,
  Calendar,
  Phone,
  BookOpen,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  Edit,
  Trash2,
  Plus,
  X
} from 'lucide-react';
import { useStudentStore } from '../../store/useStudentStore';
import { useFeeStore } from '../../store/useFeeStore';
import { useCourseStore } from '../../store/useCourseStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { Student, FeePlan, FeeReceipt, FeePaymentMode, FeeInstallmentSchedule } from '../../types';
import { FeeReceiptModal } from './FeeReceiptModal';
import { sendFeeDueReminderWhatsApp } from '../../lib/coachingWhatsApp';

interface FeeCounterSectionProps {
  initialStudentId?: string | null;
  onNavigate?: (section: 'students' | 'attendance' | 'defaulters') => void;
}

export function FeeCounterSection({ initialStudentId, onNavigate }: FeeCounterSectionProps) {
  const { students, searchStudents, loadStudents } = useStudentStore();
  const {
    feePlans,
    feeReceipts,
    loadFeeData,
    collectFee,
    createFeePlanForStudent,
    updateFeePlan,
    deleteFeePlan,
    updateReceipt,
    deleteReceipt
  } = useFeeStore();
  const { courses, loadCoursesAndBatches } = useCourseStore();
  const { shopProfile } = useSettingsStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(initialStudentId || null);
  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  useEffect(() => {
    if (initialStudentId) {
      setSelectedStudentId(initialStudentId);
    }
  }, [initialStudentId]);

  const [selectedInstallmentIds, setSelectedInstallmentIds] = useState<string[]>([]);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [lateFine, setLateFine] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<FeePaymentMode>('upi');
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showExtraOptions, setShowExtraOptions] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<FeeReceipt | null>(null);

  // Edit Receipt Modal state
  const [editingReceipt, setEditingReceipt] = useState<FeeReceipt | null>(null);
  const [editReceiptMode, setEditReceiptMode] = useState<FeePaymentMode>('upi');
  const [editReceiptRef, setEditReceiptRef] = useState('');
  const [editReceiptNotes, setEditReceiptNotes] = useState('');
  const [editReceiptDate, setEditReceiptDate] = useState('');

  // Edit Fee Plan Modal state
  const [isEditPlanOpen, setIsEditPlanOpen] = useState(false);
  const [editableInstallments, setEditableInstallments] = useState<FeeInstallmentSchedule[]>([]);
  const [customPlanAmount, setCustomPlanAmount] = useState<number>(15000);
  const [customPlanInstallments, setCustomPlanInstallments] = useState<number>(1);

  // Initialize data
  useEffect(() => {
    (async () => {
      await loadStudents();
      await loadFeeData();
      await loadCoursesAndBatches();
    })();
  }, []);

  // Filter students based on search query
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchStudents(searchQuery).slice(0, 6);
  }, [searchQuery, students]);

  // Current student's fee plan
  const studentFeePlan = useMemo(() => {
    if (!selectedStudent) return null;
    return feePlans.find((p) => p.studentId === selectedStudent.id) || null;
  }, [selectedStudent, feePlans]);

  // Whenever a student is selected, pre-select their first pending/overdue installment
  useEffect(() => {
    if (selectedStudent && studentFeePlan) {
      const firstPending = studentFeePlan.installments.find((i) => i.status !== 'paid');
      if (firstPending) {
        setSelectedInstallmentIds([firstPending.id]);
        setCustomAmount(String(firstPending.balanceAmount));
      } else {
        setSelectedInstallmentIds([]);
        setCustomAmount('0');
      }
    } else {
      setSelectedInstallmentIds([]);
      setCustomAmount('');
    }
  }, [selectedStudent, studentFeePlan]);

  // Calculate total base payable from selected installments
  const basePayableAmount = useMemo(() => {
    if (customAmount && Number(customAmount) > 0) {
      return Number(customAmount);
    }
    if (!studentFeePlan) return 0;
    return studentFeePlan.installments
      .filter((i) => selectedInstallmentIds.includes(i.id))
      .reduce((sum, i) => sum + i.balanceAmount, 0);
  }, [selectedInstallmentIds, studentFeePlan, customAmount]);

  const netPayable = Math.max(0, basePayableAmount + lateFine - discountAmount);
  const [debouncedQrAmount, setDebouncedQrAmount] = useState(netPayable);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQrAmount(netPayable);
    }, 400);
    return () => clearTimeout(timer);
  }, [netPayable]);

  // Generate UPI payment QR URL (debounced so typing never triggers HTTP requests per keystroke)
  const upiQrUrl = useMemo(() => {
    const upiId = shopProfile.upiId || 'webrajyatuition@upi';
    const payeeName = encodeURIComponent(
      shopProfile.shopName && !shopProfile.shopName.toLowerCase().includes('retail')
        ? shopProfile.shopName
        : 'WebRajya Tuition'
    );
    const note = encodeURIComponent(`Fee-${selectedStudent?.enrollmentNo || 'Receipt'}`);
    const upiUri = `upi://pay?pa=${upiId}&pn=${payeeName}&am=${debouncedQrAmount}&cu=INR&tn=${note}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUri)}`;
  }, [shopProfile, debouncedQrAmount, selectedStudent]);

  const handleSelectStudent = (student: Student) => {
    setSelectedStudentId(student.id);
    setSearchQuery('');
  };

  const handleToggleInstallment = (id: string, _balance: number) => {
    setSelectedInstallmentIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      // update custom amount to sum of selected
      if (studentFeePlan) {
        const total = studentFeePlan.installments
          .filter((i) => next.includes(i.id))
          .reduce((sum, i) => sum + i.balanceAmount, 0);
        setCustomAmount(String(total));
      }
      return next;
    });
  };

  const handleCreateDefaultPlan = async () => {
    if (!selectedStudent) return;
    const fallbackCourse = {
      id: 'course-custom-' + Date.now(),
      code: 'CUSTOM',
      name: `${selectedStudent.standard} Tuition Fee`,
      standard: selectedStudent.standard,
      stream: selectedStudent.stream || 'General',
      subjects: [],
      durationMonths: 12,
      totalFee: Number(customPlanAmount) || 0,
      admissionFee: 0,
      installmentCount: Math.max(1, Number(customPlanInstallments) || 1),
      isActive: true,
      createdAt: new Date().toISOString()
    };
    await createFeePlanForStudent(selectedStudent, fallbackCourse);
  };

  const openEditReceiptModal = (receipt: FeeReceipt) => {
    setEditingReceipt(receipt);
    setEditReceiptMode(receipt.paymentMode);
    setEditReceiptRef(receipt.transactionRef || '');
    setEditReceiptNotes(receipt.notes || '');
    setEditReceiptDate(receipt.paymentDate);
  };

  const handleSaveReceiptEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReceipt) return;
    await updateReceipt(editingReceipt.id, {
      paymentMode: editReceiptMode,
      transactionRef: editReceiptRef,
      notes: editReceiptNotes,
      paymentDate: editReceiptDate
    });
    setEditingReceipt(null);
  };

  const openEditPlanModal = () => {
    if (!studentFeePlan) return;
    setEditableInstallments(studentFeePlan.installments.map((i) => ({ ...i })));
    setIsEditPlanOpen(true);
  };

  const handleSavePlanEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentFeePlan) return;
    const normalized = editableInstallments.map((inst, idx) => {
      const amount = Math.max(0, Number(inst.amount) || 0);
      const balanceAmount = Math.max(0, amount - inst.paidAmount);
      const status: FeeInstallmentSchedule['status'] =
        balanceAmount === 0 && amount > 0 ? 'paid' : inst.paidAmount > 0 ? 'partial' : 'pending';
      return {
        ...inst,
        installmentNumber: idx + 1,
        amount,
        balanceAmount,
        status
      };
    });
    await updateFeePlan(studentFeePlan.id, { installments: normalized });
    setIsEditPlanOpen(false);
  };

  const handleCollectFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || netPayable <= 0) return;

    setIsSubmitting(true);
    try {
      const titles = studentFeePlan
        ? studentFeePlan.installments
            .filter((i) => selectedInstallmentIds.includes(i.id))
            .map((i) => i.title)
        : ['Fee Payment'];

      const receipt = await collectFee({
        studentId: selectedStudent.id,
        installmentIds: selectedInstallmentIds,
        installmentTitles: titles.length > 0 ? titles : ['Custom Fee Payment'],
        amountPaid: Number(customAmount) || basePayableAmount,
        lateFine,
        discountAmount,
        paymentMode,
        paymentDate,
        transactionRef,
        notes,
        collectedBy: 'Fee Counter Staff'
      });

      setActiveReceipt(receipt);

      // Reset selection
      setTransactionRef('');
      setNotes('');
      setLateFine(0);
      setDiscountAmount(0);
    } catch (err: any) {
      alert('Error collecting fee: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const { totalStudentsCount, totalCollectedSum, totalPendingSum } = useMemo(() => {
    let activeCount = 0;
    let collected = 0;
    let pending = 0;
    for (const s of students) {
      if (s.status !== 'inactive') activeCount++;
      collected += s.totalFeePaid || 0;
      pending += s.feeBalanceDue || 0;
    }
    return { totalStudentsCount: activeCount, totalCollectedSum: collected, totalPendingSum: pending };
  }, [students]);

  return (
    <div className="space-y-5">
      {/* Simple Teacher Overview Strip */}
      {!selectedStudent && (
        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onNavigate?.('students')}
            className="bg-white rounded-2xl border border-stone-200/80 p-3.5 sm:p-4 shadow-xs text-left hover:border-[#C88A35] transition-colors cursor-pointer"
          >
            <span className="text-[11px] text-stone-500 font-semibold block">Total Students</span>
            <span className="font-mono text-xl sm:text-2xl font-black text-stone-900">{totalStudentsCount}</span>
          </button>
          <div className="bg-white rounded-2xl border border-stone-200/80 p-3.5 sm:p-4 shadow-xs">
            <span className="text-[11px] text-emerald-700 font-semibold block">Fees Collected</span>
            <span className="font-mono text-xl sm:text-2xl font-black text-emerald-700">
              ₹{totalCollectedSum.toLocaleString('en-IN')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate?.('defaulters')}
            className="bg-white rounded-2xl border border-stone-200/80 p-3.5 sm:p-4 shadow-xs text-left hover:border-red-300 transition-colors cursor-pointer"
          >
            <span className="text-[11px] text-red-700 font-semibold block">Pending Fees</span>
            <span className="font-mono text-xl sm:text-2xl font-black text-red-600">
              ₹{totalPendingSum.toLocaleString('en-IN')}
            </span>
          </button>
        </div>
      )}

      {/* Top Banner / Student Finder */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-stone-900 flex items-center gap-2">
              <Receipt className="w-6 h-6 text-[#C88A35]" />
              Collect Fees
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Tap a student below, enter the amount, and send the receipt on WhatsApp
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-96">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Search student by Name, Roll No, Phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-[#C88A35]/25 focus:border-[#C88A35] transition-all"
              />
            </div>

            {/* Autocomplete Dropdown */}
            {filteredStudents.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl border border-stone-200 shadow-xl z-30 divide-y divide-stone-100 overflow-hidden">
                {filteredStudents.map((student) => (
                  <button
                    key={student.id}
                    onClick={() => handleSelectStudent(student)}
                    className="w-full px-4 py-3 text-left hover:bg-[#FAF7F0] flex items-center justify-between transition-colors"
                  >
                    <div>
                      <div className="font-semibold text-stone-900 text-sm flex items-center gap-2">
                        <span>{student.name}</span>
                        <span className="text-xs font-mono font-normal bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded">
                          {student.enrollmentNo}
                        </span>
                      </div>
                      <div className="text-xs text-stone-500 flex items-center gap-3 mt-0.5">
                        <span>{student.standard}</span>
                        <span>•</span>
                        <span>Parent: {student.parentMobile}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-stone-400 block">Due Balance</span>
                      <span className="font-mono font-bold text-xs text-red-600">
                        ₹{(student.feeBalanceDue || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedStudent ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Student Details Card (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#14213D] to-[#253966] text-[#E0A96D] flex items-center justify-center font-bold text-lg shadow-sm border border-[#C88A35]/30">
                    {selectedStudent.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-stone-900 text-base">{selectedStudent.name}</h3>
                    <p className="text-xs font-mono text-[#C88A35] font-semibold">{selectedStudent.enrollmentNo}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedStudentId(null)}
                  className="text-xs text-stone-400 hover:text-stone-700 bg-stone-100 hover:bg-stone-200 px-2 py-1 rounded-md transition-colors cursor-pointer"
                >
                  Change
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-100 text-xs">
                <div className="p-2.5 bg-stone-50 rounded-lg">
                  <span className="text-stone-400 block text-[10px]">CLASS / AGE</span>
                  <span className="font-medium text-stone-800">
                    {selectedStudent.standard} {selectedStudent.age ? `• ${selectedStudent.age} yrs` : ''}
                  </span>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-lg">
                  <span className="text-stone-400 block text-[10px]">ENROLLED / FEE CYCLE</span>
                  <span className="font-mono font-medium text-stone-800 text-[11px]">
                    {selectedStudent.feeStartDate || selectedStudent.enrollmentDate || selectedStudent.joiningDate}
                    {selectedStudent.feeEndDate ? ` → ${selectedStudent.feeEndDate}` : ''}
                  </span>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-lg">
                  <span className="text-stone-400 block text-[10px]">PARENT PHONE</span>
                  <span className="font-mono font-medium text-stone-800">{selectedStudent.parentMobile}</span>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-lg">
                  <span className="text-stone-400 block text-[10px]">SUBJECTS</span>
                  <span className="font-medium text-stone-800 truncate block">
                    {selectedStudent.subjects && selectedStudent.subjects.length > 0
                      ? selectedStudent.subjects.map((s) => s.name).join(', ')
                      : 'All / Custom'}
                  </span>
                </div>
              </div>

              {/* Fee Financial Summary Card */}
              <div className="p-4 bg-gradient-to-br from-[#14213D] to-[#1C2C4E] rounded-xl text-white space-y-3 border border-[#0A1220]">
                <div className="flex justify-between items-center text-xs text-stone-300">
                  <span>Assigned Total Fee</span>
                  <span className="font-mono font-bold text-white">
                    ₹{(selectedStudent.totalFeeAssigned || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs text-stone-300">
                  <span>Total Paid So Far</span>
                  <span className="font-mono font-semibold text-emerald-400">
                    ₹{(selectedStudent.totalFeePaid || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="pt-2 border-t border-stone-700/80 flex justify-between items-center">
                  <span className="text-xs font-semibold text-[#E0A96D]">Remaining Balance</span>
                  <span className="font-mono text-lg font-bold text-[#F3C58B]">
                    ₹{(selectedStudent.feeBalanceDue || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                {(selectedStudent.feeBalanceDue || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextDue = studentFeePlan?.installments.find((i) => i.status !== 'paid')?.dueDate || 'Immediate';
                      sendFeeDueReminderWhatsApp(selectedStudent, selectedStudent.feeBalanceDue || 0, nextDue, shopProfile);
                    }}
                    className="w-full py-2 bg-[#C88A35] hover:bg-[#B37929] text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Send Due Reminder on WhatsApp
                  </button>
                )}
              </div>
            </div>

            {/* Recent Receipts For This Student */}
            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gray-400" />
                Previous Receipts
              </h4>
              {feeReceipts.filter((r) => r.studentId === selectedStudent.id).length === 0 ? (
                <p className="text-xs text-gray-400 italic py-2">No previous receipts recorded yet.</p>
              ) : (
                <div className="divide-y divide-gray-100 max-h-56 overflow-y-auto">
                  {feeReceipts
                    .filter((r) => r.studentId === selectedStudent.id)
                    .map((receipt) => (
                      <div key={receipt.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-mono font-semibold text-gray-800">{receipt.receiptNumber}</span>
                          <span className="text-gray-400 block text-[10px]">{receipt.paymentDate}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-emerald-700 mr-1">
                            ₹{receipt.netReceived.toLocaleString('en-IN')}
                          </span>
                          <button
                            onClick={() => setActiveReceipt(receipt)}
                            className="p-1 hover:bg-emerald-50 rounded text-emerald-700 hover:text-emerald-900 cursor-pointer"
                            title="View & Send on WhatsApp"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openEditReceiptModal(receipt)}
                            className="p-1 hover:bg-blue-50 rounded text-gray-400 hover:text-blue-600 cursor-pointer"
                            title="Edit Receipt"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete receipt ${receipt.receiptNumber} (₹${receipt.netReceived})? This will restore the due balance.`)) {
                                deleteReceipt(receipt.id);
                              }
                            }}
                            className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 cursor-pointer"
                            title="Delete Receipt"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Fee Installment Selector & Settlement Form (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs">
              <h3 className="font-bold text-gray-900 text-base mb-4 flex flex-wrap items-center justify-between gap-2">
                <span>Select Fee Installments to Clear</span>
                {studentFeePlan && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-normal text-gray-500">
                      Plan: <strong className="text-gray-800">{studentFeePlan.courseName}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={openEditPlanModal}
                      className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      title="Edit Installments or Fee Plan"
                    >
                      <Edit className="w-3 h-3" />
                      Edit Plan
                    </button>
                  </div>
                )}
              </h3>

              {!studentFeePlan ? (
                <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-xl p-6 space-y-3">
                  <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                  <h4 className="font-semibold text-gray-800 text-sm">No Fee Structure Assigned Yet</h4>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto">
                    Enter the total fee and number of installments you want for this student.
                  </p>
                  <div className="max-w-sm mx-auto grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-1">Total Fee (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={customPlanAmount || ''}
                        onChange={(e) => setCustomPlanAmount(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-center font-mono font-bold text-sm"
                        placeholder="e.g. 12000"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-1">Installments</label>
                      <select
                        value={customPlanInstallments}
                        onChange={(e) => setCustomPlanInstallments(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-xs font-semibold"
                      >
                        <option value={1}>1 (One-Time)</option>
                        <option value={2}>2 Installments</option>
                        <option value={3}>3 Installments</option>
                        <option value={4}>4 Installments</option>
                        <option value={6}>6 Installments</option>
                        <option value={12}>12 (Monthly)</option>
                      </select>
                    </div>
                  </div>
                  <button
                    onClick={handleCreateDefaultPlan}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-medium transition-all cursor-pointer"
                  >
                    Create Custom Fee Plan
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Installments Table */}
                  <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
                    {studentFeePlan.installments.map((inst) => {
                      const isSelected = selectedInstallmentIds.includes(inst.id);
                      const isPaid = inst.status === 'paid';
                      const isOverdue =
                        !isPaid && inst.dueDate < new Date().toISOString().split('T')[0];

                      return (
                        <label
                          key={inst.id}
                          className={`flex items-center justify-between p-3.5 transition-colors cursor-pointer select-none ${
                            isPaid
                              ? 'bg-stone-50/60 opacity-60 cursor-not-allowed'
                              : isSelected
                              ? 'bg-[#FAF7F0] border-l-4 border-l-[#C88A35]'
                              : 'hover:bg-stone-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              disabled={isPaid}
                              checked={isSelected}
                              onChange={() => handleToggleInstallment(inst.id, inst.balanceAmount)}
                              className="rounded border-stone-300 text-[#C88A35] focus:ring-[#C88A35] w-4 h-4"
                            />
                            <div>
                              <div className="font-semibold text-stone-800 text-sm flex items-center gap-2">
                                <span>{inst.title}</span>
                                {isPaid ? (
                                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                                    PAID
                                  </span>
                                ) : isOverdue ? (
                                  <span className="text-[10px] font-semibold bg-red-100 text-red-800 px-2 py-0.5 rounded-md flex items-center gap-1">
                                    <ShieldAlert className="w-2.5 h-2.5" /> OVERDUE
                                  </span>
                                ) : null}
                              </div>
                              <span className="text-xs text-stone-400 block mt-0.5">
                                Due Date: {inst.dueDate} {inst.paidAmount > 0 && `(Paid ₹${inst.paidAmount})`}
                              </span>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-xs text-stone-400 block">Balance</span>
                            <span className="font-mono font-bold text-sm text-stone-900">
                              ₹{inst.balanceAmount.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {/* Payment Details Form (Simple Teacher Mode) */}
                  <form onSubmit={handleCollectFee} className="space-y-4 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-stone-700">
                            Amount Received (₹) *
                          </label>
                          {(selectedStudent.feeBalanceDue || 0) > 0 && (
                            <button
                              type="button"
                              onClick={() => setCustomAmount(String(selectedStudent.feeBalanceDue || 0))}
                              className="text-[10px] font-bold text-[#C88A35] hover:underline cursor-pointer"
                            >
                              Fill Full Due (₹{(selectedStudent.feeBalanceDue || 0).toLocaleString('en-IN')})
                            </button>
                          )}
                        </div>
                        <input
                          type="number"
                          value={customAmount}
                          onChange={(e) => setCustomAmount(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl font-mono font-bold text-[#14213D] focus:outline-hidden focus:ring-2 focus:ring-[#C88A35]/25 focus:border-[#C88A35] text-base"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Payment Date
                        </label>
                        <input
                          type="date"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-[#C88A35]/25"
                          required
                        />
                      </div>
                    </div>

                    {/* Simple Payment Mode Selector */}
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                        How did they pay?
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(['cash', 'upi'] as FeePaymentMode[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setPaymentMode(mode)}
                            className={`py-2.5 px-4 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                              paymentMode === mode
                                ? 'bg-[#14213D] text-[#E0A96D] border-[#14213D] shadow-xs'
                                : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                            }`}
                          >
                            {mode === 'cash' ? '💵 Cash' : '📱 UPI / Online'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Extra Options Toggle */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowExtraOptions((prev) => !prev)}
                        className="text-xs font-semibold text-[#C88A35] hover:text-[#B37929] cursor-pointer"
                      >
                        {showExtraOptions ? '− Hide Extra Options' : '+ Extra Options (Fine, Discount, Card/Cheque, Note)'}
                      </button>

                      {showExtraOptions && (
                        <div className="mt-3 p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                          <div className="grid grid-cols-3 gap-2">
                            {(['card', 'cheque', 'netbanking'] as FeePaymentMode[]).map((mode) => (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => setPaymentMode(mode)}
                                className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold uppercase cursor-pointer ${
                                  paymentMode === mode
                                    ? 'bg-[#14213D] text-[#E0A96D] border-[#14213D]'
                                    : 'bg-white border-stone-200 text-stone-700'
                                }`}
                              >
                                {mode}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                                Late Fine / Extra (₹)
                              </label>
                              <input
                                type="number"
                                value={lateFine || ''}
                                onChange={(e) => setLateFine(Number(e.target.value) || 0)}
                                placeholder="0"
                                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white font-mono text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                                Discount / Concession (₹)
                              </label>
                              <input
                                type="number"
                                value={discountAmount || ''}
                                onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                                placeholder="0"
                                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white font-mono text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                                Reference / Cheque No
                              </label>
                              <input
                                type="text"
                                placeholder="Optional UTR / Cheque #"
                                value={transactionRef}
                                onChange={(e) => setTransactionRef(e.target.value)}
                                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white font-mono text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                                Note / Remark
                              </label>
                              <input
                                type="text"
                                placeholder="Optional note"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white text-xs"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Dynamic UPI QR Code Display if UPI is selected */}
                    {paymentMode === 'upi' && netPayable > 0 && (
                      <div className="p-4 bg-[#FAF7F0] border border-[#E5E1DA] rounded-xl flex flex-col sm:flex-row items-center gap-4">
                        <div className="bg-white p-2 rounded-lg shadow-xs border border-stone-200">
                          <img
                            src={upiQrUrl}
                            alt="UPI QR Code"
                            className="w-28 h-28 object-contain"
                          />
                        </div>
                        <div className="space-y-1 text-center sm:text-left">
                          <span className="text-xs font-bold text-[#14213D] flex items-center gap-1.5 justify-center sm:justify-start">
                            <QrCode className="w-4 h-4 text-[#C88A35]" />
                            Scan with GPay, PhonePe, Paytm
                          </span>
                          <p className="text-xs text-stone-600">
                            UPI ID: <strong className="font-mono text-[#14213D]">{shopProfile.upiId || 'webrajyatuition@upi'}</strong>
                          </p>
                          <p className="text-[11px] text-stone-500">
                            Amount ₹{netPayable.toLocaleString('en-IN')} will be pre-filled.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Total Net Settlement Summary & Submit */}
                    <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <span className="text-xs text-stone-500 block">Total Net Collection</span>
                        <span className="font-mono text-2xl font-black text-[#14213D]">
                          ₹{netPayable.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting || netPayable <= 0}
                        className="w-full sm:w-auto px-8 py-3 bg-[#C88A35] hover:bg-[#B37929] active:scale-98 disabled:opacity-50 text-white rounded-xl font-bold shadow-md shadow-[#C88A35]/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <Smartphone className="w-5 h-5" />
                        {isSubmitting ? 'Recording Payment...' : 'Collect Fee & Send WhatsApp Receipt'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Empty State: Instant 1-Tap Student List */
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-stone-900">Tap a Student to Collect Fee</h3>
              <p className="text-xs text-stone-500">
                Choose any student below or search by name or mobile number above
              </p>
            </div>
            {onNavigate && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('students')}
                  className="px-3.5 py-2 bg-[#C88A35] hover:bg-[#B37929] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Student
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('attendance')}
                  className="px-3.5 py-2 bg-[#14213D] hover:bg-[#1E3158] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#E0A96D]" />
                  Attendance
                </button>
              </div>
            )}
          </div>

          {students.length === 0 ? (
            <div className="py-10 text-center border-2 border-dashed border-stone-200 rounded-xl space-y-2">
              <User className="w-8 h-8 text-stone-400 mx-auto" />
              <p className="text-sm font-semibold text-stone-700">No students added yet</p>
              <p className="text-xs text-stone-500">Add your first student to start collecting fees.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {students.slice(0, 24).map((s) => {
                const due = s.feeBalanceDue || 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedStudentId(s.id)}
                    className="p-3 bg-stone-50 hover:bg-[#FAF7F0] border border-stone-200 hover:border-[#C88A35] rounded-xl text-left transition-all flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-stone-900 truncate">{s.name}</div>
                      <div className="text-[11px] text-stone-500">{s.standard} • {s.parentMobile}</div>
                    </div>
                    <span
                      className={`text-[11px] font-mono font-bold px-2 py-1 rounded-lg shrink-0 ${
                        due > 0
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {due > 0 ? `Due ₹${due.toLocaleString('en-IN')}` : 'Paid ✓'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit Receipt Modal */}
      {editingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 bg-[#14213D] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Edit Receipt: {editingReceipt.receiptNumber}</h3>
              <button onClick={() => setEditingReceipt(null)} className="text-stone-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveReceiptEdit} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">Payment Date</label>
                <input
                  type="date"
                  value={editReceiptDate}
                  onChange={(e) => setEditReceiptDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  required
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-1">Payment Mode</label>
                <select
                  value={editReceiptMode}
                  onChange={(e) => setEditReceiptMode(e.target.value as FeePaymentMode)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white uppercase font-semibold"
                >
                  {(['upi', 'cash', 'card', 'cheque', 'netbanking'] as FeePaymentMode[]).map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-1">Transaction Ref / UTR</label>
                <input
                  type="text"
                  value={editReceiptRef}
                  onChange={(e) => setEditReceiptRef(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-1">Notes / Remarks</label>
                <input
                  type="text"
                  value={editReceiptNotes}
                  onChange={(e) => setEditReceiptNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                />
              </div>
              <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingReceipt(null)}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-gray-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold cursor-pointer"
                >
                  Save Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Fee Plan Modal */}
      {isEditPlanOpen && studentFeePlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-[#14213D] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Edit Fee Plan: {selectedStudent?.name}</h3>
              <button onClick={() => setIsEditPlanOpen(false)} className="text-stone-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePlanEdit} className="p-5 overflow-y-auto flex-1 space-y-3 text-xs">
              {editableInstallments.map((inst, idx) => (
                <div key={inst.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 bg-gray-50 rounded-xl border border-gray-200">
                  <div className="sm:col-span-5">
                    <label className="text-[10px] text-gray-500 block">Installment Title</label>
                    <input
                      type="text"
                      value={inst.title}
                      onChange={(e) => {
                        const next = [...editableInstallments];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setEditableInstallments(next);
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white"
                      required
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-[10px] text-gray-500 block">Due Date</label>
                    <input
                      type="date"
                      value={inst.dueDate}
                      onChange={(e) => {
                        const next = [...editableInstallments];
                        next[idx] = { ...next[idx], dueDate: e.target.value };
                        setEditableInstallments(next);
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white"
                      required
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-[10px] text-gray-500 block">Amount (₹)</label>
                    <input
                      type="number"
                      min={inst.paidAmount}
                      value={inst.amount}
                      onChange={(e) => {
                        const next = [...editableInstallments];
                        next[idx] = { ...next[idx], amount: Number(e.target.value) || 0 };
                        setEditableInstallments(next);
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white font-mono font-bold"
                      required
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end pt-3 sm:pt-0">
                    {inst.paidAmount === 0 && (
                      <button
                        type="button"
                        onClick={() => setEditableInstallments((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        title="Remove Installment"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  if (!selectedStudent) return;
                  setEditableInstallments((prev) => [
                    ...prev,
                    {
                      id: `inst-${studentFeePlan.id}-${Date.now()}`,
                      studentId: selectedStudent.id,
                      courseId: studentFeePlan.courseId,
                      installmentNumber: prev.length + 1,
                      title: `Installment ${prev.length + 1}`,
                      dueDate: new Date().toISOString().split('T')[0],
                      amount: 0,
                      paidAmount: 0,
                      balanceAmount: 0,
                      status: 'pending'
                    }
                  ]);
                }}
                className="w-full py-2 border-2 border-dashed border-gray-300 hover:border-emerald-400 text-gray-600 hover:text-emerald-700 rounded-xl font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Installment
              </button>

              <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    if (confirm('Delete this entire fee plan? Existing receipts will remain in history.')) {
                      await deleteFeePlan(studentFeePlan.id);
                      setIsEditPlanOpen(false);
                    }
                  }}
                  className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Plan
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditPlanOpen(false)}
                    className="px-4 py-2 border border-gray-300 rounded-xl text-gray-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold cursor-pointer"
                  >
                    Save Fee Plan
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fee Receipt Preview & Print Modal */}
      {activeReceipt && (
        <FeeReceiptModal
          receipt={activeReceipt}
          profile={shopProfile}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
