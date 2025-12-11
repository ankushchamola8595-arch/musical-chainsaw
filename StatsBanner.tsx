import React from 'react';
import { Task, DayStats } from '../types';
import { BarChart3, Clock, CheckCircle, Target } from 'lucide-react';
import { getCurrentDateTime } from '../utils/dateTime';

interface StatsBannerProps {
  tasks: Task[];
}

export const StatsBanner: React.FC<StatsBannerProps> = ({ tasks }) => {
  const today = getCurrentDateTime().date;
  const todayTasks = tasks.filter(task => task.date === today);
  
  const pendingTasks = todayTasks.filter(task => task.status === 'pending').length;
  const completedTasks = todayTasks.filter(task => task.status === 'done').length;
  const cancelledTasks = todayTasks.filter(task => task.status === 'cancelled').length;
  const totalTasks = todayTasks.length;

  const stats: DayStats = {
    totalTasks: totalTasks,
    completedTasks: completedTasks,
    totalHours: todayTasks.reduce((acc, task) => acc + (task.noDuration ? 0 : task.duration), 0) / 60,
    completedHours: todayTasks
      .filter(task => task.status === 'done')
      .reduce((acc, task) => acc + (task.noDuration ? 0 : task.duration), 0) / 60
  };

  const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  const hoursCompletionRate = stats.totalHours > 0 ? (stats.completedHours / stats.totalHours) * 100 : 0;

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 mb-6 border border-blue-100">
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-800">Today's Overview</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="bg-white rounded-lg p-4 text-center">
          <div className="flex items-center justify-center gap-1 mb-2">
            <Target className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-medium text-gray-600">Total</span>
          </div>
          <div className="text-2xl font-bold text-gray-800">
            {totalTasks}
          </div>
          <div className="text-xs text-gray-500">
            tasks
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 text-center">
          <div className="flex items-center justify-center gap-1 mb-2">
            <Clock className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-medium text-gray-600">Pending</span>
          </div>
          <div className="text-2xl font-bold text-orange-600">
            {pendingTasks}
          </div>
          <div className="text-xs text-gray-500">
            tasks
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 text-center">
          <div className="flex items-center justify-center gap-1 mb-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span className="text-sm font-medium text-gray-600">Completed</span>
          </div>
          <div className="text-2xl font-bold text-green-600">
            {completedTasks}
          </div>
          <div className="text-xs text-gray-500">
            tasks
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 text-center">
          <div className="flex items-center justify-center gap-1 mb-2">
            <span className="w-4 h-4 bg-red-600 rounded-full flex items-center justify-center">
              <span className="text-white text-xs">×</span>
            </span>
            <span className="text-sm font-medium text-gray-600">Cancelled</span>
          </div>
          <div className="text-2xl font-bold text-red-600">
            {cancelledTasks}
          </div>
          <div className="text-xs text-gray-500">
            tasks
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 text-center">
          <div className="flex items-center justify-center gap-1 mb-2">
            <Clock className="w-4 h-4 text-green-600" />
            <span className="text-sm font-medium text-gray-600">Hours</span>
          </div>
          <div className="text-2xl font-bold text-gray-800">
            {stats.completedHours.toFixed(1)}/{stats.totalHours.toFixed(1)}
          </div>
          <div className="text-xs text-gray-500">
            {hoursCompletionRate.toFixed(0)}% complete
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 text-center">
          <div className="flex items-center justify-center gap-1 mb-2">
            <Clock className="w-4 h-4 text-purple-600" />
            <span className="text-sm font-medium text-gray-600">Progress</span>
          </div>
          <div className="text-2xl font-bold text-purple-600">
            {completionRate.toFixed(0)}%
          </div>
          <div className="text-xs text-gray-500">
            complete
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 text-center">
          <div className="flex items-center justify-center gap-1 mb-2">
            <Clock className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-medium text-gray-600">Remaining</span>
          </div>
          <div className="text-2xl font-bold text-orange-600">
            {(stats.totalHours - stats.completedHours).toFixed(1)}h
          </div>
          <div className="text-xs text-gray-500">
            left today
          </div>
        </div>
      </div>

      {totalTasks > 0 && (
        <div className="mt-4">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Progress</span>
            <span>{completionRate.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};