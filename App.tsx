import React, { useEffect } from 'react';
import { Calendar as CalendarIcon, Clock, User } from 'lucide-react';
import { LiveClock } from './components/LiveClock';
import { TaskForm } from './components/TaskForm';
import { Calendar } from './components/Calendar';
import { StatsBanner } from './components/StatsBanner';
import { UndoneBanner } from './components/UndoneBanner';
import { DurationAdjustBanner } from './components/DurationAdjustBanner';
import { EmptySlotsBanner } from './components/EmptySlotsBanner';
import { AIChatBox } from './components/AIChatBox';
import { SmartSchedulerChat } from './components/SmartSchedulerChat';
import { BirthdayBanner } from './components/BirthdayBanner';
import { useTasks } from './hooks/useTasks';
import { useBirthdays } from './hooks/useBirthdays';
import { useWeather } from './hooks/useWeather';
import { useChallenge } from './hooks/useChallenge';
import { useGoals } from './hooks/useGoals';
import { requestNotificationPermission } from './utils/notifications';
import { getCurrentDateTime } from './utils/dateTime';
import { WeatherBanner } from './components/WeatherBanner';
import { FloatingIcons } from './components/FloatingIcons';

function App() {
  const { tasks, addTask, updateTask, deleteTask, adjustAllTaskDurations } = useTasks();
  const { birthdays, addBirthday, deleteBirthday, getTodaysBirthdays, getTomorrowsBirthdays } = useBirthdays();
  const { weatherData, fetchWeather, fetchDefaultWeather, clearWeather, saveLocationKeyword } = useWeather();
  const { challenge, canCompleteToday, createChallenge, completeDay, restartChallenge, deleteChallenge } = useChallenge();
  const { goals, addGoal, deleteGoal, calculateTimeLeft } = useGoals();

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  useEffect(() => {
    // Load default weather on app start if no current weather data
    if (!weatherData) {
      fetchDefaultWeather();
    }
  }, []);

  const currentDateTime = getCurrentDateTime();
  const todaysBirthdays = getTodaysBirthdays();
  const tomorrowsBirthdays = getTomorrowsBirthdays();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-lg">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Personal Assistant</h1>
                <p className="text-sm text-gray-500">Task & Schedule Manager</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <CalendarIcon className="w-4 h-4" />
                <span>{currentDateTime.date}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{currentDateTime.time}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Live Clock */}
        <LiveClock />

        {/* Weather Banner */}
        {weatherData && (
          <WeatherBanner 
            weatherData={weatherData}
            onClose={clearWeather}
          />
        )}

        {/* Birthday Banner */}
        <BirthdayBanner 
          todaysBirthdays={todaysBirthdays}
          tomorrowsBirthdays={tomorrowsBirthdays}
        />

        {/* Task Form */}
        <TaskForm onAddTask={addTask} />

        {/* Stats Banner */}
        <StatsBanner tasks={tasks} />

        {/* Duration Adjustment Banner */}
        <DurationAdjustBanner onAdjustDurations={adjustAllTaskDurations} />

        {/* Undone Tasks Banner */}
        <UndoneBanner tasks={tasks} onUpdateTask={updateTask} />

        {/* Calendar */}
        <Calendar 
          tasks={tasks} 
          onUpdateTask={updateTask} 
          onDeleteTask={deleteTask} 
        />

        {/* Empty Slots Banner */}
        <EmptySlotsBanner tasks={tasks} />

        {/* AI Chat Box */}
        <AIChatBox
          tasks={tasks}
          birthdays={birthdays}
          onFetchWeather={fetchWeather}
          onSaveLocationKeyword={saveLocationKeyword}
          onAddBirthday={addBirthday}
          onDeleteBirthday={deleteBirthday}
          onAddTask={addTask}
          onUpdateTask={updateTask}
          onDeleteTask={deleteTask}
          onAdjustDurations={adjustAllTaskDurations}
        />

        {/* Smart Scheduler Chat */}
        <SmartSchedulerChat
          tasks={tasks}
          onAddTask={addTask}
        />

        {/* Floating Icons */}
        <FloatingIcons
          challenge={challenge}
          goals={goals}
          onCreateChallenge={createChallenge}
          onCompleteDay={completeDay}
          onRestartChallenge={restartChallenge}
          onDeleteChallenge={deleteChallenge}
          canCompleteToday={canCompleteToday}
          onAddGoal={addGoal}
          onDeleteGoal={deleteGoal}
          calculateTimeLeft={calculateTimeLeft}
        />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-gray-500">
            <p>Personal Task Management System - Stay organized, stay productive</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;