import React, { useState, useEffect } from 'react';
import { Gift, Clock } from 'lucide-react';
import { Birthday } from '../types';

interface BirthdayBannerProps {
  todaysBirthdays: Birthday[];
  tomorrowsBirthdays: Birthday[];
}

export const BirthdayBanner: React.FC<BirthdayBannerProps> = ({ 
  todaysBirthdays, 
  tomorrowsBirthdays 
}) => {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (tomorrowsBirthdays.length > 0) {
      const timer = setInterval(() => {
        const now = new Date();
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        
        const diff = tomorrow.getTime() - now.getTime();
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [tomorrowsBirthdays]);

  if (todaysBirthdays.length === 0 && tomorrowsBirthdays.length === 0) {
    return null;
  }

  return (
    <>
      {/* Today's Birthdays */}
      {todaysBirthdays.length > 0 && (
        <div className="relative overflow-hidden bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-white p-6 mb-6 rounded-lg shadow-lg">
          {/* Floating Balloons */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-2 left-10 text-4xl animate-bounce" style={{ animationDelay: '0s' }}>🎈</div>
            <div className="absolute top-4 right-20 text-3xl animate-bounce" style={{ animationDelay: '0.5s' }}>🎈</div>
            <div className="absolute top-6 left-1/3 text-4xl animate-bounce" style={{ animationDelay: '1s' }}>🎈</div>
            <div className="absolute top-3 right-10 text-3xl animate-bounce" style={{ animationDelay: '1.5s' }}>🎈</div>
            <div className="absolute top-8 left-2/3 text-4xl animate-bounce" style={{ animationDelay: '2s' }}>🎈</div>
          </div>

          {/* Confetti Effect */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-2 left-1/4 text-2xl animate-pulse">🎉</div>
            <div className="absolute top-4 right-1/4 text-2xl animate-pulse" style={{ animationDelay: '0.5s' }}>🎊</div>
            <div className="absolute top-6 left-3/4 text-2xl animate-pulse" style={{ animationDelay: '1s' }}>🎉</div>
            <div className="absolute top-8 right-1/3 text-2xl animate-pulse" style={{ animationDelay: '1.5s' }}>🎊</div>
          </div>

          <div className="relative z-10 text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Gift className="w-8 h-8 animate-pulse" />
              <h1 className="text-4xl font-bold animate-pulse">🎉 HAPPY BIRTHDAY! 🎉</h1>
              <Gift className="w-8 h-8 animate-pulse" />
            </div>
            
            <div className="space-y-2">
              {todaysBirthdays.map(birthday => (
                <div key={birthday.id} className="text-2xl font-semibold">
                  🎂 {birthday.name} 🎂
                </div>
              ))}
            </div>
            
            <p className="text-lg mt-4 opacity-90">
              Wishing you a wonderful day filled with happiness and joy! 🌟
            </p>
          </div>
        </div>
      )}

      {/* Tomorrow's Birthday Countdown */}
      {tomorrowsBirthdays.length > 0 && todaysBirthdays.length === 0 && (
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-4 mb-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-center gap-3">
            <Clock className="w-6 h-6" />
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-1">
                🎈 Birthday Tomorrow! 🎈
              </h3>
              <div className="space-y-1">
                {tomorrowsBirthdays.map(birthday => (
                  <div key={birthday.id} className="text-xl font-bold">
                    {birthday.name}'s Birthday
                  </div>
                ))}
              </div>
              <div className="text-2xl font-mono font-bold mt-2">
                {timeLeft}
              </div>
              <p className="text-sm opacity-90">until the celebration begins!</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};