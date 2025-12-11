interface ParsedTask {
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  endTime?: string; // HH:MM (optional, for range)
  duration: number; // in minutes
  noDuration: boolean;
  isReminder: boolean;
  hasReminder?: boolean;
  recurrence?: 'daily' | 'weekly' | 'monthly';
}

export const parseTaskInput = (input: string): ParsedTask | null => {
  const normalizedInput = input.toLowerCase().trim();

  // Check if it's a reminder
  const isReminder = normalizedInput.startsWith('remind me') || normalizedInput.includes('remind me');

  // Check for reminder flag
  const hasReminder = normalizedInput.includes('with reminder');

  // Check for recurrence
  let recurrence: 'daily' | 'weekly' | 'monthly' | undefined;
  if (normalizedInput.includes('daily')) recurrence = 'daily';
  else if (normalizedInput.includes('weekly')) recurrence = 'weekly';
  else if (normalizedInput.includes('monthly')) recurrence = 'monthly';

  let title = '';
  let parsedTime = '';
  let parsedEndTime: string | undefined;
  let parsedDate = '';
  let duration = 0;
  let noDuration = false;

  // Pattern 1: "remind me [task] at [time]"
  if (isReminder) {
    const remindPattern = /remind\s+me\s+(?:to\s+)?(.+?)\s+(?:at|on)\s+(.+)/i;
    const match = input.match(remindPattern);
    if (match) {
      title = match[1].trim();
      const timeOrDate = match[2].trim();

      // Try to parse time
      const timeResult = parseTime(timeOrDate);
      if (timeResult) {
        parsedTime = timeResult;
        parsedDate = getTodayDate();
      } else {
        // Maybe it's a date
        const dateResult = parseDate(timeOrDate);
        if (dateResult) {
          parsedDate = dateResult;
          parsedTime = '09:00'; // Default time for reminders
        }
      }

      noDuration = true;
      return {
        title,
        date: parsedDate || getTodayDate(),
        time: parsedTime || '09:00',
        duration: 0,
        noDuration: true,
        isReminder: true,
        hasReminder: true
      };
    }
  }

  let workingInput = input.trim();

  // Remove common prefixes
  workingInput = workingInput.replace(/^add\s+(?:task\s+)?/i, '');
  workingInput = workingInput.replace(/^create\s+/i, '');
  workingInput = workingInput.replace(/^schedule\s+/i, '');

  // Remove reminder/recurrence flags from working input
  const cleanInput = workingInput
    .replace(/\s+with\s+reminder/i, '')
    .replace(/\s+daily\b/i, '')
    .replace(/\s+weekly\b/i, '')
    .replace(/\s+monthly\b/i, '');

  // Check for "from...to..." pattern FIRST
  const fromToPattern = /(.+?)\s+from\s+(\d{1,2}(?::?\d{2})?\s*(?:am|pm)?)\s+to\s+(\d{1,2}(?::?\d{2})?\s*(?:am|pm)?)/i;
  const fromToMatch = cleanInput.match(fromToPattern);

  if (fromToMatch) {
    title = fromToMatch[1].trim();
    const startTimeStr = fromToMatch[2].trim();
    const endTimeStr = fromToMatch[3].trim();

    parsedTime = parseTime(startTimeStr) || '09:00';
    parsedEndTime = parseTime(endTimeStr);

    // Calculate duration from time range
    if (parsedEndTime) {
      duration = calculateDurationBetweenTimes(parsedTime, parsedEndTime);
    }

    // Check for date in title
    const dateResult = extractDate(title);
    if (dateResult.date) {
      parsedDate = dateResult.date;
      title = dateResult.remaining.trim();
    } else {
      parsedDate = getTodayDate();
    }

    return {
      title,
      date: parsedDate,
      time: parsedTime,
      endTime: parsedEndTime,
      duration: duration || 0,
      noDuration: duration === 0,
      isReminder: false,
      hasReminder,
      recurrence
    };
  }

  // Extract duration (for X hour/hours or X minute/minutes)
  const durationPattern = /for\s+(\d+)\s*(hour|hours|hr|hrs|h|minute|minutes|min|mins|m)(?:\s|$)/i;
  const durationMatch = cleanInput.match(durationPattern);
  if (durationMatch) {
    const value = parseInt(durationMatch[1]);
    const unit = durationMatch[2].toLowerCase();

    if (unit.startsWith('h')) {
      duration = value * 60; // Convert hours to minutes
    } else {
      duration = value;
    }

    // Remove duration from input
    workingInput = cleanInput.replace(durationPattern, '').trim();
  } else {
    workingInput = cleanInput;
  }

  // Check for "due" pattern
  const duePattern = /(.+?)\s+due\s+(?:on\s+)?(.+)/i;
  const dueMatch = workingInput.match(duePattern);
  if (dueMatch) {
    title = dueMatch[1].trim();
    const duePart = dueMatch[2].trim();

    // Try to extract time and date from due part
    const timeResult = extractTime(duePart);
    if (timeResult.time) {
      parsedTime = timeResult.time;
      const remaining = timeResult.remaining.trim();
      if (remaining) {
        parsedDate = parseDate(remaining) || parseDateSpecific(remaining) || getTodayDate();
      } else {
        parsedDate = getTodayDate();
      }
    } else {
      // No time, try to parse as date
      parsedDate = parseDate(duePart) || parseDateSpecific(duePart) || getTodayDate();
      parsedTime = '09:00'; // Default time
    }

    return {
      title,
      date: parsedDate,
      time: parsedTime,
      duration: duration || 0,
      noDuration: duration === 0,
      isReminder: false,
      hasReminder,
      recurrence
    };
  }

  // Extract time (at/on X or just X)
  const timeResult = extractTime(workingInput);
  if (timeResult.time) {
    parsedTime = timeResult.time;
    workingInput = timeResult.remaining.trim();
  }

  // Handle "starting now"
  if (workingInput.includes('starting now') || workingInput.includes('start now') || workingInput.includes('now')) {
    const now = new Date();
    parsedTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    workingInput = workingInput.replace(/\s*(?:starting\s+)?now\s*/i, '').trim();
  }

  // Extract date/day references
  const dateResult = extractDate(workingInput);
  if (dateResult.date) {
    parsedDate = dateResult.date;
    workingInput = dateResult.remaining.trim();
  } else {
    // Try specific date formats (7 Oct, October 7, 10/7, etc.)
    const specificDateResult = extractSpecificDate(workingInput);
    if (specificDateResult.date) {
      parsedDate = specificDateResult.date;
      workingInput = specificDateResult.remaining.trim();
    }
  }

  // What's left is the title
  title = workingInput.trim();

  // Clean up title - remove common prepositions at the end
  title = title.replace(/\s+(at|on|for|from|to|with)$/i, '').trim();

  // If no title extracted, return null
  if (!title) {
    return null;
  }

  return {
    title,
    date: parsedDate || getTodayDate(),
    time: parsedTime || '09:00',
    endTime: parsedEndTime,
    duration: duration || 0,
    noDuration: duration === 0,
    isReminder: false,
    hasReminder,
    recurrence
  };
};

// Calculate duration between two times in HH:MM format
const calculateDurationBetweenTimes = (startTime: string, endTime: string): number => {
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);

  let startMinutes = startHour * 60 + startMin;
  let endMinutes = endHour * 60 + endMin;

  // Handle overnight times
  if (endMinutes < startMinutes) {
    endMinutes += 24 * 60;
  }

  return endMinutes - startMinutes;
};

// Extract time from string and return remaining text
const extractTime = (input: string): { time: string; remaining: string } => {
  // Pattern: at/on 3am, 3:00, 15:00, 3 am, 3pm, etc.
  const patterns = [
    /(?:at|on)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i,
    /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i,
    /\b(\d{1,2}):(\d{2})\b/,
  ];

  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) {
      const time = parseTime(match[0]);
      if (time) {
        const remaining = input.replace(match[0], '').trim();
        return { time, remaining };
      }
    }
  }

  return { time: '', remaining: input };
};

// Parse time string to HH:MM format
const parseTime = (timeStr: string): string | null => {
  const normalized = timeStr.toLowerCase().trim();

  // 24-hour format: 15:00, 03:00
  const time24Pattern = /(\d{1,2}):(\d{2})/;
  const time24Match = normalized.match(time24Pattern);
  if (time24Match) {
    const hours = parseInt(time24Match[1]);
    const minutes = parseInt(time24Match[2]);
    if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
  }

  // 12-hour format: 3am, 3pm, 3 am, 3 pm, 3:30am
  const time12Pattern = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i;
  const time12Match = normalized.match(time12Pattern);
  if (time12Match) {
    let hours = parseInt(time12Match[1]);
    const minutes = time12Match[2] ? parseInt(time12Match[2]) : 0;
    const meridiem = time12Match[3].toLowerCase();

    if (meridiem === 'pm' && hours !== 12) {
      hours += 12;
    } else if (meridiem === 'am' && hours === 12) {
      hours = 0;
    }

    if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
  }

  return null;
};

// Extract specific date formats like "7 Oct", "October 7", "10/7/2025"
const extractSpecificDate = (input: string): { date: string; remaining: string } => {
  const currentYear = new Date().getFullYear();

  // Pattern: "7 Oct", "Oct 7", "October 7"
  const monthDayPattern = /\b(\d{1,2})\s+(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|september|oct|october|nov|november|dec|december)\b/i;
  const dayMonthPattern = /\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|september|oct|october|nov|november|dec|december)\s+(\d{1,2})\b/i;

  let match = input.match(monthDayPattern);
  if (match) {
    const day = parseInt(match[1]);
    const month = parseMonth(match[2]);
    if (month !== null) {
      const date = formatDateFromParts(currentYear, month, day);
      const remaining = input.replace(match[0], '').trim();
      return { date, remaining };
    }
  }

  match = input.match(dayMonthPattern);
  if (match) {
    const month = parseMonth(match[1]);
    const day = parseInt(match[2]);
    if (month !== null) {
      const date = formatDateFromParts(currentYear, month, day);
      const remaining = input.replace(match[0], '').trim();
      return { date, remaining };
    }
  }

  // Pattern: "10/7/2025", "10/7", "10-7-2025"
  const slashDatePattern = /\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/;
  match = input.match(slashDatePattern);
  if (match) {
    const month = parseInt(match[1]);
    const day = parseInt(match[2]);
    const year = match[3] ? (match[3].length === 2 ? 2000 + parseInt(match[3]) : parseInt(match[3])) : currentYear;

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const date = formatDateFromParts(year, month, day);
      const remaining = input.replace(match[0], '').trim();
      return { date, remaining };
    }
  }

  return { date: '', remaining: input };
};

// Parse month name to number (1-12)
const parseMonth = (monthStr: string): number | null => {
  const normalized = monthStr.toLowerCase();
  const months: { [key: string]: number } = {
    'jan': 1, 'january': 1,
    'feb': 2, 'february': 2,
    'mar': 3, 'march': 3,
    'apr': 4, 'april': 4,
    'may': 5,
    'jun': 6, 'june': 6,
    'jul': 7, 'july': 7,
    'aug': 8, 'august': 8,
    'sep': 9, 'september': 9,
    'oct': 10, 'october': 10,
    'nov': 11, 'november': 11,
    'dec': 12, 'december': 12
  };

  return months[normalized] || null;
};

// Format date from year, month, day
const formatDateFromParts = (year: number, month: number, day: number): string => {
  return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
};

// Parse specific date (wrapper for extractSpecificDate)
const parseDateSpecific = (dateStr: string): string | null => {
  const result = extractSpecificDate(dateStr);
  return result.date || null;
};

// Extract date/day reference from string
const extractDate = (input: string): { date: string; remaining: string } => {
  const patterns = [
    { regex: /\b(?:for\s+)?(?:on\s+)?today\b/i, type: 'today' },
    { regex: /\b(?:for\s+)?(?:on\s+)?tomorrow\b/i, type: 'tomorrow' },
    { regex: /\b(?:for\s+)?yesterday\b/i, type: 'yesterday' },
    { regex: /\b(?:for\s+)?(?:next\s+day)\b/i, type: 'tomorrow' },
    { regex: /\b(?:for\s+)?(?:on\s+)?monday|mon\b/i, type: 'monday' },
    { regex: /\b(?:for\s+)?(?:on\s+)?tuesday|tue\b/i, type: 'tuesday' },
    { regex: /\b(?:for\s+)?(?:on\s+)?wednesday|wed\b/i, type: 'wednesday' },
    { regex: /\b(?:for\s+)?(?:on\s+)?thursday|thu\b/i, type: 'thursday' },
    { regex: /\b(?:for\s+)?(?:on\s+)?friday|fri\b/i, type: 'friday' },
    { regex: /\b(?:for\s+)?(?:on\s+)?saturday|sat\b/i, type: 'saturday' },
    { regex: /\b(?:for\s+)?(?:on\s+)?sunday|sun\b/i, type: 'sunday' },
    { regex: /\b(?:for\s+)?next\s+month\b/i, type: 'next_month' },
    { regex: /\b(?:for\s+)?next\s+year\b/i, type: 'next_year' },
    { regex: /\b(202[0-9]|203[0-9])\b/, type: 'year' },
  ];

  for (const { regex, type } of patterns) {
    const match = input.match(regex);
    if (match) {
      const date = parseDate(type === 'year' ? match[1] : type);
      if (date) {
        const remaining = input.replace(match[0], '').trim();
        return { date, remaining };
      }
    }
  }

  return { date: '', remaining: input };
};

// Parse date reference to YYYY-MM-DD format
const parseDate = (dateStr: string): string | null => {
  const normalized = dateStr.toLowerCase().trim();
  const today = new Date();

  switch (normalized) {
    case 'today':
      return formatDate(today);

    case 'tomorrow':
    case 'next day':
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      return formatDate(tomorrow);

    case 'yesterday':
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return formatDate(yesterday);

    case 'monday':
    case 'mon':
      return getNextWeekday(today, 1);

    case 'tuesday':
    case 'tue':
      return getNextWeekday(today, 2);

    case 'wednesday':
    case 'wed':
      return getNextWeekday(today, 3);

    case 'thursday':
    case 'thu':
      return getNextWeekday(today, 4);

    case 'friday':
    case 'fri':
      return getNextWeekday(today, 5);

    case 'saturday':
    case 'sat':
      return getNextWeekday(today, 6);

    case 'sunday':
    case 'sun':
      return getNextWeekday(today, 0);

    case 'next_month':
    case 'next month':
      const nextMonth = new Date(today);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      return formatDate(nextMonth);

    case 'next_year':
    case 'next year':
      const nextYear = new Date(today);
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      return formatDate(nextYear);

    default:
      // Check if it's a year (2026, 2027, etc.)
      const yearMatch = normalized.match(/^(202[0-9]|203[0-9])$/);
      if (yearMatch) {
        const targetYear = parseInt(yearMatch[1]);
        const yearDate = new Date(today);
        yearDate.setFullYear(targetYear);
        return formatDate(yearDate);
      }
      return null;
  }
};

// Get next occurrence of a specific weekday
const getNextWeekday = (fromDate: Date, targetDay: number): string => {
  const result = new Date(fromDate);
  const currentDay = result.getDay();

  let daysToAdd = targetDay - currentDay;
  if (daysToAdd <= 0) {
    daysToAdd += 7; // Next week
  }

  result.setDate(result.getDate() + daysToAdd);
  return formatDate(result);
};

// Format date to YYYY-MM-DD
const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Get today's date in YYYY-MM-DD format
const getTodayDate = (): string => {
  return formatDate(new Date());
};
