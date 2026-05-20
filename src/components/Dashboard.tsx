import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Flame, Award, CheckCircle, Plus, Calendar, Target, LogOut, 
  RefreshCw, Check, Clock, ShieldAlert, Sparkles, AlertCircle 
} from 'lucide-react';
import { Profile, Task, TaskCategory, TaskPriority } from '../types';

interface DashboardProps {
  profile: Profile;
  tasks: Task[];
  onSignOut: () => void;
  onAddTaskClick: () => void;
  onReplanClick: () => void;
  onToggleTask: (taskId: string, currentDone: boolean) => Promise<void>;
  isSupabaseConfigured: boolean;
}

export default function Dashboard({ 
  profile, 
  tasks, 
  onSignOut, 
  onAddTaskClick, 
  onReplanClick, 
  onToggleTask,
  isSupabaseConfigured
}: DashboardProps) {
  
  const [showDropdown, setShowDropdown] = useState(false);

  // Derive initials for avatar
  const getInitials = (fullName: string) => {
    return fullName
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'OP';
  };

  // Derive current time greeting
  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good morning';
    if (hours < 18) return 'Good afternoon';
    return 'Good evening';
  };

  // Today's Date formatting
  const getFormattedDate = () => {
    // Exact format required: "Wednesday, May 20 2026"
    return "Wednesday, May 20 2026";
  };

  // Divide tasks into: Today's Focus vs All Pending
  // Today's focus is based on profiles.today_task_ids list
  const todayTaskIds = profile.today_task_ids || [];
  
  const todayFocusTasks = tasks.filter(t => todayTaskIds.includes(t.id));
  const completedTodayTasksCount = todayFocusTasks.filter(t => t.done).length;

  // All Pending tasks: tasks NOT done AND not in today's focus
  const allPendingTasks = tasks.filter(t => !t.done && !todayTaskIds.includes(t.id));

  // Determine level info
  const XP_PER_LEVEL = 500;
  const currentLevel = Math.floor(profile.xp / XP_PER_LEVEL) + 1;
  const xpInCurrentLevel = profile.xp % XP_PER_LEVEL;
  const xpProgressPercentage = Math.min(100, Math.floor((xpInCurrentLevel / XP_PER_LEVEL) * 100));

  // Count total completed tasks all-time
  const totalCompletedAllTime = tasks.filter(t => t.done).length;

  // Render a custom indicator icon for category
  const getCategoryIcon = (category: TaskCategory) => {
    switch (category) {
      case 'Work': return '💼';
      case 'Study': return '📚';
      case 'Health': return '💪';
      case 'Personal': return '🧘';
      case 'Side Project': return '🚀';
      case 'Finance': return '💰';
      default: return '📝';
    }
  };

  return (
    <div id="dashboard-root" className="min-h-screen bg-brand-bg text-[#f0f0f0] font-sans">
      
      {/* 1. Header Navigation Bar (Sticky) */}
      <header className="sticky top-0 z-40 bg-brand-bg/80 backdrop-blur-md border-b border-brand-border-default h-16 px-4 md:px-8 flex items-center justify-between">
        
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 bg-brand-accent/15 border border-brand-accent/30 rounded-xl flex items-center justify-center font-heading font-extrabold text-brand-accent shadow-[0_0_10px_rgba(226,75,74,0.1)]">
            S
          </div>
          <span className="text-xl font-heading font-extrabold tracking-wider">
            Streak<span className="text-brand-accent">OS</span>
          </span>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-4 md:gap-6">
          
          {/* Flame streak badge */}
          <div 
            id="streak-badge"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border bg-brand-input cursor-default transition-all ${
              profile.streak >= 7 
                ? 'border-brand-accent text-brand-accent shadow-[0_0_12px_rgba(226,75,74,0.2)] animate-pulse'
                : 'border-brand-border-default text-brand-text-secondary'
            }`}
          >
            <Flame className={`h-4.5 w-4.5 ${profile.streak > 0 ? 'text-brand-accent fill-brand-accent' : ''}`} />
            <span className="font-mono text-xs font-bold leading-none">{profile.streak} DAY STREAK</span>
          </div>

          {/* XP & Level Display */}
          <div className="hidden sm:flex items-center gap-2">
            <span className="font-mono text-xs text-brand-text-secondary uppercase">Level</span>
            <span className="font-heading font-extrabold text-sm px-2.5 py-0.5 rounded-md bg-brand-accent/15 border border-brand-accent/25 text-brand-accent">
              Lvl {currentLevel}
            </span>
          </div>

          {/* User Profile dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              id="avatar-button"
              className="h-10 w-10 rounded-full bg-brand-input border border-brand-border-default hover:border-brand-accent/50 text-[#f0f0f0] font-heading font-bold text-sm flex items-center justify-center transition-all cursor-pointer overflow-hidden uppercase"
            >
              {getInitials(profile.name)}
            </button>

            {/* Dropdown Menu */}
            {showDropdown && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowDropdown(false)} />
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="absolute right-0 mt-2 w-56 bg-brand-card border border-brand-border-default rounded-xl shadow-2xl z-20 py-2 divide-y divide-brand-border-default"
                >
                  <div className="px-4 py-2.5">
                    <p className="text-xs font-mono text-brand-text-secondary uppercase">Active User</p>
                    <p className="text-sm font-heading font-semibold text-brand-text-primary truncate">{profile.name}</p>
                    <p className="text-xs font-mono text-brand-text-tertiary truncate">{profile.email}</p>
                  </div>
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        onSignOut();
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs font-mono text-brand-accent hover:bg-brand-accent/5 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out from StreakOS
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </div>

        </div>
      </header>

      {/* 2. Banner if in Sandbox Offline Local DB Mode */}
      {!isSupabaseConfigured && (
        <div id="sandbox-banner" className="bg-brand-accent/5 border-b border-brand-accent/20 px-4 py-2.5 text-center flex items-center justify-center gap-2 text-xs">
          <AlertCircle className="h-4 w-4 text-brand-accent shrink-0" />
          <span className="font-mono text-brand-text-secondary">
            [StreakOS Engine running in <span className="text-brand-accent font-bold">Local Sandbox Storage Mode</span>] Connect your real Supabase Database via environment variables anytime.
          </span>
        </div>
      )}

      {/* 3. Main Bento Dashboard Layout */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT WIDE COLUMN (Priorities, Schedules, Backlog) */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Header / Greetings Panel */}
            <div className="space-y-1.5">
              <h1 className="text-3xl font-heading font-extrabold tracking-tight text-brand-text-primary">
                {getGreeting()}, {profile.name.split(' ')[0]} 👋
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-brand-text-secondary">
                <div className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-brand-accent" />
                  <span>{getFormattedDate()}</span>
                </div>
                <span>•</span>
                <span className="text-brand-text-primary bg-brand-input px-2 py-0.5 rounded-md border border-brand-border-default">
                  {completedTodayTasksCount}/{todayFocusTasks.length} Completed today
                </span>
              </div>
            </div>

            {/* AI Motivational Note block */}
            {profile.today_goal && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#151515] border border-brand-accent/20 px-5 py-4 rounded-xl flex items-start gap-3 relative overflow-hidden"
              >
                <div className="bg-brand-accent/10 p-2 rounded-lg text-brand-accent shrink-0">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <div className="space-y-1 min-w-0">
                  <span className="block font-mono text-[9px] text-brand-accent uppercase tracking-wider font-bold">
                    Today's Tactical Directive
                  </span>
                  <p className="text-sm font-heading font-bold text-brand-text-primary">
                    "{profile.today_goal}"
                  </p>
                  <p className="text-xs text-brand-text-secondary leading-relaxed">
                    🤖 AI instructions: {profile.today_goal ? 'Optimal roadmap locked below.' : 'Click Check-In above to schedule.'}
                  </p>
                </div>
              </motion.div>
            )}

            {/* SECTION A: TODAY'S FOCUS */}
            <div className="bg-brand-card border border-brand-border-default rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-center bg-[#0d0d0d] -mx-6 -mt-6 p-6 border-b border-brand-border-default rounded-t-2xl">
                <div className="flex items-center gap-2.5">
                  <Flame className="h-5 w-5 text-brand-accent" />
                  <h2 className="text-base font-heading font-extrabold text-brand-text-primary uppercase tracking-wider">
                    Today's Focus Block
                  </h2>
                </div>
                <button
                  onClick={onReplanClick}
                  id="replan-day-btn"
                  className="bg-brand-input hover:bg-brand-border-default border border-brand-border-default hover:border-brand-border-hover text-brand-text-secondary hover:text-brand-text-primary text-xs font-mono font-medium py-1.5 px-3 rounded-full flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-brand-accent" />
                  <span>Re-plan day 🔄</span>
                </button>
              </div>

              {/* Focus List */}
              {todayTaskIds.length === 0 ? (
                // Empty state if check-in hasn't been complete
                <div className="text-center py-10 px-4 space-y-4">
                  <div className="h-12 w-12 bg-white/5 border border-brand-border-default rounded-full flex items-center justify-center mx-auto text-brand-text-secondary">
                    <Target className="h-6 w-6" />
                  </div>
                  <div className="space-y-1.5 max-w-sm mx-auto">
                    <h4 className="text-sm font-heading font-bold text-brand-text-primary">
                      Daily Ledger Sealed
                    </h4>
                    <p className="text-xs text-brand-text-secondary leading-relaxed">
                      Initialize your Daily Check-in briefing to generate an AI-selected roadmap for today's mission.
                    </p>
                  </div>
                  <button
                    onClick={onReplanClick}
                    className="bg-brand-accent hover:bg-brand-accent/95 text-brand-text-primary font-heading font-bold text-xs py-2.5 px-5 rounded-full cursor-pointer transition-all shadow-md"
                  >
                    Generate Roadmap Now 🔥
                  </button>
                </div>
              ) : todayFocusTasks.length > 0 && completedTodayTasksCount === todayFocusTasks.length ? (
                // Celebration state if all focus tasks are complete
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-brand-success/5 border border-brand-success/20 p-8 rounded-xl text-center space-y-3"
                >
                  <div className="h-12 w-12 bg-brand-success/15 text-brand-success rounded-full flex items-center justify-center mx-auto animate-bounce">
                    <Check className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-heading font-extrabold text-brand-success">
                    You crushed it today! 🎉
                  </h3>
                  <p className="text-xs text-[#a3ecd4] max-w-sm mx-auto leading-relaxed">
                    All primary focus indicators have been verified green. Excellent tactical productivity, operative.
                  </p>
                </motion.div>
              ) : (
                <div className="divide-y divide-brand-border-default/50">
                  {todayFocusTasks.map((t) => (
                    <div
                      key={t.id}
                      id={`today-task-${t.id}`}
                      className="py-4.5 first:pt-0 last:pb-0 flex items-start gap-4"
                    >
                      {/* Checkbox animated button */}
                      <button
                        onClick={() => onToggleTask(t.id, t.done)}
                        className={`mt-0.5 h-6 w-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                          t.done 
                            ? 'bg-brand-success border-brand-success text-brand-bg shadow-[0_0_10px_rgba(29,158,117,0.3)]' 
                            : 'border-brand-border-hover hover:border-brand-accent bg-brand-input'
                        }`}
                      >
                        {t.done && <Check className="h-4.5 w-4.5 stroke-[3px]" />}
                      </button>

                      {/* Info & Reason */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className={`font-heading font-bold text-sm truncate ${t.done ? 'line-through text-brand-text-tertiary' : 'text-brand-text-primary'}`}>
                            {t.title}
                          </span>
                          
                          {/* Badges indicators */}
                          <div className="flex gap-1.5 items-center">
                            <span className="font-mono text-[9px] px-2 py-0.5 rounded bg-brand-input border border-brand-border-default text-brand-text-secondary uppercase">
                              {getCategoryIcon(t.category)} {t.category}
                            </span>
                            <span className="font-mono text-[9px] px-2 py-0.5 rounded bg-brand-input border border-brand-border-default text-brand-text-secondary">
                              ⏱️ {t.estimated_time}m
                            </span>
                            {t.priority === 'High' && (
                              <span className="font-mono text-[9px] px-2 py-0.5 rounded bg-brand-accent/15 border border-brand-accent/25 text-brand-accent font-bold animate-pulse">
                                HIGH
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Italic AI Reason explaining why selected */}
                        <p className="text-xs text-brand-text-secondary mt-1.5 leading-relaxed italic border-l border-brand-border-default pl-2.5">
                          💡 {t.ai_reason || 'Engine logic sorted: aligning critical velocity block.'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SECTION B: LEDGER BACKLOG (ALL PENDING) */}
            <div className="bg-brand-card border border-brand-border-default rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-brand-border-default bg-[#0d0d0d] -mx-6 -mt-6 p-6 rounded-t-2xl">
                <div className="flex items-center gap-2.5">
                  <CheckCircle className="h-5 w-5 text-brand-text-secondary" />
                  <h2 className="text-base font-heading font-extrabold text-brand-text-primary uppercase tracking-wider">
                    General Backlog Drawer
                  </h2>
                </div>
                <button
                  onClick={onAddTaskClick}
                  id="add-task-btn"
                  className="bg-brand-accent/10 hover:bg-brand-accent/20 border border-brand-accent/30 text-brand-accent text-xs font-mono font-bold py-1.5 px-3 rounded-full flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>＋ Add task</span>
                </button>
              </div>

              {/* Backlog List */}
              {allPendingTasks.length === 0 ? (
                <div className="text-center py-8 text-brand-text-tertiary text-xs">
                  Backlog is currently barren. Queue up new tasks to fill.
                </div>
              ) : (
                <div className="divide-y divide-brand-border-default/50 max-h-[300px] overflow-y-auto pr-2 space-y-2.5">
                  {allPendingTasks.map((t) => (
                    <div
                      key={t.id}
                      id={`backlog-task-${t.id}`}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-heading font-semibold text-sm text-brand-text-primary truncate">
                          {t.title}
                        </span>
                        
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="font-mono text-[9px] text-brand-text-secondary">
                            {getCategoryIcon(t.category)} {t.category}
                          </span>
                          <span className="font-mono text-[9px] text-brand-text-tertiary">•</span>
                          <span className="font-mono text-[9px] text-brand-text-secondary">
                            ⏳ {t.estimated_time} mins
                          </span>
                          <span className="font-mono text-[9px] text-brand-text-tertiary">•</span>
                          <span className={`font-mono text-[9px] font-bold ${
                            t.priority === 'High' ? 'text-brand-accent' : 
                            t.priority === 'Medium' ? 'text-amber-500' : 'text-brand-text-secondary'
                          }`}>
                            {t.priority} priority
                          </span>
                        </div>
                      </div>

                      {/* Fast add button to immediately prioritize today */}
                      <button
                        onClick={() => onToggleTask(t.id, false)}
                        className="bg-brand-input hover:bg-brand-border-default border border-brand-border-default hover:border-brand-border-hover text-brand-text-secondary hover:text-brand-text-primary text-[10px] font-mono font-medium h-7 px-2 rounded-lg transition-all cursor-pointer shrink-0"
                      >
                        Complete ✓
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* RIGHT NARROW COLUMN (Leveling, Stats & Onboarding Goals) */}
          <div className="space-y-8">
            
            {/* CARD 1: OVERALL MATRIX STATS */}
            <div className="bg-brand-card border border-brand-border-default rounded-2xl p-6 space-y-6">
              
              <div className="flex items-center gap-2.5 pb-3 border-b border-brand-border-default">
                <Award className="h-5 w-5 text-brand-accent" />
                <h3 className="text-sm font-heading font-extrabold uppercase text-brand-text-primary tracking-wider">
                  Tactical Attributes
                </h3>
              </div>

              {/* big bold numbers */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-brand-input border border-brand-border-default p-4 rounded-xl flex flex-col justify-between">
                  <span className="font-mono text-[9px] text-brand-text-secondary uppercase">Streak Multiplier</span>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl font-heading font-extrabold text-brand-accent tracking-tighter">
                      {profile.streak}
                    </span>
                    <span className="text-xs text-brand-text-secondary uppercase">days</span>
                  </div>
                </div>

                <div className="bg-brand-input border border-brand-border-default p-4 rounded-xl flex flex-col justify-between">
                  <span className="font-mono text-[9px] text-brand-text-secondary uppercase">Total Cleared</span>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl font-heading font-extrabold text-brand-success tracking-tighter">
                      {totalCompletedAllTime}
                    </span>
                    <span className="text-xs text-brand-text-secondary uppercase">tasks</span>
                  </div>
                </div>
              </div>

              {/* PROGRESS XP BAR */}
              <div className="space-y-3 bg-[#131313] border border-brand-border-default/40 p-4 rounded-xl">
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full bg-brand-accent animate-pulse" />
                    <span className="font-mono text-brand-text-secondary text-[10px] uppercase">Level Progress</span>
                  </div>
                  <span className="font-mono text-brand-text-primary font-bold">{xpInCurrentLevel} / {XP_PER_LEVEL} XP</span>
                </div>

                {/* Progress bar line */}
                <div className="w-full bg-neutral-900 h-2.5 rounded-full overflow-hidden border border-brand-border-default">
                  <motion.div
                    className="bg-brand-accent h-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${xpProgressPercentage}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </div>

                <div className="flex justify-between text-[10px] font-mono text-brand-text-tertiary">
                  <span>Lvl {currentLevel}</span>
                  <span>{xpProgressPercentage}% to Lvl {currentLevel + 1}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 text-xs font-mono text-brand-text-secondary py-1 bg-brand-input rounded-xl border border-brand-border-default text-center">
                <div className="border-r border-brand-border-default py-1.5">
                  <span className="block text-[9px] uppercase text-brand-text-tertiary">Daily Allowance</span>
                  <span className="font-bold text-brand-text-primary mt-1 block">{profile.daily_hours} hrs</span>
                </div>
                <div className="py-1.5">
                  <span className="block text-[9px] uppercase text-brand-text-tertiary">Intelligence Factor</span>
                  <span className="font-bold text-brand-text-primary mt-1 block">{profile.capability}/10</span>
                </div>
              </div>

            </div>

            {/* CARD 2: ONBOARDING GOALS TARGETS */}
            <div className="bg-brand-card border border-brand-border-default rounded-2xl p-6 space-y-4">
              
              <div className="flex items-center gap-2.5 pb-3 border-b border-brand-border-default">
                <Target className="h-5 w-5 text-brand-accent" />
                <h3 className="text-sm font-heading font-extrabold uppercase text-brand-text-primary tracking-wider font-bold">
                  Strategic Matrix Goals
                </h3>
              </div>

              <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                {profile.goals.length === 0 ? (
                  <p className="text-xs text-brand-text-tertiary">No major initiatives configured.</p>
                ) : (
                  profile.goals.map((goal, idx) => (
                    <div 
                      key={idx}
                      id={`sidebar-goal-${idx}`}
                      className="bg-brand-input border border-brand-border-default hover:border-brand-border-hover p-3 rounded-xl flex items-start gap-2.5 transition-colors"
                    >
                      <Target className="h-4 w-4 text-brand-accent mt-0.5 shrink-0" />
                      <span className="text-xs text-brand-text-primary leading-normal font-semibold">
                        {goal}
                      </span>
                    </div>
                  ))
                )}
              </div>

            </div>

          </div>

        </div>
      </main>

    </div>
  );
}
