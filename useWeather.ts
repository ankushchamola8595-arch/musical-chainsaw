import { useState, useEffect } from 'react';
import { WeatherData, LocationKeyword } from '../types';

export const useWeather = () => {
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastLocation, setLastLocation] = useState<string>('');
  const [locationKeywords, setLocationKeywords] = useState<LocationKeyword[]>([]);

  useEffect(() => {
    const savedWeather = localStorage.getItem('weatherData');
    const savedLocation = localStorage.getItem('lastWeatherLocation');
    const savedKeywords = localStorage.getItem('locationKeywords');

    if (savedWeather) {
      const parsed = JSON.parse(savedWeather);
      // Check if data is less than 10 minutes old
      const now = Date.now();
      const dataAge = now - (parsed.timestamp || 0);
      if (dataAge < 10 * 60 * 1000) { // 10 minutes
        setWeatherData(parsed.data);
      }
    }
    if (savedLocation) {
      setLastLocation(savedLocation);
    }
    if (savedKeywords) {
      setLocationKeywords(JSON.parse(savedKeywords));
    }
  }, []);

  // Parse lat/lon from input (supports formats like "28.7041,77.1025" or "lat:28.7041,lon:77.1025")
  const parseLatLon = (input: string): {lat: number, lon: number} | null => {
    // Try format: "28.7041,77.1025" or "28.7041, 77.1025"
    const simpleMatch = input.match(/^(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)$/);
    if (simpleMatch) {
      const lat = parseFloat(simpleMatch[1]);
      const lon = parseFloat(simpleMatch[2]);
      if (!isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        return { lat, lon };
      }
    }

    // Try format: "lat:28.7041,lon:77.1025" or "latitude:28.7041,longitude:77.1025"
    const labeledMatch = input.match(/(?:lat(?:itude)?:\s*(-?\d+\.?\d*))\s*,?\s*(?:lon(?:gitude)?:\s*(-?\d+\.?\d*))/i);
    if (labeledMatch) {
      const lat = parseFloat(labeledMatch[1]);
      const lon = parseFloat(labeledMatch[2]);
      if (!isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        return { lat, lon };
      }
    }

    return null;
  };

  // Check if input is a saved keyword
  const getLocationFromKeyword = (keyword: string): {lat: number, lon: number, displayName: string} | null => {
    const normalizedKeyword = keyword.toLowerCase().trim();
    const savedLocation = locationKeywords.find(loc => loc.keyword.toLowerCase() === normalizedKeyword);
    if (!savedLocation) return null;

    // Check if this is a city name reference (lat:0, lon:0)
    if (savedLocation.latitude === 0 && savedLocation.longitude === 0) {
      // Return a special marker that tells us to geocode the displayName
      return {
        lat: 0,
        lon: 0,
        displayName: savedLocation.displayName // This is the city name to geocode
      };
    }

    return {
      lat: savedLocation.latitude,
      lon: savedLocation.longitude,
      displayName: savedLocation.displayName
    };
  };

  // Save a keyword for a location
  const saveLocationKeyword = (keyword: string, lat: number, lon: number, displayName: string) => {
    const normalizedKeyword = keyword.toLowerCase().trim();

    const newKeyword: LocationKeyword = {
      id: Date.now().toString(),
      keyword: normalizedKeyword,
      latitude: lat,
      longitude: lon,
      displayName,
      createdAt: new Date().toISOString()
    };

    const updatedKeywords = locationKeywords.filter(k => k.keyword !== normalizedKeyword);
    updatedKeywords.push(newKeyword);

    setLocationKeywords(updatedKeywords);
    localStorage.setItem('locationKeywords', JSON.stringify(updatedKeywords));
  };

  // Geocoding function using OpenStreetMap Nominatim API
  const geocodeLocation = async (locationQuery: string): Promise<{lat: number, lon: number, displayName: string} | null> => {
    try {
      const encodedQuery = encodeURIComponent(locationQuery.trim());
      const geocodeUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodedQuery}&limit=1&addressdetails=1`;

      const response = await fetch(geocodeUrl, {
        headers: {
          'User-Agent': 'PersonalTaskManager/1.0'
        }
      });

      if (!response.ok) {
        throw new Error(`Geocoding failed: ${response.status}`);
      }

      const data = await response.json();

      if (data && data.length > 0) {
        const result = data[0];
        return {
          lat: parseFloat(result.lat),
          lon: parseFloat(result.lon),
          displayName: result.display_name
        };
      }

      return null;
    } catch (error) {
      console.error('Geocoding error:', error);
      return null;
    }
  };

  const fetchWeather = async (location: string, showComfort: boolean = true): Promise<WeatherData | null> => {
    setIsLoading(true);

    try {
      let coordinates: {lat: number, lon: number, displayName: string} | null = null;

      // Step 1a: Check if it's a saved keyword
      console.log(`🔍 Checking if "${location}" is a saved keyword...`);
      coordinates = getLocationFromKeyword(location);

      if (coordinates) {
        console.log(`✅ Found saved keyword: ${coordinates.displayName}`);

        // If it's a city name reference (lat:0, lon:0), geocode it
        if (coordinates.lat === 0 && coordinates.lon === 0) {
          console.log(`🌍 Geocoding saved city name: ${coordinates.displayName}`);
          coordinates = await geocodeLocation(coordinates.displayName);
          if (!coordinates) {
            console.log(`⚠️ Failed to geocode saved location, returning null`);
            return null;
          }
        }
      } else {
        // Step 1b: Check if it's lat/lon coordinates
        console.log(`🔍 Checking if "${location}" is lat/lon coordinates...`);
        const latLon = parseLatLon(location);

        if (latLon) {
          console.log(`✅ Parsed coordinates: ${latLon.lat}, ${latLon.lon}`);
          // Reverse geocode to get display name
          const reverseUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latLon.lat}&lon=${latLon.lon}`;
          try {
            const reverseResponse = await fetch(reverseUrl, {
              headers: { 'User-Agent': 'PersonalTaskManager/1.0' }
            });
            if (reverseResponse.ok) {
              const reverseData = await reverseResponse.json();
              coordinates = {
                lat: latLon.lat,
                lon: latLon.lon,
                displayName: reverseData.display_name || `${latLon.lat}, ${latLon.lon}`
              };
            } else {
              coordinates = {
                lat: latLon.lat,
                lon: latLon.lon,
                displayName: `${latLon.lat}, ${latLon.lon}`
              };
            }
          } catch (error) {
            console.log('Reverse geocoding failed, using coordinates as display name');
            coordinates = {
              lat: latLon.lat,
              lon: latLon.lon,
              displayName: `${latLon.lat}, ${latLon.lon}`
            };
          }
        } else {
          // Step 1c: Geocode as city name
          console.log(`🌍 Geocoding location: ${location}`);
          coordinates = await geocodeLocation(location);
        }
      }

      if (!coordinates) {
        console.log(`⚠️ Location "${location}" not found, returning null`);
        return null;
      }

      console.log(`📍 Using coordinates: ${coordinates.lat}, ${coordinates.lon} for ${coordinates.displayName}`);

      // Step 2: Fetch weather data from Open-Meteo API
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${coordinates.lat}&longitude=${coordinates.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m&timezone=auto&forecast_days=3`;

      console.log(`🌦️ Fetching weather from: ${weatherUrl}`);

      const weatherResponse = await fetch(weatherUrl);

      if (!weatherResponse.ok) {
        console.log(`⚠️ Weather API request failed: ${weatherResponse.status}`);
        return null;
      }

      const weatherApiData = await weatherResponse.json();
      console.log('🌦️ Weather API Response:', weatherApiData);

      // Step 3: Parse and format the weather data
      const weatherData = parseWeatherData(weatherApiData, coordinates.displayName, showComfort);

      setWeatherData(weatherData);
      setLastLocation(location);

      // Step 4: Cache the data with timestamp
      localStorage.setItem('weatherData', JSON.stringify({
        data: weatherData,
        timestamp: Date.now()
      }));
      localStorage.setItem('lastWeatherLocation', location);

      console.log('✅ Weather data successfully fetched and cached');
      return weatherData;

    } catch (error) {
      console.error('❌ Weather fetch error:', error);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDefaultWeather = async (): Promise<WeatherData | null> => {
    if (lastLocation) {
      return await fetchWeather(lastLocation, false);
    }
    return null;
  };

  const clearWeather = () => {
    setWeatherData(null);
    localStorage.removeItem('weatherData');
  };

  return {
    weatherData,
    isLoading,
    lastLocation,
    locationKeywords,
    fetchWeather,
    fetchDefaultWeather,
    clearWeather,
    saveLocationKeyword
  };
};

// Parse the Open-Meteo API response into our WeatherData format
const parseWeatherData = (apiData: any, locationName: string, showComfort: boolean): WeatherData => {
  const current = apiData.current;
  const hourly = apiData.hourly;
  
  // Get current weather data
  const temperature = Math.round(current.temperature_2m || 20);
  const humidity = current.relative_humidity_2m || 60;
  const windSpeed = Math.round(current.wind_speed_10m || 10);
  const windDirection = getWindDirection(current.wind_direction_10m || 0);
  const weatherCode = current.weather_code || 0;
  
  // Calculate feels like temperature (heat index approximation)
  const feelsLike = calculateFeelsLike(temperature, humidity);
  
  // Get precipitation probability from hourly data (next 6 hours)
  const now = new Date();
  const currentHour = now.getHours();
  
  let rainChance = 0;
  let hasPrecipitation = false;
  
  if (hourly.precipitation_probability && hourly.precipitation_probability.length > currentHour) {
    // Get next 6 hours of precipitation probability
    const nextHoursRain = hourly.precipitation_probability.slice(currentHour, currentHour + 6);
    if (nextHoursRain.length > 0) {
      rainChance = Math.round(nextHoursRain.reduce((a: number, b: number) => a + (b || 0), 0) / nextHoursRain.length);
    }
  }
  
  // Check for actual precipitation in next 6 hours
  if (hourly.precipitation && hourly.precipitation.length > currentHour) {
    const nextHoursPrecip = hourly.precipitation.slice(currentHour, currentHour + 6);
    hasPrecipitation = nextHoursPrecip.some((precip: number) => (precip || 0) > 0.1);
    if (hasPrecipitation && rainChance < 40) {
      rainChance = Math.max(rainChance, 50); // Boost rain chance if actual precipitation expected
    }
  }
  
  // Determine weather condition based on weather code and other factors
  const condition = getWeatherCondition(weatherCode, temperature, humidity, rainChance, windSpeed, hasPrecipitation);
  const icon = getWeatherIcon(weatherCode, condition, temperature, rainChance);
  
  // Generate comfort data if requested
  let comfort = '';
  let comfortIcon = '';
  let suggestion = '';
  
  if (showComfort) {
    const comfortData = generateComfortData(temperature, rainChance, windSpeed, humidity);
    comfort = comfortData.comfort;
    comfortIcon = comfortData.comfortIcon;
    suggestion = comfortData.suggestion;
  }

  return {
    location: locationName,
    temperature,
    feelsLike,
    condition,
    rainChance,
    windSpeed,
    windDirection,
    icon,
    suggestion,
    comfort,
    comfortIcon
  };
};

// Calculate feels-like temperature using heat index formula
const calculateFeelsLike = (temp: number, humidity: number): number => {
  if (temp < 27) {
    // For cooler temperatures, simple adjustment based on humidity
    return Math.round(temp + (humidity > 70 ? 2 : humidity < 30 ? -2 : 0));
  }
  
  // Heat index formula for warmer temperatures
  const T = temp;
  const RH = humidity;
  
  let HI = 0.5 * (T + 61.0 + ((T - 68.0) * 1.2) + (RH * 0.094));
  
  if (HI >= 80) {
    HI = -42.379 + 2.04901523 * T + 10.14333127 * RH - 0.22475541 * T * RH 
         - 0.00683783 * T * T - 0.05481717 * RH * RH + 0.00122874 * T * T * RH 
         + 0.00085282 * T * RH * RH - 0.00000199 * T * T * RH * RH;
  }
  
  return Math.round(HI);
};

// Convert wind direction degrees to compass direction
const getWindDirection = (degrees: number): string => {
  const directions = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
};

// Determine weather condition based on WMO weather codes and other factors
const getWeatherCondition = (weatherCode: number, temp: number, humidity: number, rainChance: number, windSpeed: number, hasPrecipitation: boolean): string => {
  // WMO Weather interpretation codes
  if (weatherCode >= 95) return 'Thunderstorm';
  if (weatherCode >= 80) return 'Heavy rain showers';
  if (weatherCode >= 61) return 'Rainy';
  if (weatherCode >= 51) return 'Light rain';
  if (weatherCode >= 45) return 'Foggy';
  if (weatherCode >= 3) return 'Overcast';
  if (weatherCode >= 2) return 'Partly cloudy';
  if (weatherCode >= 1) return 'Mainly clear';
  if (weatherCode === 0) {
    // Clear sky - determine based on temperature
    if (temp > 30) return 'Hot and sunny';
    if (temp > 25) return 'Warm and sunny';
    if (temp > 20) return 'Pleasant and clear';
    if (temp > 15) return 'Cool and clear';
    if (temp > 10) return 'Chilly but clear';
    return 'Cold but clear';
  }
  
  // Fallback based on precipitation and other factors
  if (hasPrecipitation || rainChance > 80) return 'Heavy rain expected';
  if (rainChance > 70) return 'Rainy';
  if (rainChance > 50) return 'Rain likely';
  if (rainChance > 30) return 'Light rain possible';
  if (rainChance > 15) return 'Chance of showers';
  
  if (windSpeed > 25) {
    if (temp > 25) return 'Hot and windy';
    if (temp > 15) return 'Windy';
    return 'Cold and windy';
  }
  
  if (humidity > 85) {
    if (temp > 25) return 'Hot and humid';
    return 'Humid conditions';
  }
  
  if (temp > 30) return 'Hot';
  if (temp > 25) return 'Warm';
  if (temp > 20) return 'Pleasant';
  if (temp > 15) return 'Cool';
  if (temp > 10) return 'Chilly';
  if (temp > 5) return 'Cold';
  return 'Very cold';
};

// Get appropriate weather icon based on weather code and conditions
const getWeatherIcon = (weatherCode: number, condition: string, temp: number, rainChance: number): string => {
  // WMO Weather interpretation codes
  if (weatherCode >= 95) return '⛈️';
  if (weatherCode >= 80) return '🌧️';
  if (weatherCode >= 61) return '🌧️';
  if (weatherCode >= 51) return '🌦️';
  if (weatherCode >= 45) return '🌫️';
  if (weatherCode >= 3) return '☁️';
  if (weatherCode >= 2) return '⛅';
  if (weatherCode >= 1) return '🌤️';
  if (weatherCode === 0) {
    if (temp > 30) return '🌞';
    if (temp > 20) return '☀️';
    return '🌤️';
  }
  
  // Fallback based on conditions
  if (condition.includes('Thunderstorm')) return '⛈️';
  if (condition.includes('Heavy rain') || condition.includes('Rainy')) return '🌧️';
  if (condition.includes('Rain likely')) return '🌦️';
  if (rainChance > 40) return '🌦️';
  if (rainChance > 15) return '🌤️';
  if (condition.includes('windy')) return '💨';
  if (condition.includes('humid') || condition.includes('Foggy')) return '🌫️';
  if (temp > 30) return '🌞';
  if (temp > 20) return '☀️';
  if (temp > 10) return '⛅';
  return '☁️';
};

const generateComfortData = (temperature: number, rainChance: number, windSpeed: number, humidity: number) => {
  let comfort = '';
  let comfortIcon = '';
  let suggestion = '';

  if (temperature < 10) {
    comfort = 'Very cold — heavy winter clothing required';
    comfortIcon = '🥶';
    suggestion = 'Wear heavy jackets, gloves, and warm layers. Hot beverages recommended.';
  } else if (temperature < 15) {
    comfort = 'Cold — bundle up to stay comfortable';
    comfortIcon = '🧥';
    suggestion = 'Warm layers, jacket, and closed shoes would be perfect today.';
  } else if (temperature < 20) {
    comfort = 'Cool — light jacket recommended';
    comfortIcon = '🧥';
    suggestion = 'Light jacket or sweater with comfortable clothes.';
  } else if (temperature < 25) {
    comfort = 'Pleasant — ideal weather for outdoor activities';
    comfortIcon = '😊';
    suggestion = 'Perfect weather! Light layers and comfortable clothes are recommended.';
  } else if (temperature < 30) {
    comfort = 'Warm — comfortable with light clothing';
    comfortIcon = '😌';
    suggestion = 'Light cotton clothes and stay hydrated. Great for outdoor activities.';
  } else if (temperature < 35) {
    comfort = 'Hot — stay hydrated and seek shade';
    comfortIcon = '🌡️';
    suggestion = 'Light cotton clothes, sunscreen, and plenty of water. Avoid midday sun.';
  } else if (temperature < 40) {
    comfort = 'Very hot — take precautions to stay cool';
    comfortIcon = '🥵';
    suggestion = 'Stay indoors during peak hours, wear light colors, and drink lots of water.';
  } else {
    comfort = 'Extremely hot — avoid outdoor activities';
    comfortIcon = '🔥';
    suggestion = 'Stay indoors with AC/cooling. If going out, use umbrella and drink water frequently.';
  }

  // Add wind and humidity considerations
  if (windSpeed > 25) {
    suggestion = 'Windy conditions - secure loose items. ' + suggestion;
  }
  
  if (humidity > 80) {
    suggestion = 'High humidity - expect muggy conditions. ' + suggestion;
  }

  if (rainChance > 70) {
    suggestion = 'Don\'t forget your umbrella! ' + suggestion;
  } else if (rainChance > 40) {
    suggestion = 'Keep an umbrella handy. ' + suggestion;
  }

  return { comfort, comfortIcon, suggestion };
};

// Fallback mock weather generator
const generateMockWeather = (location: string, showComfort: boolean = true): WeatherData => {
  const currentMonth = new Date().getMonth();
  const isWinter = currentMonth >= 11 || currentMonth <= 2;
  const isSummer = currentMonth >= 4 && currentMonth <= 8;
  
  let baseTemp = 25;
  let conditions = [
    { condition: 'Partly cloudy', icon: '⛅', tempRange: [22, 28] },
    { condition: 'Mostly sunny', icon: '☀️', tempRange: [25, 32] },
    { condition: 'Cloudy', icon: '☁️', tempRange: [20, 26] }
  ];
  
  const selectedCondition = conditions[Math.floor(Math.random() * conditions.length)];
  const tempRange = selectedCondition.tempRange;
  const temperature = Math.round(tempRange[0] + Math.random() * (tempRange[1] - tempRange[0]));
  const feelsLike = temperature + Math.round((Math.random() - 0.5) * 6);
  
  let rainChance = 5;
  if (selectedCondition.condition.includes('rain')) rainChance = 60 + Math.random() * 30;
  else if (selectedCondition.condition.includes('cloudy')) rainChance = 15 + Math.random() * 25;
  else if (selectedCondition.condition.includes('sunny')) rainChance = Math.random() * 15;
  
  const windSpeed = Math.round(8 + Math.random() * 15);
  const directions = ['North', 'South', 'East', 'West', 'Northeast', 'Northwest', 'Southeast', 'Southwest'];
  const windDirection = directions[Math.floor(Math.random() * directions.length)];

  let comfort = '';
  let comfortIcon = '';
  let suggestion = '';

  if (showComfort) {
    const comfortData = generateComfortData(temperature, rainChance, windSpeed, 60);
    comfort = comfortData.comfort;
    comfortIcon = comfortData.comfortIcon;
    suggestion = comfortData.suggestion;
  }

  return {
    location,
    temperature,
    feelsLike,
    condition: selectedCondition.condition,
    rainChance: Math.round(rainChance),
    windSpeed,
    windDirection,
    icon: selectedCondition.icon,
    suggestion,
    comfort,
    comfortIcon
  };
};