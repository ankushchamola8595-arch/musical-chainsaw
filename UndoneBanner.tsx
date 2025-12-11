import React from 'react';
import { Task } from '../types';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { getCurrentDateTime, formatDate } from '../utils/dateTime';

interface UndoneBannerProps {
  tasks: Task[];
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
}

export const UndoneBanner: React.FC<UndoneBannerProps> = ({ tasks, onUpdateTask }) => {
  const now = getCurrentDateTime();
  const currentTime = now.hour * 60 + now.minute;

  const undoneTasks = tasks.filter(task => {
    if (task.status !== 'pending') return false;
    
    const taskDate = new Date(task.date);
    const today = new Date(now.date);
    
    // Past due tasks (previous days or today but past time)
    if (taskDate < today) return true;
    if (task.date === now.date && !task.noDuration) {
      const taskTime = parseInt(task.startTime.split(':')[0]) * 60 + parseInt(task.startTime.split(':')[1]);
      return taskTime + task.duration <= currentTime;
    }
    
    return false;
  });

  if (undoneTasks.length === 0) {
    return null;
  }

  const handleReschedule = (taskId: string, newDate: string, newTime: string) => {
    onUpdateTask(taskId, { date: newDate, startTime: newTime });
  };

  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="w-5 h-5 text-red-600" />
        <h3 className="text-lg font-semibold text-red-800">Undone Tasks</h3>
        <span className="bg-red-100 text-red-800 text-sm px-2 py-1 rounded-full">
          {undoneTasks.length}
        </span>
      </div>

      <div className="space-y-3">
        {undoneTasks.map(task => (
          <div key={task.id} className="bg-white rounded-lg p-4 border border-red-100">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-medium text-gray-800">{task.title}</h4>
                <p className="text-sm text-gray-600">
                  {formatDate(task.date)} at {task.startTime}
                  {!task.noDuration && ` (${task.duration} min)`}
                </p>
                {task.notes && (
                  <p className="text-sm text-gray-500 mt-1">{task.notes}</p>
                )}
              </div>
              
              <div className="flex items-center gap-2 ml-4">
                <button
                  onClick={() => handleReschedule(task.id, now.date, now.time)}
                  className="flex items-center gap-1 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reschedule Now
                </button>
                <button
                  onClick={() => onUpdateTask(task.id, { status: 'done' })}
                  className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                >
                  Mark Done
                </button>
                <button
                  onClick={() => onUpdateTask(task.id, { status: 'cancelled' })}
                  className="px-3 py-1 bg-gray-400 text-white text-sm rounded hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};