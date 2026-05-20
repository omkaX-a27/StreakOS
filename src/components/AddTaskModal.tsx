import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, X, Clock, HelpCircle } from 'lucide-react';
import { TaskCategory, TaskPriority } from '../types';

interface AddTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (task: {
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    estimated_time: number;
  }) => Promise<void>;
  isSubmitting: boolean;
}

export default function AddTaskModal({ isOpen, onClose, onAdd, isSubmitting }: AddTaskModalProps) {
  const [title, setTitle] = useState<string>('');
  const [category, setCategory] = useState<TaskCategory>('Work');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [minutes, setMinutes] = useState<number>(30);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim() && minutes > 0 && !isSubmitting) {
      await onAdd({
        title: title.trim(),
        category,
        priority,
        estimated_time: Number(minutes)
      });
      // Reset & exit
      setTitle('');
      setCategory('Work');
      setPriority('Medium');
      setMinutes(30);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="add-task-modal-root" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#000000]/80 backdrop-blur-sm"
          />

          {/* Modal content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="w-full max-w-md bg-brand-card border border-brand-border-default hover:border-brand-border-hover rounded-2xl shadow-2xl relative z-10 overflow-hidden"
          >
            {/* Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-brand-border-default bg-[#0d0d0d]">
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono text-brand-accent font-bold">＋</span>
                <span className="text-sm font-heading font-extrabold text-brand-text-primary uppercase tracking-wider">
                  New Task Interface
                </span>
              </div>
              <button
                onClick={onClose}
                className="text-brand-text-secondary hover:text-brand-text-primary transition-colors cursor-pointer p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              
              <div>
                <label htmlFor="modal-task-title" className="block text-xs font-mono text-brand-text-secondary uppercase mb-2">
                  Task Descriptor
                </label>
                <input
                  id="modal-task-title"
                  type="text"
                  required
                  placeholder="e.g. Audit security rules on Firestore"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-brand-input border border-brand-border-default focus:border-brand-accent outline-none text-brand-text-primary px-4 py-3 rounded-xl text-sm transition-all"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="modal-task-category" className="block text-xs font-mono text-brand-text-secondary uppercase mb-2">
                    Category Group
                  </label>
                  <select
                    id="modal-task-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TaskCategory)}
                    className="w-full h-[46px] bg-brand-input border border-brand-border-default focus:border-brand-accent outline-none text-brand-text-primary px-3 rounded-xl text-sm transition-all cursor-pointer"
                  >
                    <option value="Work">💼 Work</option>
                    <option value="Study">📚 Study</option>
                    <option value="Health">💪 Health</option>
                    <option value="Personal">🧘 Personal</option>
                    <option value="Side Project">🚀 Side Project</option>
                    <option value="Finance">💰 Finance</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="modal-task-time" className="block text-xs font-mono text-brand-text-secondary uppercase mb-2">
                    Est. Duration (Min)
                  </label>
                  <div className="relative">
                    <input
                      id="modal-task-time"
                      type="number"
                      required
                      min="1"
                      max="480"
                      value={minutes}
                      onChange={(e) => setMinutes(Math.max(1, Number(e.target.value)))}
                      className="w-full h-[46px] bg-brand-input border border-brand-border-default focus:border-brand-accent outline-none text-brand-text-primary px-4 pr-10 rounded-xl text-sm transition-all font-mono"
                    />
                    <Clock className="absolute right-3.5 top-3.5 h-4 w-4 text-brand-text-tertiary" />
                  </div>
                </div>
              </div>

              {/* Priority Chips selection */}
              <div>
                <span className="block text-xs font-mono text-brand-text-secondary uppercase mb-2">
                  Tactical Priority Label
                </span>
                <div className="flex gap-2">
                  {(['Low', 'Medium', 'High'] as TaskPriority[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`flex-1 text-xs font-mono py-2 rounded-full border text-center transition-all cursor-pointer ${
                        priority === p
                          ? 'bg-brand-accent/15 border-brand-accent text-brand-accent font-bold'
                          : 'bg-brand-input border-brand-border-default text-brand-text-secondary hover:text-brand-text-primary'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between text-[9px] font-mono text-brand-text-tertiary mt-2 px-1">
                  <span>Low: 10 XP</span>
                  <span>Med: 20 XP</span>
                  <span>High: 30 XP</span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 bg-brand-input hover:bg-brand-border-default border border-brand-border-default text-brand-text-secondary hover:text-brand-text-primary font-heading font-medium py-3 rounded-xl transition-all cursor-pointer text-sm"
                >
                  Abstain
                </button>
                <button
                  type="submit"
                  disabled={!title.trim() || minutes <= 0 || isSubmitting}
                  className="flex-1 bg-brand-accent hover:bg-brand-accent/90 disabled:opacity-40 text-brand-text-primary font-heading font-extrabold py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer text-sm"
                >
                  {isSubmitting ? (
                    'Queueing...'
                  ) : (
                    <>
                      Queue Task 🔥
                    </>
                  )}
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
