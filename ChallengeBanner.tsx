import React, { useState, useRef, useEffect } from 'react';
import { Calendar, RotateCcw, Plus, X, Trophy, Target } from 'lucide-react';
import { Challenge } from '../types';

interface ChallengeBannerProps {
  challenge: Challenge | null;
  onCreateChallenge: (name: string) => void;
  onCompleteDay: () => void;
  onRestartChallenge: () => void;
  onDeleteChallenge: () => void;
  canCompleteToday: boolean;
}

export const ChallengeBanner: React.FC<ChallengeBannerProps> = ({
  challenge,
  onCreateChallenge,
  onCompleteDay,
  onRestartChallenge,
 onDeleteChallenge,
  canCompleteToday
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [challengeName, setChallengeName] = useState('');
  const [isTearing, setIsTearing] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Create paper tearing sound effect
  useEffect(() => {
    // Create audio context for paper tearing sound
    const createTearingSound = () => {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.3);
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    };

    if (isTearing) {
      try {
        createTearingSound();
      } catch (error) {
        console.log('Audio not supported');
      }
    }
  }, [isTearing]);

  const handleCompleteDay = () => {
    if (!challenge || !challenge.isActive) return;

    setIsTearing(true);
    
    // Show confetti if completing day 21
    if (challenge.currentDay === 21) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    }

    setTimeout(() => {
      onCompleteDay();
      setIsTearing(false);
    }, 600);
  };

  const handleCreateChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeName.trim()) return;
    
    onCreateChallenge(challengeName.trim());
    setChallengeName('');
    setShowCreateForm(false);
  };

  const getProgressPercentage = () => {
    if (!challenge) return 0;
    return (challenge.completedDays.length / 21) * 100;
  };

  const getDaysRemaining = () => {
    if (!challenge) return 21;
    return 21 - challenge.completedDays.length;
  };

  if (!challenge) {
    return (
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg shadow-lg p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Target className="w-6 h-6" />
            <div>
              <h3 className="text-xl font-bold">21-Day Challenge</h3>
              <p className="text-purple-100">Build a habit that lasts</p>
            </div>
          </div>
          
          {!showCreateForm ? (
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center gap-2 bg-white text-purple-600 px-4 py-2 rounded-lg hover:bg-purple-50 transition-colors font-medium"
            >
              <Plus className="w-4 h-4" />
              Start Challenge
            </button>
          ) : (
            <form onSubmit={handleCreateChallenge} className="flex gap-2">
              <input
                type="text"
                value={challengeName}
                onChange={(e) => setChallengeName(e.target.value)}
                placeholder="Enter challenge name..."
                className="px-3 py-2 rounded text-gray-800 focus:outline-none focus:ring-2 focus:ring-white"
                autoFocus
              />
              <button
                type="submit"
                className="bg-white text-purple-600 px-3 py-2 rounded hover:bg-purple-50 transition-colors"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="bg-purple-400 text-white px-3 py-2 rounded hover:bg-purple-300 transition-colors"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg shadow-lg p-6 mb-6 overflow-hidden">
      {/* Confetti Effect */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none z-20">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute animate-bounce"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${1 + Math.random()}s`
              }}
            >
              🎉
            </div>
          ))}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Calendar className="w-6 h-6" />
          <div>
            <h3 className="text-xl font-bold">{challenge.name}</h3>
            <p className="text-purple-100">
              Day {challenge.currentDay} of 21 • {getDaysRemaining()} days remaining
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={onRestartChallenge}
            className="flex items-center gap-1 bg-white/20 text-white px-3 py-1 rounded hover:bg-white/30 transition-colors text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Restart
          </button>
          <button
            onClick={onDeleteChallenge}
            className="flex items-center gap-1 bg-red-500/20 text-white px-3 py-1 rounded hover:bg-red-500/30 transition-colors text-sm"
          >
            <X className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span>Progress</span>
          <span>{challenge.completedDays.length}/21 days completed</span>
        </div>
        <div className="w-full bg-white/20 rounded-full h-3">
          <div
            className="bg-white h-3 rounded-full transition-all duration-500"
            style={{ width: `${getProgressPercentage()}%` }}
          />
        </div>
      </div>

      {/* Calendar Paper */}
      <div className="relative">
        <div 
          className={`relative bg-white text-gray-800 rounded-lg shadow-xl transition-all duration-600 ${
            isTearing ? 'animate-pulse scale-95 opacity-50' : 'scale-100 opacity-100'
          }`}
          style={{
            background: 'linear-gradient(to bottom, #ffffff 0%, #f8f9fa 100%)',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.8)'
          }}
        >
          {/* Paper Holes */}
          <div className="absolute left-4 top-0 bottom-0 flex flex-col justify-evenly">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="w-3 h-3 bg-gray-300 rounded-full border-2 border-gray-400"
              />
            ))}
          </div>

          {/* Spiral Binding */}
          <div className="absolute left-8 top-0 bottom-0 w-1 bg-gray-400 rounded"></div>

          {/* Paper Content */}
          <div className="pl-16 pr-8 py-12">
            {/* Day Number */}
            <div className="text-center mb-8">
              <div 
                className="text-8xl font-bold text-purple-600 mb-4"
                style={{ fontFamily: 'Georgia, serif' }}
              >
                {challenge.currentDay}
              </div>
              <div className="text-2xl font-semibold text-gray-700">
                Day {challenge.currentDay}
              </div>
              {challenge.completedDays.includes(challenge.currentDay) && (
                <div className="mt-4 flex items-center justify-center gap-2 text-green-600">
                  <Trophy className="w-6 h-6" />
                  <span className="text-lg font-semibold">Completed!</span>
                </div>
              )}
            </div>

            {/* Action Button */}
            {challenge.isActive && canCompleteToday && (
              <div className="text-center">
                <button
                  onClick={handleCompleteDay}
                  disabled={isTearing}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-3 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-300 font-semibold text-lg shadow-lg transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isTearing ? 'Completing...' : 'Complete Day'}
                </button>
              </div>
            )}

            {/* Already Completed Today */}
            {challenge.isActive && !canCompleteToday && challenge.completedDays.includes(challenge.currentDay) && (
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 text-green-600 mb-4">
                  <Trophy className="w-6 h-6" />
                  <span className="text-lg font-semibold">Day {challenge.currentDay} Completed!</span>
                </div>
                <p className="text-gray-600">Come back tomorrow for day {challenge.currentDay + 1}</p>
              </div>
            )}

            {/* Challenge Complete */}
            {challenge.currentDay > 21 && (
              <div className="text-center">
                <div className="text-4xl mb-4">🎉</div>
                <div className="text-2xl font-bold text-green-600 mb-2">
                  Challenge Complete!
                </div>
                <p className="text-gray-600">
                  Congratulations on completing your 21-day challenge!
                </p>
              </div>
            )}
          </div>

          {/* Paper Texture Lines */}
          <div className="absolute inset-0 pointer-events-none">
            {[...Array(15)].map((_, i) => (
              <div
                key={i}
                className="absolute left-16 right-8 h-px bg-blue-200 opacity-30"
                style={{ top: `${20 + i * 6}%` }}
              />
            ))}
          </div>

          {/* Tearing Effect */}
          {isTearing && (
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-red-200/20 to-transparent pointer-events-none animate-pulse" />
          )}
        </div>

        {/* Paper Shadow */}
        <div className="absolute -bottom-2 -right-2 w-full h-full bg-gray-400 rounded-lg -z-10 opacity-30" />
      </div>

      {/* Completed Days Grid */}
      <div className="mt-6">
        <h4 className="text-lg font-semibold mb-3">Progress Overview</h4>
        <div className="grid grid-cols-7 gap-2">
          {[...Array(21)].map((_, i) => {
            const dayNumber = i + 1;
            const isCompleted = challenge.completedDays.includes(dayNumber);
            const isCurrent = challenge.currentDay === dayNumber;
            
            return (
              <div
                key={i}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                  isCompleted
                    ? 'bg-green-500 text-white'
                    : isCurrent
                    ? 'bg-yellow-400 text-gray-800 ring-2 ring-white'
                    : 'bg-white/20 text-white'
                }`}
              >
                {dayNumber}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};