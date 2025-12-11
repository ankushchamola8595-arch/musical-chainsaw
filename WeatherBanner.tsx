import React from 'react';
import { Cloud, Droplets, Wind, X } from 'lucide-react';
import { WeatherData } from '../types';

interface WeatherBannerProps {
  weatherData: WeatherData;
  onClose: () => void;
}

export const WeatherBanner: React.FC<WeatherBannerProps> = ({ weatherData, onClose }) => {
  const getRainDescription = (chance: number) => {
    if (chance < 20) return 'very low chance';
    if (chance < 40) return 'low chance';
    if (chance < 60) return 'moderate chance';
    if (chance < 80) return 'high chance';
    return 'very high chance';
  };

  const getWindDescription = (speed: number) => {
    if (speed < 10) return 'light breeze';
    if (speed < 20) return 'normal breeze';
    if (speed < 30) return 'strong breeze';
    return 'windy';
  };

  const hasComfortData = weatherData.comfort && weatherData.suggestion;

  return (
    <div className="bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 text-white p-4 rounded-lg shadow-lg mb-6 relative">
      <button
        onClick={onClose}
        className="absolute top-2 right-2 p-1 hover:bg-white/20 rounded-full transition-colors"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="pr-8">
        <div className="flex items-center gap-2 mb-3">
          <Cloud className="w-5 h-5" />
          <h3 className="text-lg font-semibold">
            🌦️ Weather Report ({weatherData.location})
          </h3>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium">Temperature:</span>
            <span>{weatherData.temperature}°C (feels like {weatherData.feelsLike}°C)</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-medium">Condition:</span>
            <span>{weatherData.condition} {weatherData.icon}</span>
          </div>

          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4" />
            <span className="font-medium">Rain Possibility:</span>
            <span>{weatherData.rainChance}% ({getRainDescription(weatherData.rainChance)})</span>
          </div>

          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4" />
            <span className="font-medium">Wind:</span>
            <span>{weatherData.windSpeed} km/h from the {weatherData.windDirection} 🌬️ ({getWindDescription(weatherData.windSpeed)})</span>
          </div>

          {hasComfortData && (
            <>
              <div className="flex items-start gap-2 mt-3 p-2 bg-white/10 rounded">
                <span className="font-medium">Comfort Scale:</span>
                <span>{weatherData.comfortIcon} {weatherData.comfort}</span>
              </div>

              <div className="flex items-start gap-2 p-2 bg-white/10 rounded">
                <span className="font-medium">👕 Suggestion:</span>
                <span>{weatherData.suggestion}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};