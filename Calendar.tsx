import React, { useState } from 'react';
import { Task } from '../types';
import { formatTime, parseTime, getCurrentDateTime, formatDate } from '../utils/dateTime';
import { TaskCard } from './TaskCard';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarProps {
  tasks: Task[];
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
}

export const Calendar: React.FC<CalendarProps> = ({ tasks, onUpdateTask, onDeleteTask }) => {
  const [selectedDate, setSelectedDate] = useState(getCurrentDateTime().date);
  const [editingTask, setEditingTask] = useState<string | null>(null);

  const dayTasks = tasks.filter(task => task.date === selectedDate);
  
  const navigateDate = (direction: 'prev' | 'next') => {
    const currentDate = new Date(selectedDate);
    currentDate.setDate(currentDate.getDate() + (direction === 'next' ? 1 : -1));
    setSelectedDate(currentDate.toISOString().split('T')[0]);
  };

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 0; hour < 24; hour++) {
      slots.push({
        hour,
        tasks: dayTasks.filter(task => {
          const taskHour = parseTime(task.startTime).hour;
          return taskHour === hour;
        })
      });
    }
    return slots;
  };

  const handleTaskDoubleClick = (taskId: string) => {
    setEditingTask(taskId);
  };

  const handleTaskEdit = (taskId: string, field: string, value: any) => {
    onUpdateTask(taskId, { [field]: value });
    if (field !== 'notes') {
      setEditingTask(null);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigateDate('prev')}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-800">
            {formatDate(selectedDate)}
          </h2>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="mt-1 px-2 py-1 border border-gray-300 rounded text-sm"
          />
        </div>
        
        <button
          onClick={() => navigateDate('next')}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-1 max-h-96 overflow-y-auto">
        {generateTimeSlots().map(({ hour, tasks: hourTasks }) => (
          <div key={hour} className="flex border-b border-gray-100 min-h-[60px]">
            <div className="w-16 flex-shrink-0 text-sm text-gray-500 py-2 pr-4 text-right">
              {formatTime(hour, 0)}
            </div>
            <div className="flex-1 py-1">
              {hourTasks.length === 0 ? (
                <div className="h-full flex items-center text-gray-300 text-sm">
                  Available
                </div>
              ) : (
                <div className="space-y-1">
                  {hourTasks.map(task => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      isEditing={editingTask === task.id}
                      onDoubleClick={() => handleTaskDoubleClick(task.id)}
                      onEdit={(field, value) => handleTaskEdit(task.id, field, value)}
                      onUpdateTask={onUpdateTask}
                      onDeleteTask={onDeleteTask}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};