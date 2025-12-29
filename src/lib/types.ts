export interface Task {
  id: string;
  user_id: string;
  text: string;
  type: 'imperative' | 'mandatory';
  completed: boolean;
  created_at?: string;
  last_reset?: string; // Add this field
}

export interface TimerSession {
  id?: string;
  user_id: string;
  date: string;
  current_time: number;
  total_time: number;
}

export interface Quote {
  id?: string;
  user_id: string;
  text: string;
  updated_at?: string;
}

export interface StatsData {
  date: string;
  hours: number;
}
