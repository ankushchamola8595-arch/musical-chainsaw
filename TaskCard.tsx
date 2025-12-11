import React, { useState } from 'react';
import { Task } from '../types';
import { Check, X, RotateCcw, Edit2, Clock, FileText } from 'lucide-react';
import { formatTime, parseTime } from '../utils/dateTime';

interface TaskCardProps {
  task: Task;
  isEditing: boolean;
  onDoubleClick: () => void;
  onEdit: (field: string, value: any) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  isEditing,
  onDoubleClick,
  onEdit,
  onUpdateTask,
  onDeleteTask
}) => {
  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleTime, setRescheduleTime] = useState(task.startTime);

  const getStatusColor = () => {
    switch (task.status) {
      case 'done': return 'bg-green-100 border-green-300';
      case 'cancelled': return 'bg-red-100 border-red-300';
      default: return 'bg-blue-50 border-blue-200';
    }
  };

  const getEndTime = () => {
    if (task.noDuration) return null;
    const { hour, minute } = parseTime(task.startTime);
    const totalMinutes = hour * 60 + minute + task.duration;
    const endHour = Math.floor(totalMinutes / 60) % 24;
    const endMinute = totalMinutes % 60;
    return formatTime(endHour, endMinute);
  };

  const handleReschedule = () => {
    onUpdateTask(task.id, { startTime: rescheduleTime });
    setShowReschedule(false);
  };

  const generateTimeOptions = () => {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 5) {
        const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        options.push(timeStr);
      }
    }
    return options;
  };

  return (
    <div
      className={`p-3 rounded-lg border-l-4 ${getStatusColor()} cursor-pointer transition-all hover:shadow-md`}
      onDoubleClick={onDoubleClick}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          {isEditing ? (
            <input
              type="text"
              value={task.title}
              onChange={(e) => onEdit('title', e.target.value)}
              onBlur={() => onEdit('title', task.title)}
              className="w-full font-medium text-gray-800 bg-transparent border-b border-gray-300 focus:outline-none focus:border-blue-500"
              autoFocus
            />
          ) : (
            <h3 className="font-medium text-gray-800">{task.title}</h3>
          )}
          
          <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>
                {task.startTime}
                {!task.noDuration && getEndTime() && ` - ${getEndTime()}`}
                {task.noDuration && ' (No duration)'}
              </span>
            </div>
            {!task.noDuration && (
              <span className="text-xs bg-gray-200 px-2 py-1 rounded">
                {task.duration}min
              </span>
            )}
          </div>

          {task.notes && (
            <div className="mt-2">
              {isEditing ? (
                <div className="space-y-2">
                  <textarea
                    value={task.notes}
                    onChange={(e) => onEdit('notes', e.target.value)}
                    className="w-full text-sm text-gray-600 bg-transparent border border-gray-300 rounded p-2 focus:outline-none focus:border-blue-500"
                    rows={3}
                  />
                </div>
              ) : (
                <div className="flex items-start gap-1">
                  <FileText className="w-3 h-3 mt-0.5 text-gray-400" />
                  <div className="text-sm text-gray-600 whitespace-pre-wrap">
                    {task.notes.split('\n').map((line, index) => {
                      const checkboxMatch = line.match(/^\[([x ])\] (.+)$/);
                      if (checkboxMatch) {
                        const isChecked = checkboxMatch[1] === 'x';
                        return (
                          <div key={index} className="flex items-center gap-2 my-1">
                            <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                              isChecked 
                                ? 'bg-green-500 border-green-500 text-white' 
                                : 'border-gray-300'
                            }`}>
                              {isChecked && <Check className="w-2 h-2" />}
                            </div>
                            <span className={isChecked ? 'line-through text-gray-400' : ''}>
                              {checkboxMatch[2]}
                            </span>
                          </div>
                        );
                      }
                      return line ? <div key={index}>{line}</div> : null;
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {task.notes && isEditing && (
            <div className="mt-2">
              <div className="space-y-2">
                <textarea
                  value={task.notes}
                  onChange={(e) => onEdit('notes', e.target.value)}
                  className="w-full text-sm text-gray-600 bg-transparent border border-gray-300 rounded p-2 focus:outline-none focus:border-blue-500"
                  rows={3}
                />
              </div>
            </div>
          )}

          {task.reminders.length > 0 && (
            <div className="mt-2 flex gap-1">
              {task.reminders.map(reminder => (
                <span
                  key={reminder}
                  className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded"
                >
                  {reminder === 'same-day' ? 'Same day' : 'Day before'}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 ml-3">
          {task.status === 'pending' && (
            <>
              <button
                onClick={() => onUpdateTask(task.id, { status: 'done' })}
                className="p-1 text-green-600 hover:bg-green-100 rounded transition-colors"
                title="Mark as done"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowReschedule(!showReschedule)}
                className="p-1 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                title="Reschedule"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => onUpdateTask(task.id, { status: 'cancelled' })}
                className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors"
                title="Cancel task"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          )}
          {isEditing && (
            <button
              onClick={() => onEdit('editing', false)}
              className="p-1 text-gray-600 hover:bg-gray-100 rounded transition-colors"
              title="Stop editing"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {showReschedule && (
        <div className="mt-3 p-3 bg-gray-50 rounded border">
          <div className="flex items-center gap-2">
            <select
              value={rescheduleTime}
              onChange={(e) => setRescheduleTime(e.target.value)}
              className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
            >
              {generateTimeOptions().map(time => (
                <option key={time} value={time}>{time}</option>
              ))}
            </select>
            <button
              onClick={handleReschedule}
              className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
            >
              Reschedule
            </button>
            <button
              onClick={() => setShowReschedule(false)}
              className="px-3 py-1 bg-gray-300 text-gray-700 text-sm rounded hover:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};