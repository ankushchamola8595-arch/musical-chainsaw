import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Bot, User } from 'lucide-react';
import { Task } from '../types';
import { Birthday } from '../types';
import { WeatherData } from '../types';
import { getCurrentDateTime, parseTime, formatTime } from '../utils/dateTime';
import { parseTaskInput } from '../utils/taskParser';

// Real AI API integration
const OPENAI_API_KEY = 'your-openai-api-key-here'; // Replace with actual API key
const GEMINI_API_KEY = 'your-gemini-api-key-here'; // Replace with actual API key

const callRealAI = async (message: string, context: string): Promise<string> => {
  try {
    // Try OpenAI GPT first
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `You are a helpful task management assistant. You can help users manage their tasks, schedules, and birthdays. Current context: ${context}`
          },
          {
            role: 'user',
            content: message
          }
        ],
        max_tokens: 500,
        temperature: 0.7
      })
    });

    if (openaiResponse.ok) {
      const data = await openaiResponse.json();
      return data.choices[0].message.content;
    }
  } catch (error) {
    console.log('OpenAI failed, trying Gemini...');
  }

  try {
    // Fallback to Google Gemini
    const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `You are a helpful task management assistant. Context: ${context}\n\nUser: ${message}`
          }]
        }]
      })
    });

    if (geminiResponse.ok) {
      const data = await geminiResponse.json();
      return data.candidates[0].content.parts[0].text;
    }
  } catch (error) {
    console.log('Gemini also failed, using local processing...');
  }

  return null; // Will fallback to local processing
};

interface Message {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

interface AIChatBoxProps {
  tasks: Task[];
  birthdays: Birthday[];
  onFetchWeather: (location: string) => Promise<WeatherData | null>;
  onSaveLocationKeyword: (keyword: string, lat: number, lon: number, displayName: string) => void;
  onAddBirthday: (birthday: Omit<Birthday, 'id' | 'createdAt'>) => void;
  onDeleteBirthday: (id: string) => void;
  onAddTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onAdjustDurations: (minutes: number) => void;
}

export const AIChatBox: React.FC<AIChatBoxProps> = ({
  tasks,
  birthdays,
  onFetchWeather,
  onSaveLocationKeyword,
  onAddBirthday,
  onDeleteBirthday,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onAdjustDurations
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [waitingForLocation, setWaitingForLocation] = useState(false);
  const [waitingForKeyword, setWaitingForKeyword] = useState(false);
  const [pendingLocationData, setPendingLocationData] = useState<{lat: number, lon: number, displayName: string} | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'ai',
      content: 'Hi! I can help you manage your tasks. You can ask me to schedule, reschedule, cancel tasks, or adjust durations. Just tell me what you need in plain English!',
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const addMessage = (type: 'user' | 'ai', content: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      type,
      content,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const convertTimeFormat = (timeStr: string): string => {
    // Handle AM/PM format
    const ampmMatch = timeStr.match(/(\d{1,2}):?(\d{0,2})\s*(am|pm)/i);
    if (ampmMatch) {
      let hour = parseInt(ampmMatch[1]);
      const minute = parseInt(ampmMatch[2] || '0');
      const period = ampmMatch[3].toLowerCase();
      
      if (period === 'pm' && hour !== 12) hour += 12;
      if (period === 'am' && hour === 12) hour = 0;
      
      return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    }
    
    // Handle 24-hour format
    const timeMatch = timeStr.match(/(\d{1,2}):?(\d{0,2})/);
    if (timeMatch) {
      const hour = parseInt(timeMatch[1]);
      const minute = parseInt(timeMatch[2] || '0');
      return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    }
    
    return timeStr;
  };

  const parseBirthdayDate = (dateStr: string): string => {
    // Handle formats like "12/25", "12-25", "December 25", "Dec 25"
    const monthNames = ['january', 'february', 'march', 'april', 'may', 'june',
                       'july', 'august', 'september', 'october', 'november', 'december'];
    const monthAbbr = ['jan', 'feb', 'mar', 'apr', 'may', 'jun',
                      'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    
    // Handle MM/DD or MM-DD format
    const numericMatch = dateStr.match(/(\d{1,2})[-\/](\d{1,2})/);
    if (numericMatch) {
      const month = numericMatch[1].padStart(2, '0');
      const day = numericMatch[2].padStart(2, '0');
      return `${month}-${day}`;
    }
    
    // Handle "Month Day" format
    const monthMatch = dateStr.toLowerCase().match(/(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2})/);
    if (monthMatch) {
      const monthName = monthMatch[1];
      const day = parseInt(monthMatch[2]).toString().padStart(2, '0');
      
      let monthNum = monthNames.indexOf(monthName) + 1;
      if (monthNum === 0) {
        monthNum = monthAbbr.indexOf(monthName) + 1;
      }
      
      return `${monthNum.toString().padStart(2, '0')}-${day}`;
    }
    
    return '';
  };

  const convertDuration = (durationStr: string): number => {
    // Handle hours to minutes conversion
    const hourMatch = durationStr.match(/(\d+(?:\.\d+)?)\s*h(?:our)?s?/i);
    if (hourMatch) {
      return Math.round(parseFloat(hourMatch[1]) * 60);
    }
    
    // Handle minute format
    const minuteMatch = durationStr.match(/(\d+)\s*m(?:in(?:ute)?s?)?/i);
    if (minuteMatch) {
      return parseInt(minuteMatch[1]);
    }
    
    // Handle plain numbers (assume minutes)
    const numberMatch = durationStr.match(/(\d+)/);
    if (numberMatch) {
      return parseInt(numberMatch[1]);
    }
    
    return 30; // default
  };

  const parseDate = (dateStr: string): string => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (dateStr.toLowerCase().includes('today')) {
      return today.toISOString().split('T')[0];
    }
    if (dateStr.toLowerCase().includes('tomorrow')) {
      return tomorrow.toISOString().split('T')[0];
    }
    
    // Handle specific dates
    const dateMatch = dateStr.match(/(\d{1,2})[-\/](\d{1,2})[-\/](\d{2,4})/);
    if (dateMatch) {
      const day = dateMatch[1].padStart(2, '0');
      const month = dateMatch[2].padStart(2, '0');
      let year = dateMatch[3];
      if (year.length === 2) year = '20' + year;
      return `${year}-${month}-${day}`;
    }
    
    return today.toISOString().split('T')[0];
  };

  const processAICommand = async (userInput: string) => {
    setIsProcessing(true);
    const input = userInput.toLowerCase();
    
    // Prepare context for AI
    const context = `
    Current tasks: ${tasks.length} total, ${tasks.filter(t => t.status === 'pending').length} pending
    Birthdays: ${birthdays.length} saved
    Current date: ${getCurrentDateTime().date}
    Current time: ${getCurrentDateTime().time}
    `;
    
    // Try real AI first for general conversation and complex queries
    if (!input.includes('schedule') && !input.includes('add') && !input.includes('delete') && 
        !input.includes('cancel') && !input.includes('complete') && !input.includes('reschedule') &&
        !input.includes('birthday') && input !== 'hi' && input !== 'hello' && 
        !input.includes('show') && !input.includes('list') && !input.includes('help')) {
      
      try {
        const aiResponse = await callRealAI(userInput, context);
        if (aiResponse) {
          addMessage('ai', aiResponse);
          setIsProcessing(false);
          return;
        }
      } catch (error) {
        console.log('AI API failed, using local processing...');
      }
    }
    
    try {
      // Handle keyword input when waiting
      if (waitingForKeyword && pendingLocationData) {
        setWaitingForKeyword(false);
        const keyword = userInput.trim().toLowerCase();

        if (keyword === 'no' || keyword === 'skip') {
          addMessage('ai', '✅ Weather loaded without saving a keyword.');
          setPendingLocationData(null);
        } else {
          // Check if this is a city name (lat:0, lon:0) or actual coordinates
          const isCityName = pendingLocationData.lat === 0 && pendingLocationData.lon === 0;

          onSaveLocationKeyword(keyword, pendingLocationData.lat, pendingLocationData.lon, pendingLocationData.displayName);

          if (isCityName) {
            addMessage('ai', `✅ Keyword "${keyword}" saved for ${pendingLocationData.displayName}! Next time just type "${keyword}" to see its weather.`);
          } else {
            addMessage('ai', `✅ Location saved with keyword "${keyword}"! Next time just type "${keyword}" to see weather for ${pendingLocationData.displayName}.`);
          }
          setPendingLocationData(null);
        }
        setIsProcessing(false);
        return;
      }

      // Handle weather location input when waiting
      if (waitingForLocation) {
        setWaitingForLocation(false);

        // Check for keyword format: "keyword:location" or "location as keyword"
        let locationInput = userInput.trim();
        let keywordToSave: string | null = null;

        // Format: "home:28.7041,77.1025" or "home:New Delhi"
        const keywordColonMatch = locationInput.match(/^(\w+):(.+)$/);
        if (keywordColonMatch) {
          keywordToSave = keywordColonMatch[1].toLowerCase();
          locationInput = keywordColonMatch[2].trim();
        }

        // Format: "28.7041,77.1025 as home" or "New Delhi as home"
        const keywordAsMatch = locationInput.match(/^(.+)\s+as\s+(\w+)$/i);
        if (keywordAsMatch) {
          locationInput = keywordAsMatch[1].trim();
          keywordToSave = keywordAsMatch[2].toLowerCase();
        }

        const weatherData = await onFetchWeather(locationInput);
        if (weatherData) {
          // Parse actual coordinates from the location input or extract from geocoding result
          const latLonMatch = locationInput.match(/(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)/);
          let lat: number, lon: number;

          if (latLonMatch) {
            // User provided lat/lon directly
            lat = parseFloat(latLonMatch[1]);
            lon = parseFloat(latLonMatch[2]);
          } else {
            // For city names, we need to geocode to get coordinates
            // The weather hook already did this, but we need to extract the coords
            // For now, we'll ask the weather hook to save these internally
            // Let's trigger a re-fetch to get coordinates
            const latLonFromInput = locationInput.match(/(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)/);
            if (!latLonFromInput) {
              // Store the location for keyword saving
              setPendingLocationData({ lat: 0, lon: 0, displayName: weatherData.location });

              if (keywordToSave) {
                // User wants to save keyword for a city name - we need coordinates
                // We'll save a reference to fetch this location again
                setWaitingForKeyword(true);
                setPendingLocationData({ lat: 0, lon: 0, displayName: locationInput }); // Store original input
                addMessage('ai', `🌦️ Weather loaded for ${weatherData.location}! Saving keyword "${keywordToSave}" for this location...`);

                // Save with a special marker that this is a city name reference
                onSaveLocationKeyword(keywordToSave, 0, 0, locationInput);
                setWaitingForKeyword(false);
                setPendingLocationData(null);
                addMessage('ai', `✅ Keyword "${keywordToSave}" saved! Next time just type "${keywordToSave}" to see weather for ${weatherData.location}.`);
              } else {
                setWaitingForKeyword(true);
                addMessage('ai', `🌦️ Weather loaded for ${weatherData.location}! Would you like to save a keyword for this location? Type a keyword (e.g., "home", "office") or "no" to skip.`);
              }
              setIsProcessing(false);
              return;
            }
          }

          if (latLonMatch) {
            lat = parseFloat(latLonMatch[1]);
            lon = parseFloat(latLonMatch[2]);

            if (keywordToSave) {
              // User provided keyword upfront
              onSaveLocationKeyword(keywordToSave, lat, lon, weatherData.location);
              addMessage('ai', `🌦️ Weather loaded for ${weatherData.location} and saved with keyword "${keywordToSave}"! Next time just type "${keywordToSave}".`);
            } else {
              // No keyword provided, ask for one
              setPendingLocationData({ lat, lon, displayName: weatherData.location });
              setWaitingForKeyword(true);
              addMessage('ai', `🌦️ Weather loaded for ${weatherData.location}! Would you like to save a keyword for this location? Type a keyword (e.g., "home", "office") or "no" to skip.`);
            }
          }
        } else {
          addMessage('ai', '❌ Sorry, I couldn\'t find that location. Please try:\n• A city name (e.g., "New Delhi, India")\n• Latitude,Longitude (e.g., "28.7041,77.1025")\n• Format with keyword: "home:New Delhi" or "New Delhi as home"\n• A saved keyword');
        }
        setIsProcessing(false);
        return;
      }

      // Weather request
      if (input === 'hi' || input === 'hello') {
        // Try real AI for greeting first
        try {
          const aiResponse = await callRealAI(userInput, context + '\nUser said hi/hello, ask for their location to show weather.');
          if (aiResponse) {
            addMessage('ai', aiResponse);
            setWaitingForLocation(true);
            setIsProcessing(false);
            return;
          }
        } catch (error) {
          console.log('AI greeting failed, using default...');
        }
        
        // Fallback to default greeting
        addMessage('ai', '👋 Hello! I can show you the weather for your area. Please tell me which city or area you\'d like to see weather for?');
        setWaitingForLocation(true);
        setIsProcessing(false);
        return;
      }

      // Try to parse as a task using the comprehensive parser
      const parsedTask = parseTaskInput(userInput);

      if (parsedTask) {
        const newTask = {
          title: parsedTask.title,
          date: parsedTask.date,
          startTime: parsedTask.time,
          duration: parsedTask.duration,
          notes: '',
          reminders: parsedTask.isReminder ? ['same-day'] as ('same-day' | 'day-before')[] : [] as ('same-day' | 'day-before')[],
          status: 'pending' as const,
          noDuration: parsedTask.noDuration
        };

        onAddTask(newTask);

        const dateDisplay = parsedTask.date === getCurrentDateTime().date ? 'today' : parsedTask.date;
        const timeDisplay = parsedTask.time;
        const durationDisplay = parsedTask.noDuration
          ? ' (reminder/no duration)'
          : ` for ${parsedTask.duration} minutes`;

        if (parsedTask.isReminder) {
          addMessage('ai', `⏰ Reminder set for "${parsedTask.title}" on ${dateDisplay} at ${timeDisplay}`);
        } else {
          addMessage('ai', `✅ Task "${parsedTask.title}" scheduled for ${dateDisplay} at ${timeDisplay}${durationDisplay}`);
        }
        setIsProcessing(false);
        return;
      }

      // Legacy: Schedule new task (for backward compatibility)
      if ((input.includes('schedule') || input.includes('add') || input.includes('create')) && !input.includes('birthday')) {
        const titleMatch = userInput.match(/(?:schedule|add|create)\s+(.+?)\s+(?:at|from|for)/i) ||
                          userInput.match(/(?:schedule|add|create)\s+(.+)/i);

        if (titleMatch) {
          const title = titleMatch[1].trim();

          // Extract time
          const timeMatch = userInput.match(/(?:at|from)\s+(\d{1,2}:?\d{0,2}\s*(?:am|pm)?)/i);
          const startTime = timeMatch ? convertTimeFormat(timeMatch[1]) : getCurrentDateTime().time;

          // Extract duration
          const durationMatch = userInput.match(/(?:for|duration)\s+(\d+(?:\.\d+)?\s*(?:hours?|h|minutes?|min|m)?)/i);
          const hasDuration = !!durationMatch;
          const duration = durationMatch ? convertDuration(durationMatch[1]) : 0;

          // Extract date
          const dateMatch = userInput.match(/(?:on|today|tomorrow|\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/i);
          const date = dateMatch ? parseDate(dateMatch[0]) : getCurrentDateTime().date;

          // Check for no duration
          const noDuration = input.includes('no duration') || input.includes('planning') || !hasDuration;

          const newTask = {
            title,
            date,
            startTime,
            duration: noDuration ? 0 : duration,
            notes: '',
            reminders: [] as ('same-day' | 'day-before')[],
            status: 'pending' as const,
            noDuration
          };

          onAddTask(newTask);
          addMessage('ai', `✅ Scheduled "${title}" for ${date} at ${startTime}${noDuration ? ' (planning task - no duration)' : ` for ${duration} minutes`}`);
          setIsProcessing(false);
          return;
        } else {
          addMessage('ai', '❌ I couldn\'t understand the task details. Please specify what you want to schedule.');
          setIsProcessing(false);
          return;
        }
      }
      
      // Add birthday
      else if (input.includes('birthday') && (input.includes('add') || input.includes('save') || input.includes('remember'))) {
        const nameMatch = userInput.match(/(?:add|save|remember).*?birthday.*?(?:of|for)\s+([^,\s]+(?:\s+[^,\s]+)*)/i) ||
                         userInput.match(/([^,\s]+(?:\s+[^,\s]+)*)'?s?\s+birthday/i);
        const dateMatch = userInput.match(/(?:on|is)\s+([^,]+)/i) ||
                         userInput.match(/(\d{1,2}[-\/]\d{1,2})/i) ||
                         userInput.match(/(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{1,2}/i);
        
        if (nameMatch && dateMatch) {
          const name = nameMatch[1].trim();
          const birthdayDate = parseBirthdayDate(dateMatch[1]);
          
          if (birthdayDate) {
            onAddBirthday({ name, date: birthdayDate });
            addMessage('ai', `🎂 Added ${name}'s birthday on ${birthdayDate.replace('-', '/')}! I'll remind you with celebrations when the day comes.`);
          } else {
            addMessage('ai', '❌ I couldn\'t understand the date format. Please use formats like "12/25", "December 25", or "Dec 25".');
          }
        } else {
          addMessage('ai', '❌ Please specify both the name and date. Example: "Add John\'s birthday on December 25" or "Save birthday for Sarah on 12/25"');
        }
      }
      
      // Show birthdays
      else if (input.includes('birthday') && (input.includes('show') || input.includes('list'))) {
        if (birthdays.length === 0) {
          addMessage('ai', '🎂 No birthdays saved yet. Add one by saying "Add John\'s birthday on December 25"');
        } else {
          const birthdayList = birthdays.map(birthday => 
            `🎂 ${birthday.name} - ${birthday.date.replace('-', '/')}`
          ).join('\n');
          addMessage('ai', `🎉 Saved Birthdays:\n${birthdayList}`);
        }
      }
      
      // Delete birthday
      else if (input.includes('birthday') && (input.includes('delete') || input.includes('remove'))) {
        const nameMatch = userInput.match(/(?:delete|remove).*?birthday.*?(?:of|for)\s+([^,\s]+(?:\s+[^,\s]+)*)/i) ||
                         userInput.match(/(?:delete|remove)\s+([^,\s]+(?:\s+[^,\s]+)*)'?s?\s+birthday/i);
        
        if (nameMatch) {
          const name = nameMatch[1].trim().toLowerCase();
          const birthday = birthdays.find(b => b.name.toLowerCase().includes(name));
          
          if (birthday) {
            onDeleteBirthday(birthday.id);
            addMessage('ai', `🗑️ Removed ${birthday.name}'s birthday from the list.`);
          } else {
            addMessage('ai', `❌ Couldn't find a birthday for "${name}"`);
          }
        } else {
          addMessage('ai', '❌ Please specify whose birthday to remove. Example: "Delete John\'s birthday"');
        }
      }
      
      // Reschedule task
      else if (input.includes('reschedule') || input.includes('move')) {
        const taskMatch = userInput.match(/(?:reschedule|move)\s+(.+?)\s+(?:to|at)/i);
        const timeMatch = userInput.match(/(?:to|at)\s+(\d{1,2}:?\d{0,2}\s*(?:am|pm)?)/i);
        
        if (taskMatch && timeMatch) {
          const taskTitle = taskMatch[1].trim().toLowerCase();
          const newTime = convertTimeFormat(timeMatch[1]);
          
          const task = tasks.find(t => t.title.toLowerCase().includes(taskTitle) && t.status === 'pending');
          if (task) {
            onUpdateTask(task.id, { startTime: newTime });
            addMessage('ai', `✅ Rescheduled "${task.title}" to ${newTime}`);
          } else {
            addMessage('ai', `❌ Couldn't find a pending task matching "${taskTitle}"`);
          }
        } else {
          addMessage('ai', '❌ Please specify which task to reschedule and the new time.');
        }
      }
      
      // Cancel task
      else if (input.includes('cancel') || input.includes('delete')) {
        const taskMatch = userInput.match(/(?:cancel|delete)\s+(.+)/i);
        
        if (taskMatch) {
          const taskTitle = taskMatch[1].trim().toLowerCase();
          const task = tasks.find(t => t.title.toLowerCase().includes(taskTitle) && t.status === 'pending');
          
          if (task) {
            onUpdateTask(task.id, { status: 'cancelled' });
            addMessage('ai', `✅ Cancelled "${task.title}"`);
          } else {
            addMessage('ai', `❌ Couldn't find a pending task matching "${taskTitle}"`);
          }
        } else {
          addMessage('ai', '❌ Please specify which task to cancel.');
        }
      }
      
      // Mark task as done
      else if (input.includes('complete') || input.includes('done') || input.includes('finish')) {
        const taskMatch = userInput.match(/(?:complete|done|finish)\s+(.+)/i);
        
        if (taskMatch) {
          const taskTitle = taskMatch[1].trim().toLowerCase();
          const task = tasks.find(t => t.title.toLowerCase().includes(taskTitle) && t.status === 'pending');
          
          if (task) {
            onUpdateTask(task.id, { status: 'done' });
            addMessage('ai', `✅ Marked "${task.title}" as completed`);
          } else {
            addMessage('ai', `❌ Couldn't find a pending task matching "${taskTitle}"`);
          }
        } else {
          addMessage('ai', '❌ Please specify which task to mark as done.');
        }
      }
      
      // Adjust all task durations
      else if (input.includes('increase') || input.includes('decrease') || input.includes('adjust')) {
        const durationMatch = userInput.match(/(?:increase|decrease|adjust).*?(?:by\s+)?(\d+(?:\.\d+)?\s*(?:hours?|h|minutes?|min|m)?)/i);
        const isIncrease = input.includes('increase');
        const isDecrease = input.includes('decrease');
        
        if (durationMatch) {
          const adjustMinutes = convertDuration(durationMatch[1]);
          const finalAdjust = isDecrease ? -adjustMinutes : adjustMinutes;
          
          onAdjustDurations(finalAdjust);
          addMessage('ai', `✅ ${isIncrease ? 'Increased' : isDecrease ? 'Decreased' : 'Adjusted'} all task durations by ${adjustMinutes} minutes`);
        } else {
          addMessage('ai', '❌ Please specify how many minutes to adjust (e.g., "increase all tasks by 15 minutes")');
        }
      }
      
      // Show today's tasks
      else if (input.includes('show') || input.includes('list') || input.includes('today')) {
        const today = getCurrentDateTime().date;
        const todayTasks = tasks.filter(task => task.date === today);
        
        if (todayTasks.length === 0) {
          addMessage('ai', '📅 No tasks scheduled for today.');
        } else {
          const taskList = todayTasks.map(task => 
            `• ${task.title} at ${task.startTime}${task.noDuration ? ' (no duration)' : ` (${task.duration}min)`} - ${task.status}`
          ).join('\n');
          addMessage('ai', `📅 Today's tasks:\n${taskList}`);
        }
      }
      
      // Show pending tasks
      else if (input.includes('pending') || input.includes('upcoming')) {
        const pendingTasks = tasks.filter(task => task.status === 'pending');
        
        if (pendingTasks.length === 0) {
          addMessage('ai', '✅ No pending tasks found.');
        } else {
          const taskList = pendingTasks.map(task => 
            `• ${task.title} on ${task.date} at ${task.startTime}${task.noDuration ? ' (no duration)' : ` (${task.duration}min)`}`
          ).join('\n');
          addMessage('ai', `⏳ Pending tasks:\n${taskList}`);
        }
      }
      
      // Show completed tasks
      else if (input.includes('completed') || input.includes('done tasks') || input.includes('finished')) {
        const completedTasks = tasks.filter(task => task.status === 'done');
        
        if (completedTasks.length === 0) {
          addMessage('ai', '📝 No completed tasks found.');
        } else {
          const taskList = completedTasks.map(task => 
            `• ${task.title} on ${task.date} at ${task.startTime}${task.noDuration ? ' (no duration)' : ` (${task.duration}min)`}`
          ).join('\n');
          addMessage('ai', `✅ Completed tasks:\n${taskList}`);
        }
      }
      
      // Show cancelled tasks
      else if (input.includes('cancelled') || input.includes('canceled')) {
        const cancelledTasks = tasks.filter(task => task.status === 'cancelled');
        
        if (cancelledTasks.length === 0) {
          addMessage('ai', '🚫 No cancelled tasks found.');
        } else {
          const taskList = cancelledTasks.map(task => 
            `• ${task.title} on ${task.date} at ${task.startTime}${task.noDuration ? ' (no duration)' : ` (${task.duration}min)`}`
          ).join('\n');
          addMessage('ai', `❌ Cancelled tasks:\n${taskList}`);
        }
      }
      
      // Show tomorrow's tasks
      else if (input.includes('tomorrow')) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowDate = tomorrow.toISOString().split('T')[0];
        const tomorrowTasks = tasks.filter(task => task.date === tomorrowDate);
        
        if (tomorrowTasks.length === 0) {
          addMessage('ai', '📅 No tasks scheduled for tomorrow.');
        } else {
          const taskList = tomorrowTasks.map(task => 
            `• ${task.title} at ${task.startTime}${task.noDuration ? ' (no duration)' : ` (${task.duration}min)`} - ${task.status}`
          ).join('\n');
          addMessage('ai', `📅 Tomorrow's tasks:\n${taskList}`);
        }
      }
      
      // Show task statistics
      else if (input.includes('stats') || input.includes('statistics') || input.includes('summary')) {
        const today = getCurrentDateTime().date;
        const todayTasks = tasks.filter(task => task.date === today);
        const totalTasks = tasks.length;
        const pendingTasks = tasks.filter(task => task.status === 'pending').length;
        const completedTasks = tasks.filter(task => task.status === 'done').length;
        const cancelledTasks = tasks.filter(task => task.status === 'cancelled').length;
        const todayPending = todayTasks.filter(task => task.status === 'pending').length;
        const todayCompleted = todayTasks.filter(task => task.status === 'done').length;
        
        addMessage('ai', `📊 Task Statistics:

**Overall:**
• Total tasks: ${totalTasks}
• Pending: ${pendingTasks}
• Completed: ${completedTasks}
• Cancelled: ${cancelledTasks}

**Today:**
• Total today: ${todayTasks.length}
• Pending today: ${todayPending}
• Completed today: ${todayCompleted}`);
      }
      
      // Search for specific task
      else if (input.includes('find') || input.includes('search')) {
        const searchMatch = userInput.match(/(?:find|search)\s+(.+)/i);
        
        if (searchMatch) {
          const searchTerm = searchMatch[1].trim().toLowerCase();
          const matchingTasks = tasks.filter(task => 
            task.title.toLowerCase().includes(searchTerm) ||
            task.notes.toLowerCase().includes(searchTerm)
          );
          
          if (matchingTasks.length === 0) {
            addMessage('ai', `🔍 No tasks found matching "${searchTerm}"`);
          } else {
            const taskList = matchingTasks.map(task => 
              `• ${task.title} on ${task.date} at ${task.startTime} - ${task.status}${task.noDuration ? ' (no duration)' : ` (${task.duration}min)`}`
            ).join('\n');
            addMessage('ai', `🔍 Found ${matchingTasks.length} task(s) matching "${searchTerm}":\n${taskList}`);
          }
        } else {
          addMessage('ai', '❌ Please specify what to search for (e.g., "find meeting")');
        }
      }
      
      // Revive cancelled task
      else if (input.includes('revive') || input.includes('restore') || input.includes('uncancel')) {
        const taskMatch = userInput.match(/(?:revive|restore|uncancel)\s+(.+)/i);
        
        if (taskMatch) {
          const taskTitle = taskMatch[1].trim().toLowerCase();
          const task = tasks.find(t => t.title.toLowerCase().includes(taskTitle) && t.status === 'cancelled');
          
          if (task) {
            onUpdateTask(task.id, { status: 'pending' });
            addMessage('ai', `🔄 Revived "${task.title}" - it's now pending again`);
          } else {
            addMessage('ai', `❌ Couldn't find a cancelled task matching "${taskTitle}"`);
          }
        } else {
          addMessage('ai', '❌ Please specify which cancelled task to revive.');
        }
      }
      
      // Show task details
      else if (input.includes('details') || input.includes('info about')) {
        const taskMatch = userInput.match(/(?:details|info about)\s+(.+)/i);
        
        if (taskMatch) {
          const taskTitle = taskMatch[1].trim().toLowerCase();
          const task = tasks.find(t => t.title.toLowerCase().includes(taskTitle));
          
          if (task) {
            const reminderText = task.reminders.length > 0 
              ? `\n• Reminders: ${task.reminders.join(', ')}` 
              : '';
            const notesText = task.notes 
              ? `\n• Notes: ${task.notes}` 
              : '';
              
            addMessage('ai', `📋 Task Details for "${task.title}":
• Date: ${task.date}
• Time: ${task.startTime}
• Duration: ${task.noDuration ? 'No duration' : `${task.duration} minutes`}
• Status: ${task.status}${reminderText}${notesText}`);
          } else {
            addMessage('ai', `❌ Couldn't find a task matching "${taskTitle}"`);
          }
        } else {
          addMessage('ai', '❌ Please specify which task you want details about.');
        }
      }
      
      // Help command
      else if (input.includes('help')) {
        // Try real AI for help first
        try {
          const aiResponse = await callRealAI('The user asked for help. Explain what you can do as a task management assistant.', context);
          if (aiResponse) {
            addMessage('ai', aiResponse);
            setIsProcessing(false);
            return;
          }
        } catch (error) {
          console.log('AI help failed, using default...');
        }
        
        // Fallback to default help
        addMessage('ai', `🤖 Here's what I can help you with:

📝 **Schedule tasks:**
"Schedule meeting at 2pm for 1 hour"
"Add study session tomorrow at 9am for 30 minutes"

⏰ **Reschedule:**
"Reschedule meeting to 3pm"
"Move study session to 10am"

❌ **Cancel tasks:**
"Cancel meeting"
"Delete study session"

✅ **Mark complete:**
"Complete meeting"
"Finish study session"

🔄 **Revive cancelled tasks:**
"Revive meeting"
"Restore study session"

⏱️ **Adjust durations:**
"Increase all tasks by 15 minutes"
"Decrease all tasks by 30 minutes"

📋 **View tasks:**
"Show today's tasks"
"Show pending tasks"
"Show completed tasks"
"Show cancelled tasks"
"Show tomorrow's tasks"
"Show stats"

🎂 **Birthday Management:**
"Add John's birthday on December 25"
"Save birthday for Sarah on 12/25"
"Show birthdays"
"Delete John's birthday"

🌦️ **Weather:**
"Hi" or "Hello" → I'll ask for your location
Then provide:
  • City name: "New Delhi, India"
  • Lat/Lon: "28.7041,77.1025"
  • With keyword: "home:28.7041,77.1025" or "28.7041,77.1025 as home"
  • Saved keyword: "home"
Shows weather banner and saves keywords for quick access

🔍 **Search & Details:**
"Find meeting"
"Details about study session"
"Search workout"

I understand AM/PM format and can convert hours to minutes automatically!`);
      }
      
      else {
        // Try real AI for unknown commands
        try {
          const aiResponse = await callRealAI(userInput, context + '\nUser said something you might not understand. Try to help them or ask for clarification.');
          if (aiResponse) {
            addMessage('ai', aiResponse);
            setIsProcessing(false);
            return;
          }
        } catch (error) {
          console.log('AI fallback failed, using default...');
        }
        
        // Final fallback
        addMessage('ai', '🤔 I didn\'t understand that command. Type "help" to see what I can do, or try commands like:\n• "Schedule meeting at 2pm for 1 hour"\n• "Show today\'s tasks"\n• "Add John\'s birthday on December 25"\n• "Hi" for weather');
      }
      
    } catch (error) {
      addMessage('ai', '❌ Sorry, I encountered an error processing your request. Please try again.');
    }
    
    setIsProcessing(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isProcessing) return;
    
    const userMessage = inputValue.trim();
    addMessage('user', userMessage);
    setInputValue('');
    
    await processAICommand(userMessage);
  };

  return (
    <>
      {/* Chat Toggle Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition-all duration-300 z-40 ${isOpen ? 'hidden' : 'block'}`}
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      {/* Chat Box */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 h-96 bg-white rounded-lg shadow-2xl border border-gray-200 flex flex-col z-50">
          {/* Header */}
          <div className="bg-blue-600 text-white p-4 rounded-t-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <span className="font-semibold">AI Task Assistant</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white hover:bg-blue-700 p-1 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-lg ${
                    message.type === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {message.type === 'ai' && <Bot className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                    {message.type === 'user' && <User className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                    <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                  </div>
                </div>
              </div>
            ))}
            {isProcessing && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-800 p-3 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4" />
                    <div className="text-sm">Thinking...</div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type your command in plain English..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                disabled={isProcessing}
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isProcessing}
                className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};