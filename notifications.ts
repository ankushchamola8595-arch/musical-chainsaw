import { Task } from '../types';

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!('Notification' in window)) {
    console.log('This browser does not support notifications');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
};

export const scheduleNotification = (task: Task) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  const taskDateTime = new Date(`${task.date}T${task.startTime}`);
  const now = new Date();

  task.reminders.forEach(reminderType => {
    let notificationTime: Date;
    
    if (reminderType === 'same-day') {
      notificationTime = new Date(taskDateTime.getTime() - 15 * 60 * 1000); // 15 minutes before
    } else {
      notificationTime = new Date(taskDateTime.getTime() - 24 * 60 * 60 * 1000); // 1 day before
    }

    if (notificationTime > now) {
      const timeout = notificationTime.getTime() - now.getTime();
      setTimeout(() => {
        new Notification(`Task Reminder: ${task.title}`, {
          body: `Scheduled for ${task.startTime} ${reminderType === 'same-day' ? 'today' : 'tomorrow'}`,
          icon: '/vite.svg'
        });
      }, timeout);
    }
  });
};