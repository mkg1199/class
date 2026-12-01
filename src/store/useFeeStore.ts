import { create } from 'zustand';
import { FeePlan, FeeReceipt, FeeInstallmentSchedule, Student, Course } from '../types';
import { db } from '../lib/db';
import { INITIAL_FEE_PLANS } from '../lib/seedData';
import { useStudentStore } from './useStudentStore';

interface CollectFeeParams {
  studentId: string;
  installmentIds: string[];
  installmentTitles: string[];
  amountPaid: number;
  lateFine?: number;
  discountAmount?: number;
  paymentMode: 'cash' | 'upi' | 'card' | 'cheque' | 'netbanking';
  paymentDate?: string;
  transactionRef?: string;
  bankName?: string;
  chequeDate?: string;
  notes?: string;
  collectedBy?: string;
}

interface FeeState {
  feePlans: FeePlan[];
  feeReceipts: FeeReceipt[];
  isLoading: boolean;
  error: string | null;

  loadFeeData: () => Promise<void>;
  createFeePlanForStudent: (
    student: Student,
    course: Course,
    scholarshipPct?: number,
    scholarshipReason?: string,
    customInstallments?: { title: string; dueDate: string; amount: number }[]
  ) => Promise<FeePlan>;
  updateFeePlan: (id: string, updates: Partial<FeePlan>) => Promise<void>;
  deleteFeePlan: (id: string) => Promise<void>;
  collectFee: (params: CollectFeeParams) => Promise<FeeReceipt>;
  updateReceipt: (id: string, updates: Partial<Pick<FeeReceipt, 'paymentMode' | 'transactionRef' | 'notes' | 'paymentDate'>>) => Promise<void>;
  deleteReceipt: (id: string) => Promise<void>;
  getFeePlanByStudentId: (studentId: string) => FeePlan | undefined;
  getReceiptsByStudentId: (studentId: string) => FeeReceipt[];
  getDefaultersList: () => { student: Student; plan?: FeePlan; overdueAmount: number }[];
  generateNextReceiptNumber: () => Promise<string>;
}

export const useFeeStore = create<FeeState>((set, get) => ({
  feePlans: [],
  feeReceipts: [],
  isLoading: false,
  error: null,

  loadFeeData: async () => {
    set({ isLoading: true, error: null });
    try {
      const localPlans = await db.feePlans.toArray();
      const localReceipts = await db.feeReceipts.toArray();

      set({
        feePlans: localPlans,
        feeReceipts: localReceipts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        isLoading: false
      });
    } catch (err: any) {
      console.error('Failed to load fee plans/receipts from Dexie:', err);
      set({ error: err?.message || 'Failed to load fee data', isLoading: false });
    }
  },

  generateNextReceiptNumber: async () => {
    const receipts = get().feeReceipts;
    const year = new Date().getFullYear();
    const count = receipts.length + 1;
    const padded = String(count).padStart(4, '0');
    return `REC-${year}-${padded}`;
  },

  createFeePlanForStudent: async (student, course, scholarshipPct = 0, scholarshipReason = '', customInstallments) => {
    const totalBaseFee = course.totalFee;
    const discountAmount = Math.round((totalBaseFee * scholarshipPct) / 100);
    const netFeePayable = totalBaseFee - discountAmount;
    const planId = 'plan-' + Date.now();

    let installments: FeeInstallmentSchedule[] = [];

    if (customInstallments && customInstallments.length > 0) {
      installments = customInstallments.map((ci, index) => ({
        id: `inst-${planId}-${index + 1}`,
        studentId: student.id,
        courseId: course.id,
        installmentNumber: index + 1,
        title: ci.title,
        dueDate: ci.dueDate,
        amount: ci.amount,
        paidAmount: 0,
        balanceAmount: ci.amount,
        status: 'pending'
      }));
    } else {
      // Auto split across course.installmentCount
      const count = Math.max(course.installmentCount || 1, 1);
      const splitAmount = Math.floor(netFeePayable / count);
      const remainder = netFeePayable - splitAmount * count;

      const startAnchor = student.feeStartDate || student.enrollmentDate || student.joiningDate;
      const baseDate = startAnchor ? new Date(startAnchor) : new Date();
      for (let i = 0; i < count; i++) {
        const dueDate = new Date(baseDate);
        dueDate.setMonth(baseDate.getMonth() + i + 1); // Next month cycle (e.g. 1 Dec -> 1 Jan)

        const amount = i === 0 ? splitAmount + remainder : splitAmount;
        installments.push({
          id: `inst-${planId}-${i + 1}`,
          studentId: student.id,
          courseId: course.id,
          installmentNumber: i + 1,
          title: count === 1 ? 'Full Fee / Cycle 1' : `Cycle ${i + 1} (${dueDate.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })})`,
          dueDate: dueDate.toISOString().split('T')[0],
          amount,
          paidAmount: 0,
          balanceAmount: amount,
          status: 'pending'
        });
      }
    }

    const newPlan: FeePlan = {
      id: planId,
      studentId: student.id,
      studentName: student.name,
      enrollmentNo: student.enrollmentNo,
      courseId: course.id,
      courseName: course.name,
      standard: student.standard,
      totalBaseFee,
      scholarshipDiscountAmount: discountAmount,
      scholarshipReason,
      netFeePayable,
      admissionFee: course.admissionFee || 0,
      installments,
      totalPaid: 0,
      balanceDue: netFeePayable,
      status: 'pending',
      academicYear: '2026-2027',
      createdAt: new Date().toISOString()
    };

    await db.feePlans.put(newPlan);
    set((state) => ({
      feePlans: [...state.feePlans, newPlan]
    }));

    // Update student's fee summary
    await useStudentStore.getState().updateStudent(student.id, {
      totalFeeAssigned: netFeePayable,
      totalFeePaid: 0,
      feeBalanceDue: netFeePayable,
      discountScholarshipPct: scholarshipPct
    });

    return newPlan;
  },

  updateFeePlan: async (id, updates) => {
    const existing = get().feePlans.find((p) => p.id === id);
    if (!existing) return;
    const installments = updates.installments ?? existing.installments;
    const netFeePayable = updates.netFeePayable ?? installments.reduce((sum, i) => sum + i.amount, 0);
    const totalPaid = installments.reduce((sum, i) => sum + i.paidAmount, 0);
    const balanceDue = Math.max(0, netFeePayable - totalPaid);
    const status = balanceDue === 0 ? 'paid' : totalPaid > 0 ? 'partial' : 'pending';

    const updated: FeePlan = {
      ...existing,
      ...updates,
      installments,
      netFeePayable,
      totalPaid,
      balanceDue,
      status,
      updatedAt: new Date().toISOString()
    };
    await db.feePlans.put(updated);
    set((state) => ({
      feePlans: state.feePlans.map((p) => (p.id === id ? updated : p))
    }));
    await useStudentStore.getState().updateStudent(existing.studentId, {
      totalFeeAssigned: netFeePayable,
      totalFeePaid: totalPaid,
      feeBalanceDue: balanceDue
    });
  },

  deleteFeePlan: async (id) => {
    const existing = get().feePlans.find((p) => p.id === id);
    if (!existing) return;
    await db.feePlans.delete(id);
    set((state) => ({
      feePlans: state.feePlans.filter((p) => p.id !== id)
    }));
    await useStudentStore.getState().updateStudent(existing.studentId, {
      totalFeeAssigned: 0,
      totalFeePaid: 0,
      feeBalanceDue: 0
    });
  },

  collectFee: async (params) => {
    const student = useStudentStore.getState().getStudentById(params.studentId);
    if (!student) throw new Error('Student not found');

    const plan = get().feePlans.find((p) => p.studentId === params.studentId);
    const receiptNumber = await get().generateNextReceiptNumber();
    const now = new Date();
    const paymentDate = params.paymentDate || now.toISOString().split('T')[0];
    const paymentTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let remainingPayment = params.amountPaid;
    let updatedInstallments = plan ? [...plan.installments] : [];

    if (plan && updatedInstallments.length > 0) {
      for (const inst of updatedInstallments) {
        if (params.installmentIds.includes(inst.id) && remainingPayment > 0) {
          const dueInThis = inst.balanceAmount;
          const payTowardsThis = Math.min(remainingPayment, dueInThis);

          inst.paidAmount += payTowardsThis;
          inst.balanceAmount = Math.max(0, inst.amount - inst.paidAmount);
          inst.status = inst.balanceAmount === 0 ? 'paid' : 'partial';
          inst.lastPaymentDate = paymentDate;

          remainingPayment -= payTowardsThis;
        }
      }

      const totalPaid = updatedInstallments.reduce((acc, curr) => acc + curr.paidAmount, 0);
      const balanceDue = Math.max(0, plan.netFeePayable - totalPaid);
      const planStatus = balanceDue === 0 ? 'paid' : totalPaid > 0 ? 'partial' : 'pending';

      const updatedPlan: FeePlan = {
        ...plan,
        installments: updatedInstallments,
        totalPaid,
        balanceDue,
        status: planStatus,
        updatedAt: now.toISOString()
      };

      await db.feePlans.put(updatedPlan);
      set((state) => ({
        feePlans: state.feePlans.map((p) => (p.id === plan.id ? updatedPlan : p))
      }));

      // Update student record balance
      await useStudentStore.getState().updateStudent(student.id, {
        totalFeePaid: totalPaid,
        feeBalanceDue: balanceDue
      });
    }

    const currentBalanceRemaining = (student.feeBalanceDue || 0) - params.amountPaid;

    const receipt: FeeReceipt = {
      id: 'receipt-' + Date.now(),
      receiptNumber,
      studentId: student.id,
      enrollmentNo: student.enrollmentNo,
      rollNo: student.rollNo,
      studentName: student.name,
      standard: student.standard,
      batchNames: student.batchIds,
      parentName: student.fatherName || 'Parent / Guardian',
      parentMobile: student.parentMobile,
      paymentDate,
      paymentTime,
      installmentIds: params.installmentIds,
      installmentTitles: params.installmentTitles,
      baseAmount: params.amountPaid,
      lateFine: params.lateFine || 0,
      discountAmount: params.discountAmount || 0,
      netReceived: params.amountPaid + (params.lateFine || 0) - (params.discountAmount || 0),
      balanceRemaining: Math.max(0, currentBalanceRemaining),
      paymentMode: params.paymentMode,
      transactionRef: params.transactionRef,
      bankName: params.bankName,
      chequeDate: params.chequeDate,
      notes: params.notes,
      collectedBy: params.collectedBy || 'Accounts Counter',
      createdAt: now.toISOString()
    };

    await db.feeReceipts.put(receipt);
    set((state) => ({
      feeReceipts: [receipt, ...state.feeReceipts]
    }));

    return receipt;
  },

  updateReceipt: async (id, updates) => {
    const existing = get().feeReceipts.find((r) => r.id === id);
    if (!existing) return;
    const updated: FeeReceipt = { ...existing, ...updates };
    await db.feeReceipts.put(updated);
    set((state) => ({
      feeReceipts: state.feeReceipts.map((r) => (r.id === id ? updated : r))
    }));
  },

  deleteReceipt: async (id) => {
    const receipt = get().feeReceipts.find((r) => r.id === id);
    if (!receipt) return;

    await db.feeReceipts.delete(id);
    set((state) => ({
      feeReceipts: state.feeReceipts.filter((r) => r.id !== id)
    }));

    // Reverse payment on the student's fee plan and student summary
    const plan = get().feePlans.find((p) => p.studentId === receipt.studentId);
    if (plan) {
      let toReverse = receipt.baseAmount;
      const updatedInstallments = [...plan.installments].map((inst) => ({ ...inst }));
      // Reverse from matching installments first, in reverse order
      for (let i = updatedInstallments.length - 1; i >= 0 && toReverse > 0; i--) {
        const inst = updatedInstallments[i];
        if (receipt.installmentIds.includes(inst.id) && inst.paidAmount > 0) {
          const deduct = Math.min(inst.paidAmount, toReverse);
          inst.paidAmount -= deduct;
          inst.balanceAmount = Math.max(0, inst.amount - inst.paidAmount);
          inst.status = inst.paidAmount === 0 ? 'pending' : inst.balanceAmount === 0 ? 'paid' : 'partial';
          toReverse -= deduct;
        }
      }
      // If any remainder (e.g. custom payment), reverse from any paid installments
      for (let i = updatedInstallments.length - 1; i >= 0 && toReverse > 0; i--) {
        const inst = updatedInstallments[i];
        if (inst.paidAmount > 0) {
          const deduct = Math.min(inst.paidAmount, toReverse);
          inst.paidAmount -= deduct;
          inst.balanceAmount = Math.max(0, inst.amount - inst.paidAmount);
          inst.status = inst.paidAmount === 0 ? 'pending' : inst.balanceAmount === 0 ? 'paid' : 'partial';
          toReverse -= deduct;
        }
      }
      await get().updateFeePlan(plan.id, { installments: updatedInstallments });
    } else {
      const student = useStudentStore.getState().getStudentById(receipt.studentId);
      if (student) {
        const newPaid = Math.max(0, (student.totalFeePaid || 0) - receipt.baseAmount);
        await useStudentStore.getState().updateStudent(student.id, {
          totalFeePaid: newPaid
        });
      }
    }
  },

  getFeePlanByStudentId: (studentId) => get().feePlans.find((p) => p.studentId === studentId),

  getReceiptsByStudentId: (studentId) => get().feeReceipts.filter((r) => r.studentId === studentId),

  getDefaultersList: () => {
    const students = useStudentStore.getState().students;
    const plans = get().feePlans;
    const today = new Date().toISOString().split('T')[0];

    const defaulters: { student: Student; plan?: FeePlan; overdueAmount: number }[] = [];

    for (const student of students) {
      if (student.status !== 'active') continue;
      const plan = plans.find((p) => p.studentId === student.id);

      if (plan) {
        // Calculate overdue installments
        const overdueAmount = plan.installments
          .filter((inst) => inst.status !== 'paid' && inst.dueDate < today)
          .reduce((sum, inst) => sum + inst.balanceAmount, 0);

        if (overdueAmount > 0 || (plan.balanceDue > 0 && student.feeBalanceDue && student.feeBalanceDue > 0)) {
          defaulters.push({
            student,
            plan,
            overdueAmount: overdueAmount > 0 ? overdueAmount : plan.balanceDue
          });
        }
      } else if (student.feeBalanceDue && student.feeBalanceDue > 0) {
        defaulters.push({
          student,
          overdueAmount: student.feeBalanceDue
        });
      }
    }

    return defaulters.sort((a, b) => b.overdueAmount - a.overdueAmount);
  }
}));
