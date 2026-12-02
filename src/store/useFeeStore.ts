import { create } from 'zustand';
import { FeePlan, FeeReceipt, FeeInstallmentSchedule, Student, Course } from '../types';
import { db } from '../lib/db';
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
  hasLoaded: boolean;
  error: string | null;

  loadFeeData: (force?: boolean) => Promise<void>;
  createFeePlanForStudent: (
    student: Student,
    course: Course,
    scholarshipPct?: number,
    scholarshipReason?: string,
    customInstallments?: { title: string; dueDate: string; amount: number }[]
  ) => Promise<FeePlan>;
  updateFeePlan: (id: string, updates: Partial<FeePlan>) => Promise<void>;
  deleteFeePlan: (id: string) => Promise<void>;
  syncStudentFeeTotal: (studentId: string, newTotalFee: number) => Promise<void>;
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
  hasLoaded: false,
  error: null,

  loadFeeData: async (force = false) => {
    if ((get().hasLoaded || get().isLoading) && !force) return;
    set({ isLoading: true, error: null });
    try {
      const localPlans = await db.feePlans.toArray();
      const localReceipts = await db.feeReceipts.toArray();

      // Auto-reconcile any existing cached negative balances or out-of-sync plans once
      if (typeof window !== 'undefined' && !localStorage.getItem('webrajya_reconcile_v1')) {
        try {
          const allStudents = await db.students.toArray();
          for (const st of allStudents) {
            const assigned = Math.max(0, st.totalFeeAssigned || 0);
            const paid = Math.max(0, st.totalFeePaid || 0);
            const safeDue = Math.max(0, assigned - paid);
            if (st.feeBalanceDue !== safeDue) {
              await db.students.update(st.id, { feeBalanceDue: safeDue });
            }
          }
          await useStudentStore.getState().loadStudents();
          localStorage.setItem('webrajya_reconcile_v1', 'true');
        } catch (_) {}
      }

      set({
        feePlans: localPlans,
        feeReceipts: localReceipts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        isLoading: false,
        hasLoaded: true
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

  syncStudentFeeTotal: async (studentId, newTotalFee) => {
    const student = useStudentStore.getState().getStudentById(studentId);
    if (!student) return;
    const targetTotal = Math.max(0, Number(newTotalFee) || 0);
    const plan = get().feePlans.find((p) => p.studentId === studentId);

    if (!plan) {
      if (targetTotal > 0) {
        await get().createFeePlanForStudent(student, {
          id: 'custom-' + Date.now(),
          code: 'CUSTOM',
          name: `${student.standard} Tuition Fee`,
          standard: student.standard,
          stream: student.stream || 'General',
          subjects: (student.subjects || []).map((s) => s.name),
          durationMonths: 12,
          totalFee: targetTotal,
          admissionFee: 0,
          installmentCount: 1,
          isActive: true,
          createdAt: new Date().toISOString()
        });
      }
      return;
    }

    const totalPaid = plan.installments.reduce((sum, i) => sum + i.paidAmount, 0);
    const effectiveTotal = Math.max(totalPaid, targetTotal);
    const remainingToAllocate = effectiveTotal - totalPaid;

    const updatedInstallments = plan.installments.map((inst) => ({ ...inst }));
    const unpaidIndices = updatedInstallments
      .map((inst, idx) => (inst.paidAmount < inst.amount || inst.status !== 'paid' ? idx : -1))
      .filter((idx) => idx !== -1);

    if (unpaidIndices.length > 0) {
      const perUnpaid = Math.floor(remainingToAllocate / unpaidIndices.length);
      const rem = remainingToAllocate - perUnpaid * unpaidIndices.length;
      unpaidIndices.forEach((idx, i) => {
        const inst = updatedInstallments[idx];
        const addAmt = i === 0 ? perUnpaid + rem : perUnpaid;
        inst.amount = inst.paidAmount + addAmt;
        inst.balanceAmount = Math.max(0, inst.amount - inst.paidAmount);
        inst.status = inst.balanceAmount === 0 ? 'paid' : inst.paidAmount > 0 ? 'partial' : 'pending';
      });
    } else if (remainingToAllocate > 0) {
      updatedInstallments.push({
        id: `inst-${plan.id}-${Date.now()}`,
        studentId,
        courseId: plan.courseId,
        installmentNumber: updatedInstallments.length + 1,
        title: `Installment ${updatedInstallments.length + 1}`,
        dueDate: new Date().toISOString().split('T')[0],
        amount: remainingToAllocate,
        paidAmount: 0,
        balanceAmount: remainingToAllocate,
        status: 'pending'
      });
    }

    await get().updateFeePlan(plan.id, {
      installments: updatedInstallments,
      netFeePayable: effectiveTotal,
      totalBaseFee: effectiveTotal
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
    const updatedInstallments = plan ? plan.installments.map((inst) => ({ ...inst })) : [];
    let computedBalanceDue = Math.max(0, (student.feeBalanceDue || 0) - params.amountPaid);

    if (plan && updatedInstallments.length > 0) {
      // 1. Apply to selected installments first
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

      // 2. If user entered an amount larger than selected installment, apply overflow to next unpaid installments
      if (remainingPayment > 0) {
        for (const inst of updatedInstallments) {
          if (inst.balanceAmount > 0 && remainingPayment > 0) {
            const payTowardsThis = Math.min(remainingPayment, inst.balanceAmount);
            inst.paidAmount += payTowardsThis;
            inst.balanceAmount = Math.max(0, inst.amount - inst.paidAmount);
            inst.status = inst.balanceAmount === 0 ? 'paid' : 'partial';
            inst.lastPaymentDate = paymentDate;
            remainingPayment -= payTowardsThis;
          }
        }
      }

      const totalPaid = updatedInstallments.reduce((acc, curr) => acc + curr.paidAmount, 0);
      const balanceDue = Math.max(0, plan.netFeePayable - totalPaid);
      computedBalanceDue = balanceDue;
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
    } else {
      const newPaid = (student.totalFeePaid || 0) + params.amountPaid;
      computedBalanceDue = Math.max(0, (student.totalFeeAssigned || 0) - newPaid);
      await useStudentStore.getState().updateStudent(student.id, {
        totalFeePaid: newPaid,
        feeBalanceDue: computedBalanceDue
      });
    }

    const currentBalanceRemaining = computedBalanceDue;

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
