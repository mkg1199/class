import React, { useState, useEffect, useMemo } from 'react';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  Users,
  Search,
  Edit,
  Trash2,
  X,
  GripVertical,
  Plus,
  Check
} from 'lucide-react';
import { useCourseStore } from '../../store/useCourseStore';
import { useStudentStore } from '../../store/useStudentStore';
import { Batch, Student } from '../../types';

export function BatchGroupsSection() {
  const { batches, loadCoursesAndBatches, addBatch, updateBatch, deleteBatch } = useCourseStore();
  const { students, loadStudents, assignBatch, removeBatch } = useStudentStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [poolFilter, setPoolFilter] = useState<'unassigned' | 'all'>('all');
  const [draggedStudentId, setDraggedStudentId] = useState<string | null>(null);
  const [dragOverBatchId, setDragOverBatchId] = useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);

  // Create / Edit Batch Folder Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [batchName, setBatchName] = useState('');
  const [batchTiming, setBatchTiming] = useState('');

  useEffect(() => {
    loadCoursesAndBatches();
    loadStudents();
  }, []);

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'active'),
    [students]
  );

  const poolStudents = useMemo(() => {
    return activeStudents.filter((s) => {
      const matchPool = poolFilter === 'all' || (s.batchIds || []).length === 0;
      const matchSearch =
        !searchTerm.trim() ||
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.standard.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.parentMobile.includes(searchTerm);
      return matchPool && matchSearch;
    });
  }, [activeStudents, poolFilter, searchTerm]);

  const openNewFolder = () => {
    setEditingBatch(null);
    setBatchName(`Batch ${batches.length + 1}`);
    setBatchTiming('Evening');
    setIsModalOpen(true);
  };

  const openEditFolder = (batch: Batch) => {
    setEditingBatch(batch);
    setBatchName(batch.name);
    setBatchTiming(batch.timing || '');
    setIsModalOpen(true);
  };

  const handleSaveFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim()) return;

    if (editingBatch) {
      await updateBatch(editingBatch.id, {
        name: batchName.trim(),
        timing: batchTiming.trim() || 'Flexible'
      });
    } else {
      await addBatch({
        name: batchName.trim(),
        courseId: 'group',
        courseName: 'Group Folder',
        standard: 'Group',
        timing: batchTiming.trim() || 'Flexible',
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        maxCapacity: 50,
        currentStrength: 0,
        academicYear: '2026-2027',
        isActive: true
      });
    }
    setIsModalOpen(false);
    setEditingBatch(null);
  };

  const handleDragStart = (e: React.DragEvent, studentId: string) => {
    setDraggedStudentId(studentId);
    e.dataTransfer.setData('text/plain', studentId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, batchId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverBatchId !== batchId) {
      setDragOverBatchId(batchId);
    }
  };

  const handleDropOnBatch = async (e: React.DragEvent, targetBatchId: string) => {
    e.preventDefault();
    const studentId = e.dataTransfer.getData('text/plain') || draggedStudentId;
    setDragOverBatchId(null);
    setDraggedStudentId(null);
    if (!studentId) return;
    await assignBatch(studentId, targetBatchId);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <FolderOpen className="w-6 h-6 text-[#C88A35]" />
            Batch Groups & Folders
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Drag & drop students into Batch folders (Batch 1, 2, 3, 4...) — organized by group, not class
          </p>
        </div>

        <button
          onClick={openNewFolder}
          className="px-4 py-2.5 bg-[#C88A35] hover:bg-[#B37929] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          New Batch Folder
        </button>
      </div>

      {/* Main Drag & Drop Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Draggable Student Pool */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex flex-col space-y-3 h-fit lg:sticky lg:top-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#C88A35]" />
              Students ({poolStudents.length})
            </h2>
            <div className="bg-stone-100 p-0.5 rounded-lg flex text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setPoolFilter('all')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  poolFilter === 'all' ? 'bg-[#14213D] text-[#E0A96D]' : 'text-stone-600'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setPoolFilter('unassigned')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  poolFilter === 'unassigned' ? 'bg-[#14213D] text-[#E0A96D]' : 'text-stone-600'
                }`}
              >
                Unassigned
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Search student to drag..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-hidden"
            />
          </div>

          <p className="text-[11px] text-stone-400 italic">
            Tip: Drag any student card into a Batch folder on the right, or use Quick Add.
          </p>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {poolStudents.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400">
                No students in this view.
              </div>
            ) : (
              poolStudents.map((student: Student) => (
                <div
                  key={student.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, student.id)}
                  onDragEnd={() => {
                    setDraggedStudentId(null);
                    setDragOverBatchId(null);
                  }}
                  className={`p-3 rounded-xl border bg-stone-50/70 hover:bg-[#FAF7F0] border-stone-200 hover:border-[#C88A35] transition-all cursor-grab active:cursor-grabbing space-y-2 ${
                    draggedStudentId === student.id ? 'opacity-50 ring-2 ring-[#C88A35]' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="w-4 h-4 text-stone-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-stone-900 truncate">{student.name}</div>
                        <div className="text-[10px] text-stone-500">
                          {student.standard} {student.age ? `• ${student.age} yrs` : ''}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-stone-400 shrink-0">
                      {student.enrollmentNo}
                    </span>
                  </div>

                  {/* Quick Tap Assign (Mobile friendly) */}
                  <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-stone-200/60">
                    {batches.map((b) => {
                      const inBatch = (student.batchIds || []).includes(b.id);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => (inBatch ? removeBatch(student.id, b.id) : assignBatch(student.id, b.id))}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                            inBatch
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
                          }`}
                        >
                          {inBatch ? <Check className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                          {b.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Batch Folders Grid */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4 h-fit">
          {batches.map((batch) => {
            const folderStudents = activeStudents.filter((s) => (s.batchIds || []).includes(batch.id));
            const isDragTarget = dragOverBatchId === batch.id;
            const isExpanded = activeFolderId === batch.id;

            return (
              <div
                key={batch.id}
                onDragOver={(e) => handleDragOver(e, batch.id)}
                onDragLeave={() => {
                  if (dragOverBatchId === batch.id) setDragOverBatchId(null);
                }}
                onDrop={(e) => handleDropOnBatch(e, batch.id)}
                className={`bg-white rounded-2xl border-2 p-4 shadow-xs transition-all flex flex-col justify-between space-y-3 ${
                  isDragTarget
                    ? 'border-[#C88A35] bg-[#FAF7F0] scale-[1.01] shadow-md'
                    : 'border-stone-200/80 hover:border-stone-300'
                }`}
              >
                {/* Folder Header */}
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveFolderId(isExpanded ? null : batch.id)}
                    className="flex items-center gap-3 text-left cursor-pointer group"
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isDragTarget
                          ? 'bg-[#C88A35] text-white'
                          : 'bg-[#14213D] text-[#E0A96D] group-hover:bg-[#1E3158]'
                      }`}
                    >
                      {isExpanded || isDragTarget ? (
                        <FolderOpen className="w-5 h-5" />
                      ) : (
                        <Folder className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-stone-900">{batch.name}</h3>
                      <p className="text-[11px] text-stone-500">
                        {folderStudents.length} Student{folderStudents.length !== 1 ? 's' : ''} • {batch.timing || 'Group'}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditFolder(batch)}
                      className="p-1.5 text-stone-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                      title="Rename / Edit Batch Folder"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Delete folder "${batch.name}"? Students will remain in the directory.`)) {
                          deleteBatch(batch.id);
                        }
                      }}
                      className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                      title="Delete Batch Folder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Drop Zone / Student Chips inside Folder */}
                <div
                  className={`min-h-[110px] rounded-xl p-2.5 border border-dashed transition-colors ${
                    isDragTarget
                      ? 'border-[#C88A35] bg-white'
                      : 'border-stone-200 bg-stone-50/70'
                  }`}
                >
                  {folderStudents.length === 0 ? (
                    <div className="h-full min-h-[85px] flex items-center justify-center text-center text-[11px] text-stone-400">
                      Drop students here to add to {batch.name}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {folderStudents.map((st) => (
                        <div
                          key={st.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, st.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-stone-200 rounded-lg text-xs shadow-2xs cursor-grab"
                        >
                          <span className="font-semibold text-stone-800">{st.name}</span>
                          <span className="text-[10px] text-stone-400">({st.standard})</span>
                          <button
                            type="button"
                            onClick={() => removeBatch(st.id, batch.id)}
                            className="text-stone-400 hover:text-red-600 cursor-pointer"
                            title={`Remove ${st.name} from ${batch.name}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create / Rename Folder Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="px-5 py-4 bg-[#14213D] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingBatch ? `Edit Folder: ${editingBatch.name}` : 'New Batch Folder'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveFolder} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block text-stone-700 font-semibold mb-1">Batch / Folder Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Batch 5 or Morning Group"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-stone-700 font-semibold mb-1">Timing / Label</label>
                <input
                  type="text"
                  placeholder="e.g. 4:00 PM - 6:00 PM"
                  value={batchTiming}
                  onChange={(e) => setBatchTiming(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl"
                />
              </div>
              <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-stone-300 rounded-xl text-stone-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold cursor-pointer"
                >
                  {editingBatch ? 'Save Folder' : 'Create Folder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
