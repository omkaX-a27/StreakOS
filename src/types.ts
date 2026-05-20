export type TaskCategory = 'Work' | 'Study' | 'Health' | 'Personal' | 'Side Project' | 'Finance';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface Profile {
  id: string; // matches auth.users.id
  name: string;
  email: string;
  daily_hours: number;
  capability: number;
  streak: number;
  xp: number;
  goals: string[];
  last_checkin: string | null; // ISO timestamp or Date string
  last_task_done_date: string | null; // Date (YYYY-MM-DD)
  today_goal: string | null;
  today_task_ids: string[] | null;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimated_time: number; // in minutes
  done: boolean;
  created_at: string;
  ai_reason?: string; // transient/stored to assist frontend display
}

export interface AIPlanningResult {
  todaysTasks: {
    id: string;
    reason: string;
  }[];
  motivationalNote: string;
  estimatedCompletion: string;
}
