import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Target, Sparkles, BrainCircuit } from 'lucide-react';
import { Profile } from '../types';

interface DailyCheckinModalProps {
  profile: Profile;
  isOpen: boolean;
  onStartDay: (todayGoal: string) => Promise<void>;
  isSubmitting: boolean;
}

export default function DailyCheckinModal({ profile, isOpen, onStartDay, isSubmitting }: DailyCheckinModalProps) {
  const [goal, setGoal] = useState<string>('');
  const [aiQuestion, setAiQuestion] = useState<string>('');
  const [isLoadingQuestion, setIsLoadingQuestion] = useState<boolean>(false);

  // Fetch AI greeting question once when modal opens
  useEffect(() => {
    if (isOpen) {
      setIsLoadingQuestion(true);
      fetch('/api/ai/greeting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profile.name }),
      })
        .then((res) => res.json())
        .then((data) => {
          setAiQuestion(data.greeting || `What's your primary mission today, ${profile.name}?`);
        })
        .catch(() => {
          setAiQuestion(`What's your primary mission today, ${profile.name}?`);
        })
        .finally(() => {
          setIsLoadingQuestion(false);
        });
    }
  }, [isOpen, profile.name]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (goal.trim() && !isSubmitting) {
      onStartDay(goal.trim());
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="checkin-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#000000]/85 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            className="w-full max-w-lg bg-brand-card border border-brand-border-default hover:border-brand-border-hover rounded-2xl shadow-2xl relative z-10 overflow-hidden"
          >
            {/* Top Design Decor */}
            <div className="absolute top-0 inset-x-0 h-[3px] bg-brand-accent shadow-[0_0_15px_#E24B4A]" />

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              
              {/* Header Box */}
              <div className="flex items-center gap-3">
                <div className="bg-brand-accent/10 border border-brand-accent/25 p-2 rounded-xl text-brand-accent">
                  <BrainCircuit className="h-6 w-6" />
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-brand-text-secondary tracking-widest block">
                    Daily Tactical Interface
                  </span>
                  <h3 className="text-lg font-heading font-extrabold text-brand-text-primary tracking-tight">
                    StreakOS Mission Briefing
                  </h3>
                </div>
              </div>

              {/* Dynamic AI Greeting Card */}
              <div className="bg-brand-input border border-brand-border-default p-5 rounded-xl space-y-3 relative overflow-hidden">
                <div className="absolute -right-3 -top-3 text-brand-accent/10">
                  <Sparkles className="h-20 w-20" />
                </div>
                
                <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-brand-accent border border-brand-accent/20 bg-brand-accent/5 px-2 py-0.5 rounded-full font-bold">
                  <Sparkles className="h-3 w-3" /> Cognitive Assistant
                </span>

                {isLoadingQuestion ? (
                  <div className="space-y-2 py-2">
                    <div className="h-4 bg-[#262626] rounded-full animate-pulse w-3/4" />
                    <div className="h-4 bg-[#262626] rounded-full animate-pulse w-1/2" />
                  </div>
                ) : (
                  <p className="text-brand-text-primary font-heading font-bold text-base leading-relaxed">
                    {aiQuestion}
                  </p>
                )}
              </div>

              {/* Text Input Block */}
              <div className="space-y-2">
                <label htmlFor="mission-goal-text" className="block text-xs font-mono text-brand-text-secondary uppercase">
                  Today's Overriding Focus
                </label>
                <textarea
                  id="mission-goal-text"
                  required
                  rows={3}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g. Crush the React integration, design landing frame, push code repo to remote hub"
                  className="w-full bg-brand-input border border-brand-border-default focus:border-brand-accent outline-none text-brand-text-primary px-4 py-3 rounded-xl text-sm transition-all resize-none leading-relaxed"
                />
                <span className="block text-[10px] text-brand-text-tertiary">
                  Your pending backlog will be analyzed, filtered, and prioritized to map exactly to this focus.
                </span>
              </div>

              {/* Controls */}
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  id="checkin-submit-btn"
                  disabled={!goal.trim() || isSubmitting || isLoadingQuestion}
                  className="flex-1 bg-brand-accent hover:bg-brand-accent/90 disabled:opacity-40 disabled:cursor-not-allowed text-brand-text-primary font-heading font-extrabold py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer text-sm"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      AI Prioritization Running...
                    </>
                  ) : (
                    <>
                      Start my day 🔥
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
