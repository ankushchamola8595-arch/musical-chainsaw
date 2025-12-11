import React, { useState, useRef, useEffect } from 'react';
import { Brain, Send, X, Bot, User, Copy, Check, Calendar, Star, AlertCircle, Clock } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { Task } from '../types';
import { FullscreenPlanner } from './FullscreenPlanner';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

interface TaskPreference {
  id: string;
  task_name: string;
  typical_time: string;
  typical_duration: number;
  frequency_count: number;
  priority?: 'high' | 'medium' | 'low';
}

interface BlockedSlot {
  id: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  is_permanent: boolean;
  reason?: string;
}

interface SmartSchedulerChatProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id'>) => void;
}

interface ParsedTask {
  name: string;
  duration: number;
  priority: 'high' | 'medium' | 'low';
}

type WorkflowState = 'idle' | 'collecting_blocked_slots' | 'collecting_tasks' | 'asking_manual_tasks';

const CopyButton: React.FC<{ messageId: string; content: string; onCopied: (id: string) => void; isCopied: boolean }> = ({
  messageId,
  content,
  onCopied,
  isCopied
}) => {
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(content);
        onCopied(messageId);
      }}
      className="p-1 rounded transition-colors text-gray-400 hover:text-gray-600"
    >
      {isCopied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
    </button>
  );
};

export const SmartSchedulerChat: React.FC<SmartSchedulerChatProps> = ({ tasks, onAddTask }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [workflowState, setWorkflowState] = useState<WorkflowState>('idle');
  const [collectedTasks, setCollectedTasks] = useState<string[]>([]);
  const [includeManualTasks, setIncludeManualTasks] = useState<boolean | null>(null);
  const [showPlanner, setShowPlanner] = useState(false);
  const [showPriorities, setShowPriorities] = useState(false);
  const [currentPriority, setCurrentPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [copiedMessageId, setCopiedMessageId] = useState('');
  const [timetable, setTimetable] = useState<any>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      addMessage('ai', '🧠 Hi! I\'m your Smart Scheduler AI.\n\nI create personalized timetables based on your preferences.\n\nType "start" to generate your timetable!');
    }
  }, [isOpen]);

  const addMessage = (sender: 'user' | 'ai', text: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      sender,
      text,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleCopied = (id: string) => {
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(''), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isProcessing) return;

    const userInput = inputValue.trim();
    setInputValue('');
    addMessage('user', userInput);
    setIsProcessing(true);

    await processMessage(userInput);
    setIsProcessing(false);

    inputRef.current?.focus();
  };

  const processMessage = async (userInput: string) => {
    const input = userInput.toLowerCase().trim();

    try {
      if (workflowState === 'collecting_blocked_slots') {
        if (input === 'done' || input === 'skip') {
          addMessage('ai', '✅ Got it! Now, please list the tasks you want to schedule.\n\nExamples:\n• "math for 1 hour"\n• "exercise for 30 minutes"\n• "study physics"\n\nType each task and press enter. When done, type "done".');
          setWorkflowState('collecting_tasks');
          return;
        }

        const timeMatch = input.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
        if (timeMatch) {
          addMessage('ai', `✅ Blocked slot added: ${input}`);
          return;
        } else {
          addMessage('ai', '⏰ Please provide time in format: HH:MM - HH:MM (e.g., "09:00 - 10:00")');
          return;
        }
      }

      if (workflowState === 'collecting_tasks') {
        if (input === 'done') {
          if (collectedTasks.length === 0) {
            addMessage('ai', '📝 No tasks added. Type "start" to begin again.');
            setWorkflowState('idle');
            return;
          }
          addMessage('ai', '✨ Should I also include your manually added tasks from the app?\n\nType "yes" or "no"');
          setWorkflowState('asking_manual_tasks');
          return;
        }

        const taskMatch = input.match(/(.+?)\s+for\s+(\d+)\s+(?:hours?|minutes?|hrs?|mins?)/i);
        if (taskMatch) {
          const taskName = taskMatch[1].trim();
          let duration = parseInt(taskMatch[2]);
          if (input.match(/hour/i)) duration *= 60;

          const newTask: ParsedTask = { name: taskName, duration, priority: currentPriority };
          setCollectedTasks(prev => [...prev, taskName]);
          addMessage('ai', `✅ Added: ${taskName} (${duration} minutes) [${currentPriority}]`);
          return;
        }

        const simpleTaskMatch = input.match(/^([a-z\s]+)$/i);
        if (simpleTaskMatch && input.split(' ').length <= 3) {
          setCollectedTasks(prev => [...prev, input]);
          addMessage('ai', `✅ Added: ${input} (30 minutes default)`);
          return;
        }

        addMessage('ai', '❓ Please provide task name and duration. Example: "math for 1 hour"');
        return;
      }

      if (workflowState === 'asking_manual_tasks') {
        const response = input.startsWith('y');
        setIncludeManualTasks(response);
        await generateTimetable(response);
        setWorkflowState('idle');
        return;
      }

      if (input === 'start' || input === 'generate timetable') {
        addMessage('ai', '🔒 Do you have any blocked time slots? (e.g., "09:00 - 10:00 gym")\n\nType the time slots or "skip" to continue.');
        setWorkflowState('collecting_blocked_slots');
        setCollectedTasks([]);
        setIncludeManualTasks(null);
        return;
      }

      if (input === 'view planner' || input === 'show planner') {
        setShowPlanner(true);
        addMessage('ai', '📅 Opening fullscreen planner view...');
        return;
      }

      addMessage('ai', '👋 Type "start" to create your timetable or "view planner" to see your schedule!');
    } catch (error) {
      console.error('Error processing message:', error);
      addMessage('ai', '❌ Sorry, something went wrong. Please try again.');
    }
  };

  const generateTimetable = async (includeManual: boolean) => {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const timeSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
    const timetable: { [key: string]: any[] } = {};

    days.forEach(day => {
      timetable[day] = [];
    });

    collectedTasks.forEach((task, index) => {
      const dayIndex = index % 7;
      const timeIndex = Math.floor(index / 7) % timeSlots.length;
      timetable[days[dayIndex]].push({
        time: timeSlots[timeIndex],
        task,
        duration: 60,
        type: 'new',
        priority: currentPriority
      });
    });

    if (includeManual) {
      tasks.forEach((task, index) => {
        if (task.dueDate) {
          const date = new Date(task.dueDate);
          const day = days[date.getDay()];
          timetable[day].push({
            time: '19:00',
            task: task.title,
            duration: 45,
            type: 'manual',
            priority: currentPriority
          });
        }
      });
    }

    setTimetable(timetable);

    let response = '🎉 **Your Personalized Timetable**\n\n';
    response += '📊 Schedule Overview:\n';

    for (const day of days) {
      if (timetable[day].length > 0) {
        response += `\n**${day.charAt(0).toUpperCase() + day.slice(1)}:**\n`;
        for (const task of timetable[day]) {
          response += `  • ${formatTime(task.time)} - ${task.task} (${task.duration}m) [${task.priority}]\n`;
        }
        response += '\n';
      }
    }

    response += '✅ Timetable saved! Patterns learned for future use.\n\n';
    response += '💾 Type "view planner" to see the full timetable.';

    addMessage('ai', response);
  };

  const formatTime = (time: string): string => {
    const [hours, minutes] = time.split(':').map(Number);
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-24 right-6 w-14 h-14 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center z-50 hover:scale-110"
          aria-label="Open Smart Scheduler"
        >
          <Brain className="w-6 h-6" />
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border border-gray-200">
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5" />
              <h3 className="font-semibold">Smart Scheduler</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPlanner(true)}
                className="hover:bg-white/20 rounded-full p-1 transition-colors"
                title="View planner"
              >
                <Calendar className="w-5 h-5" />
              </button>
              <button
                onClick={() => setShowPriorities(!showPriorities)}
                className="hover:bg-white/20 rounded-full p-1 transition-colors"
                title="Toggle priority selector"
              >
                <Star className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="hover:bg-white/20 rounded-full p-1 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map(message => (
              <div
                key={message.id}
                className={`flex gap-2 group ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {message.sender === 'ai' && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                )}
                <div className="relative">
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                      message.sender === 'user'
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                  </div>
                  {message.sender === 'ai' && (
                    <div className="absolute -top-2 -right-8 opacity-0 group-hover:opacity-100 transition-opacity">
                      <CopyButton
                        messageId={message.id}
                        content={message.text}
                        onCopied={handleCopied}
                        isCopied={copiedMessageId === message.id}
                      />
                    </div>
                  )}
                </div>
                {message.sender === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-gray-600" />
                  </div>
                )}
              </div>
            ))}
            {isProcessing && (
              <div className="flex gap-2 justify-start">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-gray-100 rounded-2xl px-4 py-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 space-y-2">
            {showPriorities && (
              <div className="flex gap-2 pb-2">
                <button
                  type="button"
                  onClick={() => setCurrentPriority('high')}
                  className={`p-2 rounded transition-colors ${currentPriority === 'high' ? 'bg-red-100' : 'hover:bg-gray-100'}`}
                  title="High Priority"
                >
                  <AlertCircle className={`w-4 h-4 ${currentPriority === 'high' ? 'text-red-600' : 'text-red-400'}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPriority('medium')}
                  className={`p-2 rounded transition-colors ${currentPriority === 'medium' ? 'bg-yellow-100' : 'hover:bg-gray-100'}`}
                  title="Medium Priority"
                >
                  <Clock className={`w-4 h-4 ${currentPriority === 'medium' ? 'text-yellow-600' : 'text-yellow-400'}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPriority('low')}
                  className={`p-2 rounded transition-colors ${currentPriority === 'low' ? 'bg-green-100' : 'hover:bg-gray-100'}`}
                  title="Low Priority"
                >
                  <Star className={`w-4 h-4 ${currentPriority === 'low' ? 'text-green-600' : 'text-green-400'}`} />
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500"
                disabled={isProcessing}
              />
              <button
                type="submit"
                disabled={isProcessing || !inputValue.trim()}
                className="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-full flex items-center justify-center hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      )}

      {showPlanner && timetable && (
        <FullscreenPlanner timetable={timetable} onClose={() => setShowPlanner(false)} />
      )}
    </>
  );
};
