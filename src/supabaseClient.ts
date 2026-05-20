import { createClient } from '@supabase/supabase-js';
import { Profile, Task, TaskCategory, TaskPriority } from './types';

const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || '';

// Detect if we have real Supabase credentials
export const isSupabaseConfigured = 
  supabaseUrl && 
  supabaseUrl !== 'MY_SUPABASE_URL' && 
  supabaseUrl !== 'VITE_SUPABASE_URL' &&
  supabaseAnonKey &&
  supabaseAnonKey !== 'MY_SUPABASE_ANON_KEY' &&
  supabaseAnonKey !== 'VITE_SUPABASE_ANON_KEY';

// Initialize the real supabase client if configured
export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

/**
 * High-fidelity fallback database for Sandbox Local Mode using LocalStorage.
 * Mimics Supabase authentication and database operations perfectly.
 */
class LocalDatabase {
  private getStorageItem<T>(key: string, defaultValue: T): T {
    const item = localStorage.getItem(key);
    if (!item) return defaultValue;
    try {
      return JSON.parse(item);
    } catch {
      return defaultValue;
    }
  }

  private setStorageItem<T>(key: string, value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
  }

  get currentUser() {
    return this.getStorageItem<{ id: string; email: string } | null>('streak_os_user', null);
  }

  setCurrentUser(user: { id: string; email: string } | null) {
    this.setStorageItem('streak_os_user', user);
  }

  getProfiles(): Profile[] {
    return this.getStorageItem<Profile[]>('streak_os_profiles', []);
  }

  saveProfiles(profiles: Profile[]) {
    this.setStorageItem('streak_os_profiles', profiles);
  }

  getTasks(): Task[] {
    return this.getStorageItem<Task[]>('streak_os_tasks', []);
  }

  saveTasks(tasks: Task[]) {
    this.setStorageItem('streak_os_tasks', tasks);
  }
}

const localDB = new LocalDatabase();

/**
 * Wrapper client integrating either Real Supabase or Sandbox Local Mode transparently.
 */
export const dbService = {
  isLocalMode: !isSupabaseConfigured,

  // --- Auth Section ---
  async getCurrentUser() {
    if (isSupabaseConfigured && supabase) {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) return null;
      return user ? { id: user.id, email: user.email || '' } : null;
    }
    return localDB.currentUser;
  },

  async signUp(email: string, password: string) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      return data.user ? { id: data.user.id, email: data.user.email || '' } : null;
    } else {
      // Simulate account creation
      const existing = localDB.getProfiles().find(p => p.email === email);
      if (existing) {
        throw new Error('A user with this email already exists.');
      }
      const mockUser = { id: `usr_${Math.random().toString(36).substr(2, 9)}`, email };
      localDB.setCurrentUser(mockUser);
      return mockUser;
    }
  },

  async signIn(email: string, password: string) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.user ? { id: data.user.id, email: data.user.email || '' } : null;
    } else {
      // Simulate sign in
      const profiles = localDB.getProfiles();
      const profile = profiles.find(p => p.email === email);
      const mockUser = {
        id: profile ? profile.id : `usr_${Math.random().toString(36).substr(2, 9)}`,
        email
      };
      localDB.setCurrentUser(mockUser);
      return mockUser;
    }
  },

  async signInWithGoogle() {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) throw error;
      return data;
    } else {
      // Simulate Google login
      const mockUser = { id: 'usr_google_mock', email: 'google.guest@example.com' };
      localDB.setCurrentUser(mockUser);
      return mockUser;
    }
  },

  async signOut() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      localDB.setCurrentUser(null);
    }
  },

  // --- Profile Section ---
  async getProfile(userId: string): Promise<Profile | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (error) return null;
      return data as Profile;
    } else {
      const profiles = localDB.getProfiles();
      const profile = profiles.find(p => p.id === userId);
      return profile || null;
    }
  },

  async createProfile(profile: Partial<Profile> & { id: string; email: string }): Promise<Profile> {
    const defaultProfile: Profile = {
      id: profile.id,
      name: profile.name || 'Operative',
      email: profile.email,
      daily_hours: profile.daily_hours || 6,
      capability: profile.capability || 5,
      streak: profile.streak || 0,
      xp: profile.xp || 0,
      goals: profile.goals || [],
      last_checkin: profile.last_checkin || null,
      last_task_done_date: profile.last_task_done_date || null,
      today_goal: profile.today_goal || null,
      today_task_ids: profile.today_task_ids || null,
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .upsert(defaultProfile)
        .select()
        .single();
      if (error) throw error;
      return data as Profile;
    } else {
      const profiles = localDB.getProfiles();
      const filtered = profiles.filter(p => p.id !== profile.id);
      filtered.push(defaultProfile);
      localDB.saveProfiles(filtered);
      return defaultProfile;
    }
  },

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();
      if (error) throw error;
      return data as Profile;
    } else {
      const profiles = localDB.getProfiles();
      const index = profiles.findIndex(p => p.id === userId);
      if (index === -1) {
        throw new Error('Profile not found');
      }
      const updated = { ...profiles[index], ...updates };
      profiles[index] = updated;
      localDB.saveProfiles(profiles);
      return updated;
    }
  },

  // --- Tasks Section ---
  async getTasks(userId: string): Promise<Task[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as Task[];
    } else {
      const tasks = localDB.getTasks();
      return tasks.filter(t => t.user_id === userId);
    }
  },

  async createTask(userId: string, task: Omit<Task, 'id' | 'user_id' | 'done' | 'created_at'>): Promise<Task> {
    const newTask: Task = {
      id: `tsk_${Math.random().toString(36).substr(2, 9)}`,
      user_id: userId,
      title: task.title,
      category: task.category,
      priority: task.priority,
      estimated_time: task.estimated_time,
      done: false,
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .insert(newTask)
        .select()
        .single();
      if (error) throw error;
      return data as Task;
    } else {
      const tasks = localDB.getTasks();
      tasks.push(newTask);
      localDB.saveTasks(tasks);
      return newTask;
    }
  },

  async bulkCreateTasks(userId: string, tasksToCreate: Omit<Task, 'id' | 'user_id' | 'done' | 'created_at'>[]): Promise<Task[]> {
    const finalTasks: Task[] = tasksToCreate.map(t => ({
      id: `tsk_${Math.random().toString(36).substr(2, 9)}`,
      user_id: userId,
      title: t.title,
      category: t.category,
      priority: t.priority,
      estimated_time: t.estimated_time,
      done: false,
      created_at: new Date().toISOString()
    }));

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .insert(finalTasks)
        .select();
      if (error) throw error;
      return data as Task[];
    } else {
      const tasks = localDB.getTasks();
      tasks.push(...finalTasks);
      localDB.saveTasks(tasks);
      return finalTasks;
    }
  },

  async updateTask(userId: string, taskId: string, updates: Partial<Task>): Promise<Task> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', taskId)
        .eq('user_id', userId)
        .select()
        .single();
      if (error) throw error;
      return data as Task;
    } else {
      const tasks = localDB.getTasks();
      const index = tasks.findIndex(t => t.id === taskId && t.user_id === userId);
      if (index === -1) {
        throw new Error('Task not found');
      }
      const updated = { ...tasks[index], ...updates };
      tasks[index] = updated;
      localDB.saveTasks(tasks);
      return updated;
    }
  },

  async deleteTask(userId: string, taskId: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', userId);
      if (error) throw error;
      return true;
    } else {
      const tasks = localDB.getTasks();
      const filtered = tasks.filter(t => !(t.id === taskId && t.user_id === userId));
      localDB.saveTasks(filtered);
      return true;
    }
  }
};
