import { create } from 'zustand';
import { Student } from '../types';
import { db } from '../lib/db';
import { INITIAL_STUDENTS } from '../lib/seedData';

interface StudentState {
  students: Student[];
  isLoading: boolean;
  error: string | null;

  loadStudents: () => Promise<void>;
  addStudent: (studentData: Omit<Student, 'id' | 'createdAt' | 'enrollmentNo'> & { enrollmentNo?: string }) => Promise<Student>;
  updateStudent: (id: string, updates: Partial<Student>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  getStudentById: (id: string) => Student | undefined;
  searchStudents: (term: string) => Student[];
  assignBatch: (studentId: string, batchId: string) => Promise<void>;
  removeBatch: (studentId: string, batchId: string) => Promise<void>;
  generateNextEnrollmentNo: () => Promise<string>;
}

export const useStudentStore = create<StudentState>((set, get) => ({
  students: [],
  isLoading: false,
  error: null,

  loadStudents: async () => {
    set({ isLoading: true, error: null });
    try {
      let localStudents = await db.students.toArray();
      if (
        localStudents.length === 0 &&
        typeof window !== 'undefined' &&
        !localStorage.getItem('webrajya_demo_4_seeded')
      ) {
        const now = new Date().toISOString();
        const today = now.split('T')[0];
        const pastDate = new Date(Date.now() - 15 * 86400000).toISOString().split('T')[0];
        const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

        const demoStudents: Student[] = [
          {
            id: 'demo-stu-1',
            enrollmentNo: 'WT-2026-001',
            rollNo: '01',
            name: 'Aarav Sharma',
            gender: 'male',
            standard: 'Class 10',
            schoolName: 'Delhi Public School',
            board: 'CBSE',
            fatherName: 'Rajesh Sharma',
            parentMobile: '9876543210',
            whatsappNumber: '9876543210',
            joiningDate: today,
            batchIds: [],
            status: 'active',
            discountScholarshipPct: 0,
            totalFeeAssigned: 12000,
            totalFeePaid: 6000,
            feeBalanceDue: 6000,
            createdAt: now,
            updatedAt: now
          },
          {
            id: 'demo-stu-2',
            enrollmentNo: 'WT-2026-002',
            rollNo: '02',
            name: 'Ananya Verma',
            gender: 'female',
            standard: 'Class 12',
            schoolName: 'St. Xavier High School',
            board: 'CBSE',
            fatherName: 'Suresh Verma',
            parentMobile: '9826011223',
            whatsappNumber: '9826011223',
            joiningDate: today,
            batchIds: [],
            status: 'active',
            discountScholarshipPct: 0,
            totalFeeAssigned: 18000,
            totalFeePaid: 18000,
            feeBalanceDue: 0,
            createdAt: now,
            updatedAt: now
          },
          {
            id: 'demo-stu-3',
            enrollmentNo: 'WT-2026-003',
            rollNo: '03',
            name: 'Rohan Patel',
            gender: 'male',
            standard: 'Class 8',
            schoolName: 'Kendriya Vidyalaya',
            board: 'CBSE',
            fatherName: 'Mahesh Patel',
            parentMobile: '9755099887',
            whatsappNumber: '9755099887',
            joiningDate: today,
            batchIds: [],
            status: 'active',
            discountScholarshipPct: 0,
            totalFeeAssigned: 9000,
            totalFeePaid: 3000,
            feeBalanceDue: 6000,
            createdAt: now,
            updatedAt: now
          },
          {
            id: 'demo-stu-4',
            enrollmentNo: 'WT-2026-004',
            rollNo: '04',
            name: 'Kiara Gupta',
            gender: 'female',
            standard: 'Class 5',
            schoolName: 'Carmel Convent School',
            board: 'ICSE',
            fatherName: 'Vikram Gupta',
            parentMobile: '9981234567',
            whatsappNumber: '9981234567',
            joiningDate: today,
            batchIds: [],
            status: 'active',
            discountScholarshipPct: 0,
            totalFeeAssigned: 6000,
            totalFeePaid: 0,
            feeBalanceDue: 6000,
            createdAt: now,
            updatedAt: now
          }
        ];

        await db.students.bulkPut(demoStudents);
        await db.feePlans.bulkPut([
          {
            id: 'demo-plan-1',
            studentId: 'demo-stu-1',
            studentName: 'Aarav Sharma',
            enrollmentNo: 'WT-2026-001',
            courseId: 'custom-1',
            courseName: 'Class 10 Tuition Fee',
            standard: 'Class 10',
            totalBaseFee: 12000,
            scholarshipDiscountAmount: 0,
            netFeePayable: 12000,
            admissionFee: 0,
            installments: [
              { id: 'inst-d1-1', studentId: 'demo-stu-1', courseId: 'custom-1', installmentNumber: 1, title: '1st Installment', dueDate: pastDate, amount: 6000, paidAmount: 6000, balanceAmount: 0, status: 'paid', lastPaymentDate: today },
              { id: 'inst-d1-2', studentId: 'demo-stu-1', courseId: 'custom-1', installmentNumber: 2, title: '2nd Installment', dueDate: nextMonth, amount: 6000, paidAmount: 0, balanceAmount: 6000, status: 'pending' }
            ],
            totalPaid: 6000,
            balanceDue: 6000,
            status: 'partial',
            academicYear: '2026-2027',
            createdAt: now
          },
          {
            id: 'demo-plan-2',
            studentId: 'demo-stu-2',
            studentName: 'Ananya Verma',
            enrollmentNo: 'WT-2026-002',
            courseId: 'custom-2',
            courseName: 'Class 12 Tuition Fee',
            standard: 'Class 12',
            totalBaseFee: 18000,
            scholarshipDiscountAmount: 0,
            netFeePayable: 18000,
            admissionFee: 0,
            installments: [
              { id: 'inst-d2-1', studentId: 'demo-stu-2', courseId: 'custom-2', installmentNumber: 1, title: 'Full Annual Fee', dueDate: today, amount: 18000, paidAmount: 18000, balanceAmount: 0, status: 'paid', lastPaymentDate: today }
            ],
            totalPaid: 18000,
            balanceDue: 0,
            status: 'paid',
            academicYear: '2026-2027',
            createdAt: now
          },
          {
            id: 'demo-plan-3',
            studentId: 'demo-stu-3',
            studentName: 'Rohan Patel',
            enrollmentNo: 'WT-2026-003',
            courseId: 'custom-3',
            courseName: 'Class 8 Tuition Fee',
            standard: 'Class 8',
            totalBaseFee: 9000,
            scholarshipDiscountAmount: 0,
            netFeePayable: 9000,
            admissionFee: 0,
            installments: [
              { id: 'inst-d3-1', studentId: 'demo-stu-3', courseId: 'custom-3', installmentNumber: 1, title: '1st Installment', dueDate: pastDate, amount: 3000, paidAmount: 3000, balanceAmount: 0, status: 'paid', lastPaymentDate: pastDate },
              { id: 'inst-d3-2', studentId: 'demo-stu-3', courseId: 'custom-3', installmentNumber: 2, title: '2nd Installment (Overdue)', dueDate: pastDate, amount: 3000, paidAmount: 0, balanceAmount: 3000, status: 'pending' },
              { id: 'inst-d3-3', studentId: 'demo-stu-3', courseId: 'custom-3', installmentNumber: 3, title: '3rd Installment', dueDate: nextMonth, amount: 3000, paidAmount: 0, balanceAmount: 3000, status: 'pending' }
            ],
            totalPaid: 3000,
            balanceDue: 6000,
            status: 'partial',
            academicYear: '2026-2027',
            createdAt: now
          },
          {
            id: 'demo-plan-4',
            studentId: 'demo-stu-4',
            studentName: 'Kiara Gupta',
            enrollmentNo: 'WT-2026-004',
            courseId: 'custom-4',
            courseName: 'Class 5 Tuition Fee',
            standard: 'Class 5',
            totalBaseFee: 6000,
            scholarshipDiscountAmount: 0,
            netFeePayable: 6000,
            admissionFee: 0,
            installments: [
              { id: 'inst-d4-1', studentId: 'demo-stu-4', courseId: 'custom-4', installmentNumber: 1, title: '1st Installment', dueDate: today, amount: 3000, paidAmount: 0, balanceAmount: 3000, status: 'pending' },
              { id: 'inst-d4-2', studentId: 'demo-stu-4', courseId: 'custom-4', installmentNumber: 2, title: '2nd Installment', dueDate: nextMonth, amount: 3000, paidAmount: 0, balanceAmount: 3000, status: 'pending' }
            ],
            totalPaid: 0,
            balanceDue: 6000,
            status: 'pending',
            academicYear: '2026-2027',
            createdAt: now
          }
        ]);
        await db.feeReceipts.bulkPut([
          {
            id: 'demo-rec-1',
            receiptNumber: 'REC-2026-0001',
            studentId: 'demo-stu-1',
            enrollmentNo: 'WT-2026-001',
            rollNo: '01',
            studentName: 'Aarav Sharma',
            standard: 'Class 10',
            batchNames: [],
            parentName: 'Rajesh Sharma',
            parentMobile: '9876543210',
            paymentDate: pastDate,
            paymentTime: '10:30 AM',
            installmentIds: ['inst-d1-1'],
            installmentTitles: ['1st Installment'],
            baseAmount: 6000,
            lateFine: 0,
            discountAmount: 0,
            netReceived: 6000,
            balanceRemaining: 6000,
            paymentMode: 'upi',
            collectedBy: 'Fee Counter Staff',
            createdAt: now
          },
          {
            id: 'demo-rec-2',
            receiptNumber: 'REC-2026-0002',
            studentId: 'demo-stu-2',
            enrollmentNo: 'WT-2026-002',
            rollNo: '02',
            studentName: 'Ananya Verma',
            standard: 'Class 12',
            batchNames: [],
            parentName: 'Suresh Verma',
            parentMobile: '9826011223',
            paymentDate: today,
            paymentTime: '11:15 AM',
            installmentIds: ['inst-d2-1'],
            installmentTitles: ['Full Annual Fee'],
            baseAmount: 18000,
            lateFine: 0,
            discountAmount: 0,
            netReceived: 18000,
            balanceRemaining: 0,
            paymentMode: 'upi',
            collectedBy: 'Fee Counter Staff',
            createdAt: now
          },
          {
            id: 'demo-rec-3',
            receiptNumber: 'REC-2026-0003',
            studentId: 'demo-stu-3',
            enrollmentNo: 'WT-2026-003',
            rollNo: '03',
            studentName: 'Rohan Patel',
            standard: 'Class 8',
            batchNames: [],
            parentName: 'Mahesh Patel',
            parentMobile: '9755099887',
            paymentDate: pastDate,
            paymentTime: '04:00 PM',
            installmentIds: ['inst-d3-1'],
            installmentTitles: ['1st Installment'],
            baseAmount: 3000,
            lateFine: 0,
            discountAmount: 0,
            netReceived: 3000,
            balanceRemaining: 6000,
            paymentMode: 'cash',
            collectedBy: 'Fee Counter Staff',
            createdAt: now
          }
        ]);
        localStorage.setItem('webrajya_demo_4_seeded', 'true');
        localStudents = demoStudents;
      }
      set({
        students: localStudents.sort((a, b) => a.name.localeCompare(b.name)),
        isLoading: false
      });
    } catch (err: any) {
      console.error('Failed to load students from Dexie:', err);
      set({ error: err?.message || 'Failed to load students', isLoading: false });
    }
  },

  generateNextEnrollmentNo: async () => {
    const students = get().students;
    const year = new Date().getFullYear();
    const prefix = `WT-${year}-`;
    let maxNum = 0;
    for (const s of students) {
      if (s.enrollmentNo?.startsWith(prefix)) {
        const num = parseInt(s.enrollmentNo.slice(prefix.length), 10);
        if (!Number.isNaN(num) && num > maxNum) maxNum = num;
      }
    }
    const padded = String(maxNum + 1).padStart(3, '0');
    return `${prefix}${padded}`;
  },

  addStudent: async (studentData) => {
    const enrollmentNo = studentData.enrollmentNo || (await get().generateNextEnrollmentNo());
    const newStudent: Student = {
      ...studentData,
      id: 'stu-' + Date.now(),
      enrollmentNo,
      status: studentData.status || 'active',
      totalFeeAssigned: studentData.totalFeeAssigned || 0,
      totalFeePaid: studentData.totalFeePaid || 0,
      feeBalanceDue: Math.max(0, (studentData.totalFeeAssigned || 0) - (studentData.totalFeePaid || 0)),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await db.students.put(newStudent);
    set((state) => ({
      students: [newStudent, ...state.students]
    }));
    return newStudent;
  },

  updateStudent: async (id, updates) => {
    const existing = get().students.find((s) => s.id === id);
    if (!existing) return;
    const totalAssigned = updates.totalFeeAssigned !== undefined ? updates.totalFeeAssigned : existing.totalFeeAssigned || 0;
    const totalPaid = updates.totalFeePaid !== undefined ? updates.totalFeePaid : existing.totalFeePaid || 0;
    const balanceDue = Math.max(0, totalAssigned - totalPaid);

    const updated: Student = {
      ...existing,
      ...updates,
      feeBalanceDue: balanceDue,
      updatedAt: new Date().toISOString()
    };

    await db.students.put(updated);
    set((state) => ({
      students: state.students.map((s) => (s.id === id ? updated : s))
    }));
  },

  deleteStudent: async (id) => {
    await db.students.delete(id);
    try {
      await db.feePlans.filter((p) => p.studentId === id).delete();
      await db.attendance.filter((a) => a.studentId === id).delete();
    } catch (_) {}
    set((state) => ({
      students: state.students.filter((s) => s.id !== id)
    }));
  },

  getStudentById: (id) => get().students.find((s) => s.id === id),

  searchStudents: (term) => {
    if (!term || !term.trim()) return get().students;
    const query = term.toLowerCase().trim();
    return get().students.filter(
      (s) =>
        s.name.toLowerCase().includes(query) ||
        s.enrollmentNo.toLowerCase().includes(query) ||
        (s.rollNo && s.rollNo.toLowerCase().includes(query)) ||
        s.parentMobile.includes(query) ||
        (s.whatsappNumber && s.whatsappNumber.includes(query)) ||
        s.standard.toLowerCase().includes(query)
    );
  },

  assignBatch: async (studentId, batchId) => {
    const student = get().getStudentById(studentId);
    if (!student) return;
    if (student.batchIds.includes(batchId)) return;
    const updatedBatchIds = [...student.batchIds, batchId];
    await get().updateStudent(studentId, { batchIds: updatedBatchIds });
  },

  removeBatch: async (studentId, batchId) => {
    const student = get().getStudentById(studentId);
    if (!student) return;
    const updatedBatchIds = student.batchIds.filter((b) => b !== batchId);
    await get().updateStudent(studentId, { batchIds: updatedBatchIds });
  }
}));
