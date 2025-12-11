import React, { useState } from 'react';
import { Target, Calculator, X } from 'lucide-react';
import { ChallengeBanner } from './ChallengeBanner';
import { GoalCalculator } from './GoalCalculator';
import { Challenge, Goal } from '../types';

interface FloatingIconsProps {
  challenge: Challenge | null;
  goals: Goal[];
  onCreateChallenge: (name: string) => void;
  onCompleteDay: () => void;
  onRestartChallenge: () => void;
  onDeleteChallenge: () => void;
  canCompleteToday: boolean;
  onAddGoal: (goal: Omit<Goal, 'id' | 'createdAt'>) => void;
  onDeleteGoal: (id: string) => void;
  calculateTimeLeft: (targetDate: string) => any;
}

export const FloatingIcons: React.FC<FloatingIconsProps> = ({
  challenge,
  goals,
  onCreateChallenge,
  onCompleteDay,
  onRestartChallenge,
  onDeleteChallenge,
  canCompleteToday,
  onAddGoal,
  onDeleteGoal,
  calculateTimeLeft
}) => {
  const [showChallenge, setShowChallenge] = useState(false);
  const [showGoalCalculator, setShowGoalCalculator] = useState(false);

  return (
    <>
      {/* Floating Icons */}
      <div className="fixed bottom-20 left-6 flex flex-col gap-4 z-40">
        {/* 21-Day Challenge Icon */}
        <button
          onClick={() => setShowChallenge(true)}
          className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group hover:scale-110"
          title="21-Day Challenge"
        >
          <div className="text-center">
            <Target className="w-6 h-6 mb-1" />
            <div className="text-xs font-bold">21</div>
          </div>
        </button>

        {/* Goal Calculator Icon */}
        <button
          onClick={() => setShowGoalCalculator(true)}
          className="w-14 h-14 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group hover:scale-110"
          title="Goal Calculator"
        >
          <Calculator className="w-6 h-6" />
        </button>
      </div>

      {/* Challenge Modal */}
      {showChallenge && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto relative">
            <button
              onClick={() => setShowChallenge(false)}
              className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="p-6">
              <ChallengeBanner
                challenge={challenge}
                onCreateChallenge={onCreateChallenge}
                onCompleteDay={onCompleteDay}
                onRestartChallenge={onRestartChallenge}
                onDeleteChallenge={onDeleteChallenge}
                canCompleteToday={canCompleteToday}
              />
            </div>
          </div>
        </div>
      )}

      {/* Goal Calculator Modal */}
      {showGoalCalculator && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto relative">
            <button
              onClick={() => setShowGoalCalculator(false)}
              className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="p-6">
              <GoalCalculator
                goals={goals}
                onAddGoal={onAddGoal}
                onDeleteGoal={onDeleteGoal}
                calculateTimeLeft={calculateTimeLeft}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};