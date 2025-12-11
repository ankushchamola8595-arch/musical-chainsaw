import React, { useState, useEffect } from 'react';
import { Target, Plus, Trash2, Clock, Calendar } from 'lucide-react';
import { Goal } from '../types';

interface GoalCalculatorProps {
  goals: Goal[];
  onAddGoal: (goal: Omit<Goal, 'id' | 'createdAt'>) => void;
  onDeleteGoal: (id: string) => void;
  calculateTimeLeft: (targetDate: string) => any;
}

export const GoalCalculator: React.FC<GoalCalculatorProps> = ({
  goals,
  onAddGoal,
  onDeleteGoal,
  calculateTimeLeft
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [timeLeftData, setTimeLeftData] = useState<{[key: string]: any}>({});

  // Update time left for all goals every second
  useEffect(() => {
    const updateTimeLeft = () => {
      const newTimeLeftData: {[key: string]: any} = {};
      goals.forEach(goal => {
        newTimeLeftData[goal.id] = calculateTimeLeft(goal.targetDate);
      });
      setTimeLeftData(newTimeLeftData);
    };

    updateTimeLeft();
    const interval = setInterval(updateTimeLeft, 1000);
    return () => clearInterval(interval);
  }, [goals, calculateTimeLeft]);

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName.trim() || !targetDate) return;

    onAddGoal({
      name: goalName.trim(),
      targetDate
    });

    setGoalName('');
    setTargetDate('');
    setShowAddForm(false);
  };

  const formatTimeLeft = (timeLeft: any) => {
    if (timeLeft.isOverdue) {
      return <span className="text-red-600 font-semibold">Goal Overdue!</span>;
    }

    const parts = [];
    if (timeLeft.years > 0) parts.push(`${timeLeft.years}y`);
    if (timeLeft.months > 0) parts.push(`${timeLeft.months}m`);
    if (timeLeft.days > 0) parts.push(`${timeLeft.days}d`);
    if (timeLeft.hours > 0) parts.push(`${timeLeft.hours}h`);

    return parts.length > 0 ? parts.join(' ') : 'Less than 1 hour';
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  return (
    <div className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg shadow-lg p-6">
      <div className="flex items-center gap-3 mb-6">
        <Target className="w-6 h-6" />
        <h2 className="text-2xl font-bold">Goal Calculator</h2>
      </div>

      {/* Add Goal Form */}
      {!showAddForm ? (
        <button
          onClick={() => setShowAddForm(true)}
          className="w-full flex items-center justify-center gap-2 bg-white/20 text-white py-3 px-4 rounded-lg hover:bg-white/30 transition-colors mb-6"
        >
          <Plus className="w-5 h-5" />
          Add New Goal
        </button>
      ) : (
        <form onSubmit={handleAddGoal} className="bg-white/10 rounded-lg p-4 mb-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Goal Name</label>
              <input
                type="text"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="Enter your goal..."
                className="w-full px-3 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Target Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                min={getMinDate()}
                className="w-full px-3 py-2 bg-white/20 border border-white/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/50"
                required
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 bg-white text-blue-600 py-2 px-4 rounded-lg hover:bg-blue-50 transition-colors font-medium"
              >
                Add Goal
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="flex-1 bg-white/20 text-white py-2 px-4 rounded-lg hover:bg-white/30 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Goals List */}
      <div className="space-y-4">
        {goals.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-white/70">No goals set yet. Add your first goal to start tracking!</p>
          </div>
        ) : (
          goals.map(goal => {
            const timeLeft = timeLeftData[goal.id];
            if (!timeLeft) return null;

            return (
              <div key={goal.id} className="bg-white/10 rounded-lg p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{goal.name}</h3>
                    <p className="text-white/70 text-sm">
                      Target: {new Date(goal.targetDate).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                  <button
                    onClick={() => onDeleteGoal(goal.id)}
                    className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-white/20 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-5 h-5" />
                    <span className="font-medium">Time Remaining:</span>
                  </div>
                  
                  <div className="text-2xl font-bold mb-2">
                    {formatTimeLeft(timeLeft)}
                  </div>

                  {!timeLeft.isOverdue && (
                    <div className="grid grid-cols-4 gap-2 text-center text-sm">
                      <div className="bg-white/20 rounded p-2">
                        <div className="font-bold text-lg">{timeLeft.years}</div>
                        <div className="text-white/70">Years</div>
                      </div>
                      <div className="bg-white/20 rounded p-2">
                        <div className="font-bold text-lg">{timeLeft.months}</div>
                        <div className="text-white/70">Months</div>
                      </div>
                      <div className="bg-white/20 rounded p-2">
                        <div className="font-bold text-lg">{timeLeft.days}</div>
                        <div className="text-white/70">Days</div>
                      </div>
                      <div className="bg-white/20 rounded p-2">
                        <div className="font-bold text-lg">{timeLeft.hours}</div>
                        <div className="text-white/70">Hours</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};