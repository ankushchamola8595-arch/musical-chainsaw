import { useState, useEffect } from 'react';
import { Challenge } from '../types';

export const useChallenge = () => {
  const [challenge, setChallenge] = useState<Challenge | null>(null);

  useEffect(() => {
    const savedChallenge = localStorage.getItem('challenge');
    if (savedChallenge) {
      const parsed = JSON.parse(savedChallenge);
      // Check if user missed 2+ days and auto-restart
      const updatedChallenge = checkAndAutoRestart(parsed);
      setChallenge(updatedChallenge);
    }
  }, []);

  useEffect(() => {
    if (challenge) {
      localStorage.setItem('challenge', JSON.stringify(challenge));
    } else {
      localStorage.removeItem('challenge');
    }
  }, [challenge]);

  const checkAndAutoRestart = (challenge: Challenge): Challenge => {
    if (!challenge.isActive || !challenge.lastCompletedDate) return challenge;
    
    const today = new Date().toISOString().split('T')[0];
    const lastCompleted = new Date(challenge.lastCompletedDate);
    const todayDate = new Date(today);
    
    const daysDiff = Math.floor((todayDate.getTime() - lastCompleted.getTime()) / (1000 * 60 * 60 * 24));
    
    // If missed 2+ days, auto-restart
    if (daysDiff >= 2) {
      return {
        ...challenge,
        currentDay: 1,
        completedDays: [],
        startDate: today,
        lastCompletedDate: null,
        isActive: true
      };
    }
    
    return challenge;
  };

  const canCompleteToday = (): boolean => {
    if (!challenge) return false;
    
    const today = new Date().toISOString().split('T')[0];
    
    // Check if already completed today
    if (challenge.lastCompletedDate === today) return false;
    
    // Check if current day is already completed
    if (challenge.completedDays.includes(challenge.currentDay)) return false;
    
    return true;
  };
  const createChallenge = (name: string) => {
    const today = new Date().toISOString().split('T')[0];
    const newChallenge: Challenge = {
      id: Date.now().toString(),
      name,
      currentDay: 1,
      completedDays: [],
      startDate: today,
      lastCompletedDate: null,
      isActive: true,
      createdAt: new Date().toISOString()
    };
    setChallenge(newChallenge);
    return newChallenge;
  };

  const completeDay = () => {
    if (!challenge || !challenge.isActive || !canCompleteToday()) return;

    const today = new Date().toISOString().split('T')[0];

    const updatedChallenge = {
      ...challenge,
      completedDays: [...challenge.completedDays, challenge.currentDay],
      currentDay: Math.min(challenge.currentDay + 1, 21),
      lastCompletedDate: today
    };

    if (updatedChallenge.currentDay > 21) {
      updatedChallenge.isActive = false;
    }

    setChallenge(updatedChallenge);
  };

  const restartChallenge = () => {
    if (!challenge) return;

    const today = new Date().toISOString().split('T')[0];
    const restartedChallenge = {
      ...challenge,
      currentDay: 1,
      completedDays: [],
      startDate: today,
      lastCompletedDate: null,
      isActive: true
    };

    setChallenge(restartedChallenge);
  };

  const deleteChallenge = () => {
    setChallenge(null);
  };

  return {
    challenge,
    canCompleteToday,
    createChallenge,
    completeDay,
    restartChallenge,
    deleteChallenge
  };
};