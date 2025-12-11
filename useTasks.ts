import { useState, useEffect } from 'react';
import { Task } from '../types';
import { getCurrentDateTime, addMinutes, getTimeInMinutes } from '../utils/dateTime';
import { scheduleNotification } from '../utils/notifications';

export const useTasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    const savedTasks = localStorage.getItem('tasks');
    if (savedTasks) {
      setTasks(JSON.parse(savedTasks));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);

  const addTask = (taskData: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...taskData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    };

    // Auto-adjust overlapping tasks
    const adjustedTask = adjustTaskForConflicts(newTask, tasks);
    const updatedTasks = [...tasks, adjustedTask];
    
    setTasks(updatedTasks);
    scheduleNotification(adjustedTask);
    
    return adjustedTask;
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    setTasks(prev => prev.map(task => 
      task.id === id ? { ...task, ...updates } : task
    ));
  };

  const deleteTask = (id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id));
  };

  const adjustTaskForConflicts = (newTask: Task, existingTasks: Task[]): Task => {
    if (newTask.noDuration) return newTask;

    // Get all tasks for the same day that have duration and are pending
    const sameDayTasks = existingTasks.filter(task => 
      task.date === newTask.date && 
      task.status === 'pending' && 
      !task.noDuration &&
      task.id !== newTask.id
    ).sort((a, b) => getTimeInMinutes(a.startTime) - getTimeInMinutes(b.startTime));

    const newTaskStart = getTimeInMinutes(newTask.startTime);
    const newTaskEnd = newTaskStart + newTask.duration;

    // Check for conflicts with existing tasks
    const conflictingTasks = sameDayTasks.filter(task => {
      const taskStart = getTimeInMinutes(task.startTime);
      const taskEnd = taskStart + task.duration;
      
      // Check if tasks overlap
      return (newTaskStart < taskEnd && newTaskEnd > taskStart);
    });

    // If no conflicts, return the task as is
    if (conflictingTasks.length === 0) {
      return newTask;
    }

    // Find the earliest end time of all conflicting tasks
    let earliestAvailableTime = newTaskStart;
    
    conflictingTasks.forEach(conflictTask => {
      const conflictEnd = getTimeInMinutes(conflictTask.startTime) + conflictTask.duration;
      if (conflictEnd > earliestAvailableTime) {
        earliestAvailableTime = conflictEnd;
      }
    });

    // Round up to next 5-minute interval
    earliestAvailableTime = Math.ceil(earliestAvailableTime / 5) * 5;

    // Check if the new time slot conflicts with other tasks
    let finalStartTime = earliestAvailableTime;
    let foundSlot = false;
    
    while (finalStartTime + newTask.duration <= 24 * 60 && !foundSlot) {
      const proposedEnd = finalStartTime + newTask.duration;
      
      // Check if this proposed time conflicts with any existing task
      const hasConflictAtProposedTime = sameDayTasks.some(task => {
        const taskStart = getTimeInMinutes(task.startTime);
        const taskEnd = taskStart + task.duration;
        return (finalStartTime < taskEnd && proposedEnd > taskStart);
      });
      
      if (!hasConflictAtProposedTime) {
        foundSlot = true;
      } else {
        // Find the next conflicting task and move past it
        const nextConflict = sameDayTasks.find(task => {
          const taskStart = getTimeInMinutes(task.startTime);
          const taskEnd = taskStart + task.duration;
          return (finalStartTime < taskEnd && proposedEnd > taskStart);
        });
        
        if (nextConflict) {
          const conflictEnd = getTimeInMinutes(nextConflict.startTime) + nextConflict.duration;
          finalStartTime = Math.ceil(conflictEnd / 5) * 5;
        } else {
          finalStartTime += 5;
        }
      }
    }

    // If we found a slot within 24 hours, use it
    if (foundSlot && finalStartTime + newTask.duration <= 24 * 60) {
      const newHour = Math.floor(finalStartTime / 60);
      const newMinute = finalStartTime % 60;
      const newStartTime = `${newHour.toString().padStart(2, '0')}:${newMinute.toString().padStart(2, '0')}`;
      return { ...newTask, startTime: newStartTime };
    }

    // If no slot found within 24 hours, return original task but mark as cancelled
    return { ...newTask, status: 'cancelled' as const };
  };

  const adjustAllTaskDurations = (additionalMinutes: number) => {
    setTasks(prev => prev.map(task => {
      if (task.noDuration || task.status !== 'pending') return task;
      
      const newDuration = Math.max(5, task.duration + additionalMinutes);
      return { ...task, duration: newDuration };
    }));
  };

  return {
    tasks,
    addTask,
    updateTask,
    deleteTask,
    adjustAllTaskDurations
  };
};