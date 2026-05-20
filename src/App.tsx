import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Flame, Key, Lock, Mail, User, ShieldAlert, Sparkles, Terminal, 
  ChevronRight, Compass, Shield, CheckCircle 
} from 'lucide-react';
import { dbService } from './supabaseClient';
import { Profile, Task, TaskCategory, TaskPriority } from './types';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import DailyCheckinModal from './components/DailyCheckinModal';
import AddTaskModal from './components/AddTaskModal';
import ToastContainer, { ToastMessage } from './components/Toast';

export default function App() {
  const [sessionUser, setSessionUser] = useState<{ id: string; email: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  
  // High-level App Load flags
  const [isAppLoading, setIsAppLoading] = useState<boolean>(true);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(false);
  const [onboardingStepActive, setOnboardingStepActive] = useState<boolean>(false);

  // Auth form states
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState<string | null>(null);

  // Modals trigger states
  const [isCheckinOpen, setIsCheckinOpen] = useState<boolean>(false);
  const [isAddTaskOpen, setIsAddTaskOpen] = useState<boolean>(false);

  // Actions loading flags
  const [isSubmittingOnboarding, setIsSubmittingOnboarding] = useState<boolean>(false);
  const [isSubmittingPrioritization, setIsSubmittingPrioritization] = useState<boolean>(false);
  const [isSubmittingTaskAddition, setIsSubmittingTaskAddition] = useState<boolean>(false);

  // Gamification notifications state
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Add toast notification helper
  const addToast = (text: string, type: 'xp' | 'streak' | 'info' = 'xp') => {
    const id = `toast_${Math.random().toString(36).substr(2, 9)}`;
    setToasts(prev => [...prev, { id, text, type }]);
    
    // Auto remove after 2.5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 2500);
  };

  const handleToastRemove = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // 1. Check current session on app boot
  useEffect(() => {
    const checkSession = async () => {
      setIsAppLoading(true);
      try {
        const user = await dbService.getCurrentUser();
        if (user) {
          setSessionUser(user);
          await loadUserData(user.id);
        }
      } catch (err) {
        console.error("Initial session fetch failed:", err);
      } finally {
        setIsAppLoading(false);
      }
    };
    checkSession();
  }, []);

  // 2. Load profile and tasks for logged-in user
  const loadUserData = async (userId: string) => {
    try {
      const userProfile = await dbService.getProfile(userId);
      if (userProfile) {
        setProfile(userProfile);
        const userTasks = await dbService.getTasks(userId);
        setTasks(userTasks);

        // Determine if daily check-in modal needs to pop up automatically
        const todayStr = "2026-05-20"; // Standard static comparison or dynamic
        if (userProfile.last_checkin !== todayStr) {
          setIsCheckinOpen(true);
        }
      } else {
        // Redirection to onboarding required as user exists but profile row doesn't
        setOnboardingStepActive(true);
      }
    } catch (err) {
      console.error("Failed to fetch user profiles or tasks:", err);
    }
  };

  // 3. User Authentication flows
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword) return;
    setAuthError(null);
    setIsAuthLoading(true);

    try {
      if (authMode === 'register') {
        const user = await dbService.signUp(authEmail, authPassword);
        if (user) {
          setSessionUser(user);
          // New signups must complete onboarding first
          setOnboardingStepActive(true);
        }
      } else {
        const user = await dbService.signIn(authEmail, authPassword);
        if (user) {
          setSessionUser(user);
          await loadUserData(user.id);
        }
      }
    } catch (err: any) {
      setAuthError(err.message || 'Authorization failed. Please inspect input.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setIsAuthLoading(true);
    try {
      const user = await dbService.signInWithGoogle();
      if (user && 'id' in user) {
        setSessionUser(user);
        await loadUserData(user.id);
      } else {
        // OAuth redirect triggers automatically if real supabase is configured
        addToast("Supabase Google Sign-In redirect initiated", "info");
      }
    } catch (err: any) {
      setAuthError(err.message || 'Google Authentication failed.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await dbService.signOut();
    setSessionUser(null);
    setProfile(null);
    setTasks([]);
    setOnboardingStepActive(false);
    setIsCheckinOpen(false);
    setIsAddTaskOpen(false);
    addToast("Logged out successfully.", "info");
  };

  // 4. Onboarding Complete Handler
  const handleOnboardingComplete = async (onboardingData: {
    name: string;
    dailyHours: number;
    goals: string[];
    initialTasks: {
      title: string;
      category: TaskCategory;
      priority: TaskPriority;
      estimated_time: number;
    }[];
  }) => {
    if (!sessionUser) return;
    setIsSubmittingOnboarding(true);

    try {
      // Create initial profile row
      const newProfile = await dbService.createProfile({
        id: sessionUser.id,
        email: sessionUser.email,
        name: onboardingData.name,
        daily_hours: onboardingData.dailyHours,
        goals: onboardingData.goals,
        capability: 5,
        streak: 0,
        xp: 0,
        last_checkin: null,
      });

      setProfile(newProfile);

      // Bulk create mapped initial tasks
      const createdTasks = await dbService.bulkCreateTasks(sessionUser.id, onboardingData.initialTasks);
      setTasks(createdTasks);

      // Onboarding successfully completed
      setOnboardingStepActive(false);
      
      // Since it's day one, pop the daily checkin modal right after onboarding completes!
      setIsCheckinOpen(true);
      addToast("Profile synchronized. Onboarding verified! 🚀", "info");
    } catch (err: any) {
      addToast(`Onboarding initialization failed: ${err.message}`, "info");
    } finally {
      setIsSubmittingOnboarding(false);
    }
  };

  // 5. Daily check-in day start (Prioritize backlog)
  const handleStartDay = async (todayGoal: string) => {
    if (!sessionUser || !profile) return;
    setIsSubmittingPrioritization(true);

    try {
      const pendingTasks = tasks.filter(t => !t.done);
      const res = await fetch('/api/ai/prioritize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profile.name,
          capability: profile.capability,
          daily_hours: profile.daily_hours,
          today_goal: todayGoal,
          pending_tasks: pendingTasks
        })
      });

      if (!res.ok) throw new Error("Prioritization engine timeout");
      const prioritizeData = await res.json();

      // Store AI reasons visually in task state
      const taskReasonsMap = new Map<string, string>(
        prioritizeData.todaysTasks.map((item: any) => [item.id, item.reason])
      );

      setTasks(prev => prev.map(t => {
        if (taskReasonsMap.has(t.id)) {
          return { ...t, ai_reason: taskReasonsMap.get(t.id) };
        }
        return t;
      }));

      // Extract ids to focus
      const todayTaskIds = prioritizeData.todaysTasks.map((t: any) => t.id);
      
      // Save results + goal details into profile
      const todayStr = "2026-05-20";
      const updatedProfile = await dbService.updateProfile(sessionUser.id, {
        today_goal: todayGoal,
        today_task_ids: todayTaskIds,
        last_checkin: todayStr
      });

      setProfile(updatedProfile);
      setIsCheckinOpen(false);
      addToast("Optimal daily schedule loaded. Lets execute! 🔥", "info");
    } catch (err) {
      console.error("AI prioritization failed, sorting by standard priority rules...", err);
      // Fallback
      const fallbackIds = tasks.filter(t => !t.done).slice(0, 3).map(t => t.id);
      const todayStr = "2026-05-20";
      const updatedProfile = await dbService.updateProfile(sessionUser.id, {
        today_goal: todayGoal,
        today_task_ids: fallbackIds,
        last_checkin: todayStr
      });
      setProfile(updatedProfile);
      setIsCheckinOpen(false);
      addToast("Prioritization locked via priority hierarchy fallback.", "info");
    } finally {
      setIsSubmittingPrioritization(false);
    }
  };

  // 6. Manual Task Addition from dashboard
  const handleAddNewTask = async (task: {
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    estimated_time: number;
  }) => {
    if (!sessionUser) return;
    setIsSubmittingTaskAddition(true);

    try {
      const created = await dbService.createTask(sessionUser.id, task);
      setTasks(prev => [created, ...prev]);
      addToast("Task queued to catalog backlog", "info");
      setIsAddTaskOpen(false);
    } catch (err: any) {
      addToast(`Task creation failed: ${err.message}`, "info");
    } finally {
      setIsSubmittingTaskAddition(false);
    }
  };

  // 7. Toggle task checklist (XP and streaks award)
  const handleToggleTaskChecklist = async (taskId: string, currentDone: boolean) => {
    if (!sessionUser || !profile) return;
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;

    const nextDoneState = !currentDone;

    try {
      const updated = await dbService.updateTask(sessionUser.id, taskId, { done: nextDoneState });
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updated } : t));

      // XP triggers only when transitioning from Undone -> Done
      if (nextDoneState) {
        let xpGained = 10;
        if (targetTask.priority === 'High') xpGained = 30;
        else if (targetTask.priority === 'Medium') xpGained = 20;

        const updatedXP = profile.xp + xpGained;
        const currentLvl = Math.floor(profile.xp / 500) + 1;
        const nextLvl = Math.floor(updatedXP / 500) + 1;

        const profileUpdates: Partial<Profile> = {
          xp: updatedXP
        };

        // Day Streak calculation (increments by 1 on completing at least 1 task today)
        const todayDateStr = "2026-05-20";
        if (profile.last_task_done_date !== todayDateStr) {
          profileUpdates.last_task_done_date = todayDateStr;
          
          let nextStreakCount = 1;
          if (profile.last_task_done_date) {
            const last = new Date(profile.last_task_done_date);
            const today = new Date(todayDateStr);
            const diffDays = Math.ceil(Math.abs(today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
            
            if (diffDays === 1) {
              nextStreakCount = profile.streak + 1;
            } else {
              nextStreakCount = 1;
            }
          }
          profileUpdates.streak = nextStreakCount;
          addToast(`DAY STREAK MAINTAINED! Now ${nextStreakCount} Days Active! 🔥`, "streak");
        }

        const refreshedProfile = await dbService.updateProfile(sessionUser.id, profileUpdates);
        setProfile(refreshedProfile);
        
        addToast(`+${xpGained} XP COMPLETED!`, "xp");

        if (nextLvl > currentLvl) {
          addToast(`LEVEL UP! REACHED LEVEL ${nextLvl}! 🏆`, "info");
        }
      } else {
        // Toggle back to undone - reverse the XP
        let xpLost = 10;
        if (targetTask.priority === 'High') xpLost = 30;
        else if (targetTask.priority === 'Medium') xpLost = 20;

        const updatedXP = Math.max(0, profile.xp - xpLost);
        const refreshedProfile = await dbService.updateProfile(sessionUser.id, { xp: updatedXP });
        setProfile(refreshedProfile);
      }
    } catch (err: any) {
      addToast(`Sync error: ${err.message}`, "info");
    }
  };

  // Render Loader spinner overlay
  if (isAppLoading) {
    return (
      <div className="min-h-screen bg-brand-bg flex flex-col items-center justify-center space-y-4">
        <div className="h-10 w-10 border-4 border-brand-accent/35 border-t-brand-accent rounded-full animate-spin" />
        <span className="font-mono text-xs text-brand-text-secondary uppercase tracking-widest animate-pulse">
          Booting StreakOS Environment...
        </span>
      </div>
    );
  }

  // ONBOARDING VIEW
  if (sessionUser && onboardingStepActive) {
    return (
      <>
        <Onboarding
          email={sessionUser.email}
          onComplete={handleOnboardingComplete}
          isSubmitting={isSubmittingOnboarding}
        />
        <ToastContainer toasts={toasts} onRemove={handleToastRemove} />
      </>
    );
  }

  // CORE DASHBOARD VIEW
  if (sessionUser && profile) {
    return (
      <>
        <Dashboard
          profile={profile}
          tasks={tasks}
          onSignOut={handleSignOut}
          onAddTaskClick={() => setIsAddTaskOpen(true)}
          onReplanClick={() => setIsCheckinOpen(true)}
          onToggleTask={handleToggleTaskChecklist}
          isSupabaseConfigured={!dbService.isLocalMode}
        />

        {/* Daily check-in modal */}
        <DailyCheckinModal
          profile={profile}
          isOpen={isCheckinOpen}
          onStartDay={handleStartDay}
          isSubmitting={isSubmittingPrioritization}
        />

        {/* Add task modal */}
        <AddTaskModal
          isOpen={isAddTaskOpen}
          onClose={() => setIsAddTaskOpen(false)}
          onAdd={handleAddNewTask}
          isSubmitting={isSubmittingTaskAddition}
        />

        {/* Gamified visual notifications */}
        <ToastContainer toasts={toasts} onRemove={handleToastRemove} />
      </>
    );
  }

  // UNAUTHENTICATED AUTHENTICATION VIEW
  return (
    <div id="unauth-container" className="min-h-screen bg-brand-bg text-[#f0f0f0] font-sans flex flex-col lg:flex-row-reverse relative overflow-hidden">
      
      {/* Decorative Grid Line Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(226,75,74,0.05),transparent_60%)] pointer-events-none" />

      {/* Hero Branding Column */}
      <div className="lg:w-1/2 bg-[#090909] border-b lg:border-b-0 lg:border-l border-brand-border-default flex flex-col justify-center p-8 md:p-16 relative">
        <div className="max-w-md mx-auto space-y-6">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-brand-accent border border-brand-accent/25 px-2.5 py-0.5 rounded bg-brand-accent/10 font-bold">
              SYSTEM STATUS: ONLINE
            </span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-heading font-extrabold text-brand-text-primary tracking-tight leading-none">
              Streaks<span className="text-brand-accent">OS</span>
            </h1>
            <p className="text-sm text-brand-text-secondary leading-relaxed font-semibold">
              The gamified Cognitive Operating System designed for high-velocity operators. Level up your daily metrics, lock your focus paths, and crush backlogs guided by secure artificial cognition.
            </p>
          </div>

          {/* Quick core perks bullet lists */}
          <div className="space-y-3.5 pt-4">
            <div className="flex gap-3">
              <div className="mt-0.5 text-brand-accent shrink-0">
                <Flame className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-mono uppercase text-brand-text-primary">Gamified Streaks Engine</h4>
                <p className="text-xs text-brand-text-secondary mt-0.5">Stack XP points on completes, track active day-streaks, and advance through profile levels.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="mt-0.5 text-brand-accent shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-mono uppercase text-brand-text-primary">AI Backlog Prioritization</h4>
                <p className="text-xs text-brand-text-secondary mt-0.5">Stagger tasks to fit hours limits. AI sorts backlog to support goals dynamically.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Authentication controls column */}
      <div className="lg:w-1/2 flex items-center justify-center p-8 md:p-16">
        <div className="w-full max-w-sm space-y-8">
          
          {/* Logo container */}
          <div className="space-y-2">
            <span className="text-2xl font-heading font-extrabold tracking-wide">
              Streak<span className="text-brand-accent">OS</span>
            </span>
            <p className="text-xs font-mono text-brand-text-secondary uppercase">
              Operative Authentication Terminal
            </p>
          </div>

          {/* Error notice */}
          {authError && (
            <div className="bg-brand-accent/10 border border-brand-accent/25 px-4 py-3 rounded-xl flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-brand-accent mt-0.5 shrink-0" />
              <span className="text-xs text-brand-accent font-medium leading-normal">
                {authError}
              </span>
            </div>
          )}

          {/* Auth form */}
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            
            <div>
              <label htmlFor="auth-email-input" className="block text-[10px] font-mono text-brand-text-secondary uppercase mb-2">
                Operational Email Handle
              </label>
              <div className="relative">
                <input
                  id="auth-email-input"
                  type="email"
                  required
                  placeholder="name@domain.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full bg-brand-input border border-brand-border-default focus:border-brand-accent outline-none text-brand-text-primary px-4 py-3 pl-11 rounded-xl text-sm transition-all text-sm"
                />
                <Mail className="absolute left-4 top-3.5 h-4 w-4 text-brand-text-tertiary" />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password-input" className="block text-[10px] font-mono text-brand-text-secondary uppercase mb-2">
                Passcode Guard
              </label>
              <div className="relative">
                <input
                  id="auth-password-input"
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full bg-brand-input border border-brand-border-default focus:border-brand-accent outline-none text-brand-text-primary px-4 py-3 pl-11 rounded-xl text-sm transition-all text-sm"
                />
                <Lock className="absolute left-4 top-3.5 h-4 w-4 text-brand-text-tertiary" />
              </div>
            </div>

            <button
              type="submit"
              id="auth-submit-btn"
              disabled={isAuthLoading || !authEmail || !authPassword}
              className="w-full bg-brand-accent hover:bg-brand-accent/90 disabled:opacity-40 select-none text-brand-text-primary font-heading font-extrabold py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              {isAuthLoading ? (
                <span>Syncing Terminal...</span>
              ) : authMode === 'login' ? (
                <>
                  Access StreakOS Terminal <ChevronRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  Request Operator License <ChevronRight className="h-4 w-4" />
                </>
              )}
            </button>

          </form>

          {/* Auth switch anchor logic */}
          <div className="space-y-4">
            
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-x-0 h-[1px] bg-brand-border-default" />
              <span className="relative bg-brand-bg px-3.5 font-mono text-[9px] uppercase text-brand-text-tertiary">
                Direct Protocols
              </span>
            </div>

            {/* Google OAuth trigger */}
            <button
              onClick={handleGoogleLogin}
              id="google-oauth-btn"
              type="button"
              className="w-full bg-brand-input hover:bg-brand-border-default text-brand-text-primary border border-brand-border-default py-3.5 rounded-xl font-heading font-semibold text-xs transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5.04c1.64 0 3.12.56 4.28 1.67l3.2-3.2C17.52 1.58 14.97 1 12 1 7.35 1 3.42 3.68 1.52 7.58l3.75 2.9C6.18 7.15 8.87 5.04 12 5.04z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.46c-.28 1.47-1.11 2.71-2.36 3.55l3.66 2.84c2.14-1.97 3.39-4.88 3.39-8.54z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.78a6.98 6.98 0 010-4.16L1.52 7.72C.55 9.64 0 11.76 0 14c0 2.24.55 4.36 1.52 6.28l3.75-2.9a7.08 7.08 0 010-2.6z"
                />
                <path
                  fill="#34A353"
                  d="M12 23c3.24 0 5.97-1.08 7.96-2.91l-3.66-2.84c-1.1.74-2.51 1.18-4.3 1.18-3.13 0-5.82-2.11-6.77-5.44l-3.75 2.9C3.42 20.32 7.35 23 12 23z"
                />
              </svg>
              <span>Authorize via Google Account</span>
            </button>

            {/* Account toggle link */}
            <div className="text-center">
              <button
                onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                className="text-xs font-mono text-brand-text-secondary hover:text-brand-accent transition-colors underline bg-transparent border-none cursor-pointer"
              >
                {authMode === 'login' 
                  ? 'Request License? Create Account' 
                  : 'Already Licensed? Access Control'}
              </button>
            </div>

          </div>

        </div>
      </div>

    </div>
  );
}
