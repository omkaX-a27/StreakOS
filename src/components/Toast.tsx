import { AnimatePresence, motion } from 'motion/react';
import { Award, Zap } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'xp' | 'streak' | 'info';
  xpAmount?: number;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onRemove: (id: string) => void;
}

export default function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  return (
    <div id="toast-container" className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            id={`toast-${toast.id}`}
            layout
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
            className="pointer-events-auto flex items-center gap-3 bg-[#111111] border border-brand-accent/20 px-4 py-3 rounded-xl shadow-2xl min-w-[200px]"
          >
            {toast.type === 'xp' ? (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-accent/10 text-brand-accent">
                <Zap className="h-5 w-5 fill-brand-accent" />
              </div>
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-success/10 text-brand-success">
                <Award className="h-5 w-5" />
              </div>
            )}
            
            <div className="flex flex-col">
              <span className="text-xs font-mono text-brand-text-secondary uppercase tracking-wider">
                {toast.type === 'xp' ? 'XP Gain Detected' : 'Level Accomplished'}
              </span>
              <span className="text-sm font-heading font-semibold text-brand-text-primary">
                {toast.text}
              </span>
            </div>

            <button
              onClick={() => onRemove(toast.id)}
              className="ml-auto text-brand-text-secondary hover:text-brand-text-primary text-xs transition-colors pr-1"
            >
              ×
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
