export interface Task {
  id: string;
  title: string;
  date: string;
  startTime: string;
  duration: number; // in minutes, 0 for no duration
  notes: string;
  reminders: ('same-day' | 'day-before')[];
  status: 'pending' | 'done' | 'cancelled';
  createdAt: string;
  noDuration: boolean;
}

export interface TimeSlot {
  hour: number;
  minute: number;
  tasks: Task[];
}

export interface DayStats {
  totalTasks: number;
  completedTasks: number;
  totalHours: number;
  completedHours: number;
}

export interface Birthday {
  id: string;
  name: string;
  date: string; // MM-DD format
  createdAt: string;
}

export interface WeatherData {
  location: string;
  temperature: number;
  feelsLike: number;
  condition: string;
  rainChance: number;
  windSpeed: number;
  windDirection: string;
  icon: string;
  suggestion: string;
  comfort: string;
  comfortIcon: string;
}

export interface Challenge {
  id: string;
  name: string;
  currentDay: number;
  completedDays: number[];
  startDate: string;
  lastCompletedDate: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Goal {
  id: string;
  name: string;
  targetDate: string;
  createdAt: string;
}

export interface LocationKeyword {
  id: string;
  keyword: string;
  latitude: number;
  longitude: number;
  displayName: string;
  createdAt: string;
}