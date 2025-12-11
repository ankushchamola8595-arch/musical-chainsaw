import React from 'react';
import { Task } from '../types';
import { Calendar, Clock } from 'lucide-react';
import { getTomorrowDate, formatTime, parseTime } from '../utils/dateTime';

interface EmptySlotsBannerProps {
  tasks: Task[];
}

export const EmptySlotsBanner: React.FC<EmptySlotsBannerProps> = ({ tasks }) => {
  const tomorrow = getTomorrowDate();
  const tomorrowTasks = tasks.filter(task => 
    task.date === tomorrow && 
    task.status === 'pending' && 
    !task.noDuration
  );

  const getEmptySlots = () => {
    const occupiedSlots = new Set<number>();
    
    tomorrowTasks.forEach(task => {
      const startTime = parseTime(task.startTime);
      const startMinutes = startTime.hour * 60 + startTime.minute;
      const endMinutes = startMinutes + task.duration;
      
      for (let minute = startMinutes; minute < endMinutes; minute += 5) {
        occupiedSlots.add(minute);
      }
    });

    const emptySlots = [];
    let currentSlotStart = null;
    
    for (let minute = 0; minute < 24 * 60; minute += 5) {
      if (!occupiedSlots.has(minute)) {
        if (currentSlotStart === null) {
          currentSlotStart = minute;
        }
      } else {
        if (currentSlotStart !== null) {
          const duration = minute - currentSlotStart;
          if (duration >= 30) { // Only show slots of 30+ minutes
            emptySlots.push({
              start: currentSlotStart,
              duration: duration
            });
          }
          currentSlotStart = null;
        }
      }
    }
    
    // Handle case where day ends with empty slot
    if (currentSlotStart !== null) {
      const duration = 24 * 60 - currentSlotStart;
      if (duration >= 30) {
        emptySlots.push({
          start: currentSlotStart,
          duration: duration
        });
      }
    }
    
    return emptySlots;
  };

  const emptySlots = getEmptySlots();
  const totalEmptyHours = emptySlots.reduce((acc, slot) => acc + slot.duration, 0) / 60;

  const formatSlotTime = (minutes: number) => {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    return formatTime(hour, minute);
  };

  return (
    <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Calendar className="w-5 h-5 text-green-600" />
        <h3 className="text-lg font-semibold text-green-800">Tomorrow's Available Slots</h3>
        <span className="bg-green-100 text-green-800 text-sm px-2 py-1 rounded-full">
          {totalEmptyHours.toFixed(1)}h free
        </span>
      </div>

      {emptySlots.length === 0 ? (
        <div className="text-center py-4">
          <p className="text-gray-600">Tomorrow is fully booked!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {emptySlots.map((slot, index) => (
            <div key={index} className="bg-white rounded-lg p-3 border border-green-100">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-green-600" />
                <span className="font-medium text-gray-800">
                  {formatSlotTime(slot.start)} - {formatSlotTime(slot.start + slot.duration)}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                {(slot.duration / 60).toFixed(1)} hours available
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 bg-white rounded border border-green-100">
        <p className="text-sm text-gray-600">
          <strong>Tomorrow's Schedule:</strong> {tomorrowTasks.length} tasks scheduled, 
          {' '}{totalEmptyHours.toFixed(1)} hours free
        </p>
      </div>
    </div>
  );
};