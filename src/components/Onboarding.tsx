import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Target, Trash2, Plus, Clock, Sparkles } from 'lucide-react';
import { TaskCategory, TaskPriority } from '../types';

interface OnboardingProps {
  email: string;
  onComplete: (onboardingData: {
    name: string;
    dailyHours: number;
    goals: string[];
    initialTasks: {
      title: string;
      category: TaskCategory;
      priority: TaskPriority;
      estimated_time: number;
    }[];
  }) => Promise<void>;
  isSubmitting: boolean;
}

export default function Onboarding({ email, onComplete, isSubmitting }: OnboardingProps) {
  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState<string>('');
  const [dailyHours, setDailyHours] = useState<number>(6);
  
  // Step 2 goals
  const [goals, setGoals] = useState<string[]>([]);
  const [currentGoal, setCurrentGoal] = useState<string>('');

  // Step 3 initial tasks
  const [tasks, setTasks] = useState<{
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    estimated_time: number;
  }[]>([]);
  
  const [taskTitle, setTaskTitle] = useState<string>('');
  const [taskCategory, setTaskCategory] = useState<TaskCategory>('Work');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Medium');
  const [taskMinutes, setTaskMinutes] = useState<number>(30);

  // Handle Goal Addition
  const handleAddGoal = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (currentGoal.trim()) {
      if (!goals.includes(currentGoal.trim())) {
        setGoals([...goals, currentGoal.trim()]);
      }
      setCurrentGoal('');
    }
  };

  // Remove Goal
  const handleRemoveGoal = (indexToRemove: number) => {
    setGoals(goals.filter((_, idx) => idx !== indexToRemove));
  };

  // Add Task Helper
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (taskTitle.trim() && taskMinutes > 0) {
      setTasks([
        ...tasks,
        {
          title: taskTitle.trim(),
          category: taskCategory,
          priority: taskPriority,
          estimated_time: Number(taskMinutes)
        }
      ]);
      setTaskTitle('');
      setTaskMinutes(30);
    }
  };

  // Remove Task
  const handleRemoveTask = (indexToRemove: number) => {
    setTasks(tasks.filter((_, idx) => idx !== indexToRemove));
  };

  // Handle step completion & final onboarding completion
  const handleNextStep1 = () => {
    if (name.trim()) setStep(2);
  };

  const handleNextStep2 = () => {
    if (goals.length > 0) setStep(3);
  };

  const handleFinish = async () => {
    if (tasks.length === 0) return;
    await onComplete({
      name: name.trim(),
      dailyHours,
      goals,
      initialTasks: tasks
    });
  };

  return (
    <div id="onboarding-root" className="min-h-screen flex items-center justify-center py-10 px-4">
      <div className="w-full max-w-xl bg-brand-card border border-brand-border-default rounded-2xl shadow-xl overflow-hidden p-8">
        
        {/* Progress Bar & Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-2">
            <span className="text-xl font-heading font-extrabold tracking-wider text-brand-text-primary">
              Streak<span className="text-brand-accent">OS</span>
            </span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-brand-accent/10 text-brand-accent border border-brand-accent/20">
              OPERATIVE ONBOARDING
            </span>
          </div>
          <div className="font-mono text-xs text-brand-text-secondary text-right">
            STEP {step} OF 3
          </div>
        </div>

        {/* Progress Indicator Dots */}
        <div className="w-full bg-[#1e1e1e] h-1.5 rounded-full mb-8 overflow-hidden">
          <motion.div
            className="bg-brand-accent h-full"
            animate={{ width: `${(step / 3) * 100}%` }}
            transition={{ type: 'spring', stiffness: 80, damping: 15 }}
          />
        </div>

        {/* Form Screens Block */}
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.25 }}
              id="onboarding-step-1"
              className="flex flex-col space-y-6"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-heading font-extrabold text-brand-text-primary tracking-tight">
                  Welcome to the Grid, Operative
                </h2>
                <p className="text-sm text-brand-text-secondary">
                  Let's configure your core operative profile parameters.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="operative-name" className="block text-xs font-mono text-brand-text-secondary uppercase mb-2">
                    What is your legal handle / full name?
                  </label>
                  <input
                    id="operative-name"
                    type="text"
                    required
                    placeholder="Enter full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-brand-input border border-brand-border-default focus:border-brand-accent outline-none text-brand-text-primary px-4 py-3 rounded-xl transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="daily-hours" className="block text-xs font-mono text-brand-text-secondary uppercase mb-2">
                    How many hours can you work per day? (1 - 16 hours)
                  </label>
                  <input
                    id="daily-hours"
                    type="number"
                    min="1"
                    max="16"
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Math.max(1, Math.min(16, Number(e.target.value))))}
                    className="w-full bg-brand-input border border-brand-border-default focus:border-brand-accent outline-none text-brand-text-primary px-4 py-3 rounded-xl transition-all font-mono"
                  />
                  <p className="text-xs text-brand-text-tertiary mt-2">
                    We will enforce your safety margins so Claude does not select more tasks than you can handle.
                  </p>
                </div>
              </div>

              <button
                id="onboarding-btn-next-1"
                disabled={!name.trim()}
                onClick={handleNextStep1}
                className="w-full bg-brand-accent disabled:opacity-40 disabled:cursor-not-allowed hover:bg-brand-accent/90 text-[#f0f0f0] font-heading font-bold py-3 px-4 rounded-xl transition-all shadow-md hover:shadow-brand-accent/20 cursor-pointer"
              >
                Access Goals Matrix
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.25 }}
              id="onboarding-step-2"
              className="flex flex-col space-y-6"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-heading font-extrabold text-brand-text-primary tracking-tight">
                  What are you working towards?
                </h2>
                <p className="text-sm text-brand-text-secondary">
                  Specify at least one major life goal or critical objective we need to prioritize.
                </p>
              </div>

              <form onSubmit={handleAddGoal} className="flex gap-2">
                <input
                  id="goal-input"
                  type="text"
                  placeholder="e.g. Master React, Lose 10lbs, Complete side Hustle"
                  value={currentGoal}
                  onChange={(e) => setCurrentGoal(e.target.value)}
                  className="flex-1 bg-brand-input border border-brand-border-default focus:border-brand-accent outline-none text-brand-text-primary px-4 py-3 rounded-xl transition-all"
                />
                <button
                  type="submit"
                  id="add-goal-btn"
                  className="bg-brand-input hover:bg-brand-border-default border border-brand-border-default hover:border-brand-border-hover text-brand-text-primary p-3 rounded-xl transition-all flex items-center justify-center cursor-pointer"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </form>

              {/* Goals list */}
              <div className="space-y-2">
                <span className="block text-xs font-mono text-brand-text-secondary uppercase">
                  ACTIVE LIFE GOALS ({goals.length})
                </span>
                {goals.length === 0 ? (
                  <div className="bg-brand-input/30 border border-dashed border-brand-border-default rounded-xl p-6 text-center text-brand-text-tertiary text-sm">
                    No goals added. Add at least one goal to proceed.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 max-h-[160px] overflow-y-auto pr-1">
                    {goals.map((g, idx) => (
                      <div
                        key={idx}
                        id={`goal-pill-${idx}`}
                        className="flex items-center gap-2 bg-brand-input hover:bg-brand-border-default border border-brand-border-default px-3 py-1.5 rounded-full text-sm text-brand-text-primary"
                      >
                        <Target className="h-4 w-4 text-brand-accent shrink-0" />
                        <span className="truncate max-w-[150px]">{g}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveGoal(idx)}
                          className="hover:text-brand-accent text-brand-text-secondary font-bold text-xs pl-1 transition-colors"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  id="onboarding-back-btn"
                  onClick={() => setStep(1)}
                  className="flex-1 bg-brand-input hover:bg-brand-border-default border border-brand-border-default text-brand-text-secondary hover:text-brand-text-primary font-heading font-medium py-3 px-4 rounded-xl transition-all cursor-pointer"
                >
                  Configure Profile
                </button>
                <button
                  id="onboarding-btn-next-2"
                  disabled={goals.length === 0}
                  onClick={handleNextStep2}
                  className="flex-1 bg-brand-accent disabled:opacity-45 disabled:cursor-not-allowed hover:bg-brand-accent/90 text-brand-text-primary font-heading font-bold py-3 px-4 rounded-xl transition-all shadow-md cursor-pointer"
                >
                  Map Initial Tasks
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.25 }}
              id="onboarding-step-3"
              className="flex flex-col space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-xl font-heading font-extrabold text-brand-text-primary tracking-tight">
                  What's on your plate?
                </h2>
                <p className="text-xs text-brand-text-secondary">
                  Populate at least 1 task to generate your first AI prioritization matrix.
                </p>
              </div>

              {/* Add task form fields */}
              <form onSubmit={handleAddTask} className="bg-brand-input border border-brand-border-default p-4 rounded-xl space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="reg-task-title" className="block text-[10px] font-mono text-brand-text-secondary uppercase mb-1">
                      Task Name
                    </label>
                    <input
                      id="reg-task-title"
                      type="text"
                      required
                      placeholder="e.g. Read 2 chapters of book"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="w-full bg-[#1b1b1b] border border-brand-border-default focus:border-brand-accent outline-none text-xs text-brand-text-primary px-3 py-2 rounded-lg transition-all"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-task-category" className="block text-[10px] font-mono text-brand-text-secondary uppercase mb-1">
                      Category
                    </label>
                    <select
                      id="reg-task-category"
                      value={taskCategory}
                      onChange={(e) => setTaskCategory(e.target.value as TaskCategory)}
                      className="w-full bg-[#1b1b1b] border border-brand-border-default focus:border-brand-accent outline-none text-xs text-brand-text-primary px-2 py-2 rounded-lg transition-all"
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
                    <label htmlFor="reg-task-time" className="block text-[10px] font-mono text-brand-text-secondary uppercase mb-1">
                      Est. Minutes
                    </label>
                    <input
                      id="reg-task-time"
                      type="number"
                      min="5"
                      max="480"
                      value={taskMinutes}
                      onChange={(e) => setTaskMinutes(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-[#1b1b1b] border border-brand-border-default focus:border-brand-accent outline-none text-xs text-brand-text-primary px-3 py-2 rounded-lg transition-all font-mono"
                    />
                  </div>
                </div>

                {/* Priority Selection chips */}
                <div>
                  <span className="block text-[10px] font-mono text-brand-text-secondary uppercase mb-1.5Col">
                    Task Priority
                  </span>
                  <div className="flex gap-2">
                    {(['Low', 'Medium', 'High'] as TaskPriority[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setTaskPriority(p)}
                        className={`flex-1 max-w-[100px] text-xs font-mono font-medium py-1.5 px-3 rounded-full border text-center transition-all cursor-pointer ${
                          taskPriority === p
                            ? 'bg-brand-accent/10 border-brand-accent text-brand-accent font-bold'
                            : 'bg-[#1b1b1b] border-brand-border-default text-brand-text-secondary hover:text-brand-text-primary'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!taskTitle.trim() || taskMinutes <= 0}
                  className="w-full bg-brand-accent/15 hover:bg-brand-accent/25 border border-brand-accent/30 text-brand-accent text-xs font-heading font-bold py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="h-4 w-4" /> Add Task to Ledger
                </button>
              </form>

              {/* Tasks ledger preview */}
              <div className="space-y-2">
                <span className="block text-xs font-mono text-brand-text-secondary uppercase">
                  INITIAL TASK LEDGER ({tasks.length})
                </span>
                
                {tasks.length === 0 ? (
                  <div className="bg-[#141414] border border-dashed border-brand-border-default rounded-xl p-4 text-center text-brand-text-tertiary text-xs">
                    List is currently barren. Add tasks above to populate. Minimum 1.
                  </div>
                ) : (
                  <div className="max-h-[140px] overflow-y-auto space-y-2 pr-1">
                    {tasks.map((t, idx) => (
                      <div
                        key={idx}
                        id={`task-preview-${idx}`}
                        className="flex items-center justify-between bg-brand-input border border-brand-border-default px-3 py-2 rounded-xl text-xs"
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <span className="font-heading font-semibold text-brand-text-primary truncate">
                            {t.title}
                          </span>
                          <span className="font-mono text-[10px] text-brand-text-secondary">
                            {t.category} · <Clock className="inline h-3 w-3 align-text-top mx-0.5" /> {t.estimated_time}m · {t.priority} priority
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveTask(idx)}
                          className="text-brand-text-secondary hover:text-brand-accent transition-colors cursor-pointer p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setStep(2)}
                  disabled={isSubmitting}
                  className="flex-1 bg-brand-input hover:bg-brand-border-default border border-brand-border-default text-brand-text-secondary font-heading font-medium py-2.5 rounded-xl transition-all cursor-pointer text-sm"
                >
                  Optimize Goals
                </button>
                <button
                  id="onboarding-btn-submit"
                  disabled={tasks.length === 0 || isSubmitting}
                  onClick={handleFinish}
                  className="flex-1 bg-brand-accent hover:bg-brand-accent/90 text-brand-text-primary font-heading font-extrabold py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer text-sm disabled:opacity-40"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Initializing OS...
                    </span>
                  ) : (
                    <>
                      Let's GO 🔥
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
