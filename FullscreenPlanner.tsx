import React, { useState } from 'react';
import { X, Copy, Check, Calendar, Star } from 'lucide-react';

interface FullscreenPlannerProps {
  timetable: {
    [key: string]: Array<{
      time: string;
      task: string;
      duration: number;
      type: 'manual' | 'learned' | 'new';
      priority?: 'high' | 'medium' | 'low';
    }>;
  };
  onClose: () => void;
}

const PriorityBadge = ({ priority }: { priority?: 'high' | 'medium' | 'low' }) => {
  const colors = {
    high: 'bg-red-100 text-red-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-green-100 text-green-800'
  };

  if (!priority) return null;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[priority]}`}>
      <Star className="w-3 h-3 mr-1" />
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
};

const TimeSlot = ({ task }: { task: any }) => (
  <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow border-l-4 border-blue-500">
    <div className="flex items-center space-x-4 flex-1">
      <div className="text-sm font-semibold text-blue-600 w-16">{task.time}</div>
      <div className="flex-1">
        <h3 className="font-medium text-gray-900">{task.task}</h3>
        <p className="text-xs text-gray-500 mt-1">{task.duration} minutes</p>
      </div>
    </div>
    <div className="flex items-center space-x-2">
      <PriorityBadge priority={task.priority} />
      <span className={`text-xs px-2 py-1 rounded ${
        task.type === 'manual' ? 'bg-purple-100 text-purple-700' :
        task.type === 'learned' ? 'bg-blue-100 text-blue-700' :
        'bg-green-100 text-green-700'
      }`}>
        {task.type === 'manual' ? 'Manual' : task.type === 'learned' ? 'Learned' : 'New'}
      </span>
    </div>
  </div>
);

export const FullscreenPlanner: React.FC<FullscreenPlannerProps> = ({ timetable, onClose }) => {
  const [copied, setCopied] = useState(false);

  const copyTimetable = () => {
    const text = Object.entries(timetable)
      .map(([day, tasks]) => {
        if (tasks.length === 0) return null;
        return `${day.toUpperCase()}:\n${tasks
          .map(t => `${t.time} - ${t.task} (${t.duration}min)${t.priority ? ` [${t.priority}]` : ''}`)
          .join('\n')}`;
      })
      .filter(Boolean)
      .join('\n\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-white overflow-auto">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8 sticky top-0 bg-white pb-4 border-b">
          <div className="flex items-center gap-3">
            <Calendar className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold">Your Weekly Timetable</h1>
          </div>
          <div className="flex space-x-4">
            <button
              onClick={copyTimetable}
              className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Copy timetable"
            >
              {copied ? (
                <>
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-sm text-green-500">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5" />
                  <span className="text-sm">Copy</span>
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              title="Close planner"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(timetable).map(([day, tasks]) => (
            <div key={day} className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-6 bg-blue-600 rounded"></div>
                <h2 className="text-lg font-semibold capitalize text-gray-900">{day}</h2>
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                  {tasks.length} task{tasks.length !== 1 ? 's' : ''}
                </span>
              </div>
              {tasks.length === 0 ? (
                <div className="p-4 bg-gray-50 rounded-lg text-center">
                  <p className="text-gray-500 text-sm">No tasks scheduled</p>
                </div>
              ) : (
                tasks.map((task, index) => (
                  <TimeSlot key={`${day}-${index}`} task={task} />
                ))
              )}
            </div>
          ))}
        </div>

        <div className="mt-12 p-6 bg-blue-50 rounded-lg border border-blue-200">
          <h3 className="font-semibold text-gray-900 mb-3">Legend</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-700">New</span>
              <span className="text-sm text-gray-600">New tasks added to schedule</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-700">Learned</span>
              <span className="text-sm text-gray-600">Tasks from your patterns</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-1 rounded bg-purple-100 text-purple-700">Manual</span>
              <span className="text-sm text-gray-600">Tasks from your app</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
