import { create } from 'zustand';
import { Course, Batch } from '../types';
import { db } from '../lib/db';

interface CourseState {
  courses: Course[];
  batches: Batch[];
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;

  loadCoursesAndBatches: (force?: boolean) => Promise<void>;
  addCourse: (courseData: Omit<Course, 'id' | 'createdAt'>) => Promise<Course>;
  updateCourse: (id: string, updates: Partial<Course>) => Promise<void>;
  deleteCourse: (id: string) => Promise<void>;

  addBatch: (batchData: Omit<Batch, 'id' | 'createdAt'>) => Promise<Batch>;
  updateBatch: (id: string, updates: Partial<Batch>) => Promise<void>;
  deleteBatch: (id: string) => Promise<void>;

  getCourseById: (id: string) => Course | undefined;
  getBatchById: (id: string) => Batch | undefined;
  getBatchesByCourse: (courseId: string) => Batch[];
}

export const useCourseStore = create<CourseState>((set, get) => ({
  courses: [],
  batches: [],
  isLoading: false,
  hasLoaded: false,
  error: null,

  loadCoursesAndBatches: async (force = false) => {
    if ((get().hasLoaded || get().isLoading) && !force) return;
    set({ isLoading: true, error: null });
    try {
      let localCourses = await db.courses.toArray();
      let localBatches = await db.batches.toArray();

      // Clean leftover demo courses & batches if any
      const demoCourseIds = ['course-10-cbse', 'course-11-pcm', 'course-12-pcb', 'course-jee-dropper'];
      const demoBatchIds = ['batch-10-morn', 'batch-10-eve', 'batch-11-pcm', 'batch-12-pcb'];

      if (localCourses.some(c => demoCourseIds.includes(c.id))) {
        await db.courses.bulkDelete(demoCourseIds);
        localCourses = await db.courses.toArray();
      }
      if (localBatches.some(b => demoBatchIds.includes(b.id))) {
        await db.batches.bulkDelete(demoBatchIds);
        localBatches = await db.batches.toArray();
      }

      // Seed 4 default Batch Folders (Batch 1, Batch 2, Batch 3, Batch 4) if empty
      if (
        localBatches.length === 0 &&
        typeof window !== 'undefined' &&
        !localStorage.getItem('webrajya_batch_folders_seeded')
      ) {
        const now = new Date().toISOString();
        const defaultFolders: Batch[] = [
          {
            id: 'batch-folder-1',
            courseId: 'group',
            courseName: 'Group Folder',
            name: 'Batch 1',
            standard: 'Group',
            timing: 'Morning',
            days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            maxCapacity: 50,
            currentStrength: 0,
            academicYear: '2026-2027',
            isActive: true,
            createdAt: now
          },
          {
            id: 'batch-folder-2',
            courseId: 'group',
            courseName: 'Group Folder',
            name: 'Batch 2',
            standard: 'Group',
            timing: 'Afternoon',
            days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            maxCapacity: 50,
            currentStrength: 0,
            academicYear: '2026-2027',
            isActive: true,
            createdAt: now
          },
          {
            id: 'batch-folder-3',
            courseId: 'group',
            courseName: 'Group Folder',
            name: 'Batch 3',
            standard: 'Group',
            timing: 'Evening',
            days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            maxCapacity: 50,
            currentStrength: 0,
            academicYear: '2026-2027',
            isActive: true,
            createdAt: now
          },
          {
            id: 'batch-folder-4',
            courseId: 'group',
            courseName: 'Group Folder',
            name: 'Batch 4',
            standard: 'Group',
            timing: 'Special',
            days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            maxCapacity: 50,
            currentStrength: 0,
            academicYear: '2026-2027',
            isActive: true,
            createdAt: now
          }
        ];
        await db.batches.bulkPut(defaultFolders);
        localStorage.setItem('webrajya_batch_folders_seeded', 'true');
        localBatches = defaultFolders;
      }

      set({
        courses: localCourses.sort((a, b) => a.name.localeCompare(b.name)),
        batches: localBatches.sort((a, b) => a.name.localeCompare(b.name)),
        isLoading: false,
        hasLoaded: true
      });
    } catch (err: any) {
      console.error('Failed to load courses & batches from Dexie:', err);
      set({ error: err?.message || 'Failed to load courses', isLoading: false });
    }
  },

  addCourse: async (courseData) => {
    const newCourse: Course = {
      ...courseData,
      id: 'course-' + Date.now(),
      createdAt: new Date().toISOString()
    };
    await db.courses.put(newCourse);
    set((state) => ({
      courses: [...state.courses, newCourse].sort((a, b) => a.name.localeCompare(b.name))
    }));
    return newCourse;
  },

  updateCourse: async (id, updates) => {
    const existing = get().courses.find((c) => c.id === id);
    if (!existing) return;
    const updated: Course = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    await db.courses.put(updated);
    set((state) => ({
      courses: state.courses.map((c) => (c.id === id ? updated : c))
    }));
  },

  deleteCourse: async (id) => {
    await db.courses.delete(id);
    set((state) => ({
      courses: state.courses.filter((c) => c.id !== id),
      batches: state.batches.filter((b) => b.courseId !== id)
    }));
  },

  addBatch: async (batchData) => {
    const newBatch: Batch = {
      ...batchData,
      id: 'batch-' + Date.now(),
      currentStrength: batchData.currentStrength || 0,
      createdAt: new Date().toISOString()
    };
    await db.batches.put(newBatch);
    set((state) => ({
      batches: [...state.batches, newBatch].sort((a, b) => a.name.localeCompare(b.name))
    }));
    return newBatch;
  },

  updateBatch: async (id, updates) => {
    const existing = get().batches.find((b) => b.id === id);
    if (!existing) return;
    const updated: Batch = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    await db.batches.put(updated);
    set((state) => ({
      batches: state.batches.map((b) => (b.id === id ? updated : b))
    }));
  },

  deleteBatch: async (id) => {
    await db.batches.delete(id);
    set((state) => ({
      batches: state.batches.filter((b) => b.id !== id)
    }));
  },

  getCourseById: (id) => get().courses.find((c) => c.id === id),
  getBatchById: (id) => get().batches.find((b) => b.id === id),
  getBatchesByCourse: (courseId) => get().batches.filter((b) => b.courseId === courseId)
}));
