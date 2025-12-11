import React, { useState } from 'react';
import { Clock, Plus, Minus } from 'lucide-react';

interface DurationAdjustBannerProps {
  onAdjustDurations: (minutes: number) => void;
}

export const DurationAdjustBanner: React.FC<DurationAdjustBannerProps> = ({ onAdjustDurations }) => {
  const [adjustMinutes, setAdjustMinutes] = useState(5);

  const handleAdjust = (type: 'increase' | 'decrease') => {
    const minutes = type === 'increase' ? adjustMinutes : -adjustMinutes;
    onAdjustDurations(minutes);
  };

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-yellow-600" />
        <h3 className="text-lg font-semibold text-yellow-800">Adjust All Task Durations</h3>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">Minutes:</label>
          <input
            type="number"
            min="1"
            step="1"
            value={adjustMinutes}
            onChange={(e) => setAdjustMinutes(parseInt(e.target.value) || 5)}
            className="w-20 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => handleAdjust('increase')}
            className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Increase All
          </button>
          <button
            onClick={() => handleAdjust('decrease')}
            className="flex items-center gap-1 px-4 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
          >
            <Minus className="w-4 h-4" />
            Decrease All
          </button>
        </div>
      </div>

      <p className="text-sm text-gray-600 mt-3">
        This will adjust the duration of all pending tasks with durations. Tasks marked as "no duration" will not be affected.
      </p>
    </div>
  );
};