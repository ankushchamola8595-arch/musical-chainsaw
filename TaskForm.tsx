import React, { useState } from 'react';
import { Plus, Clock, Calendar, FileText, Bell } from 'lucide-react';
import { Task } from '../types';
import { ChecklistNotes } from './ChecklistNotes';
import { getCurrentDateTime } from '../utils/dateTime';

interface TaskFormProps {
  onAddTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
}

export const TaskForm: React.FC<TaskFormProps> = ({ onAddTask }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    date: getCurrentDateTime().date,
    startTime: getCurrentDateTime().time,
    duration: 30,
    notes: '',
    reminders: [] as ('same-day' | 'day-before')[],
    noDuration: false
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    onAddTask({
      title: formData.title,
      date: formData.date,
      startTime: formData.startTime,
      duration: formData.noDuration ? 0 : formData.duration,
      notes: formData.notes,
      reminders: formData.reminders,
      status: 'pending',
      noDuration: formData.noDuration
    });

    setFormData({
      title: '',
      date: getCurrentDateTime().date,
      startTime: getCurrentDateTime().time,
      duration: 30,
      notes: '',
      reminders: [],
      noDuration: false
    });
    setIsOpen(false);
  };

  const handleReminderChange = (reminder: 'same-day' | 'day-before') => {
    setFormData(prev => ({
      ...prev,
      reminders: prev.reminders.includes(reminder)
        ? prev.reminders.filter(r => r !== reminder)
        : [...prev.reminders, reminder]
    }));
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

  if (!isOpen) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <button
          onClick={() => setIsOpen(true)}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add New Task
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <h2 className="text-xl font-semibold mb-4 text-gray-800">Add New Task</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Task Title *
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter task title"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Calendar className="w-4 h-4 inline mr-1" />
              Date
            </label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Clock className="w-4 h-4 inline mr-1" />
              Start Time
            </label>
            <input
              type="time"
              value={formData.startTime}
              onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              step="300"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center mb-2">
            <input
              type="checkbox"
              id="noDuration"
              checked={formData.noDuration}
              onChange={(e) => setFormData(prev => ({ ...prev, noDuration: e.target.checked }))}
              className="mr-2"
            />
            <label htmlFor="noDuration" className="text-sm font-medium text-gray-700">
              No duration (Planning task only)
            </label>
          </div>
          
          {!formData.noDuration && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration (minutes)
              </label>
              <input
                type="number"
                min="5"
                step="5"
                value={formData.duration}
                onChange={(e) => setFormData(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <FileText className="w-4 h-4 inline mr-1" />
            Notes
          </label>
          <ChecklistNotes
            value={formData.notes}
            onChange={(value) => setFormData(prev => ({ ...prev, notes: value }))}
            placeholder="Add notes, checkboxes, or additional details..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Bell className="w-4 h-4 inline mr-1" />
            Reminders
          </label>
          <div className="space-y-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.reminders.includes('same-day')}
                onChange={() => handleReminderChange('same-day')}
                className="mr-2"
              />
              <span className="text-sm text-gray-700">Same day reminder</span>
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.reminders.includes('day-before')}
                onChange={() => handleReminderChange('day-before')}
                className="mr-2"
              />
              <span className="text-sm text-gray-700">Day before reminder</span>
            </label>
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
          >
            Add Task
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};