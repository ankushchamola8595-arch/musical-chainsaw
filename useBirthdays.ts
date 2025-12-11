import { useState, useEffect } from 'react';
import { Birthday } from '../types';

export const useBirthdays = () => {
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);

  useEffect(() => {
    const savedBirthdays = localStorage.getItem('birthdays');
    if (savedBirthdays) {
      setBirthdays(JSON.parse(savedBirthdays));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('birthdays', JSON.stringify(birthdays));
  }, [birthdays]);

  const addBirthday = (birthdayData: Omit<Birthday, 'id' | 'createdAt'>) => {
    const newBirthday: Birthday = {
      ...birthdayData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    };

    setBirthdays(prev => [...prev, newBirthday]);
    return newBirthday;
  };

  const deleteBirthday = (id: string) => {
    setBirthdays(prev => prev.filter(birthday => birthday.id !== id));
  };

  const getTodaysBirthdays = () => {
    const today = new Date();
    const todayStr = `${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`;
    return birthdays.filter(birthday => birthday.date === todayStr);
  };

  const getTomorrowsBirthdays = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = `${(tomorrow.getMonth() + 1).toString().padStart(2, '0')}-${tomorrow.getDate().toString().padStart(2, '0')}`;
    return birthdays.filter(birthday => birthday.date === tomorrowStr);
  };

  return {
    birthdays,
    addBirthday,
    deleteBirthday,
    getTodaysBirthdays,
    getTomorrowsBirthdays
  };
};