import React, { useState, useEffect } from 'react';
import { WandSparklesIcon, BrainCircuitIcon } from './IconComponents';

// Dummy icon for the file upload button
const PaperclipIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
  </svg>
);

const TimerIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);


interface StudyInputProps {
  onGenerate: (goal: string) => void;
  onShowMindMap?: (goal: string) => void;
  isLoading: boolean;
}

const StudyInput: React.FC<StudyInputProps> = ({ onGenerate, onShowMindMap, isLoading }) => {
  const [goal, setGoal] = useState<string>('');
  const [files, setFiles] = useState<File[]>([]);
  
  // Timer state
  const [timerMinutes, setTimerMinutes] = useState<number>(25);
  const [timeRemaining, setTimeRemaining] = useState<number>(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
    } else if (timeRemaining === 0 && isTimerRunning) {
        setIsTimerRunning(false);
        if (Notification.permission === 'granted') {
            new Notification("Time for a quick Break");
        }
        // Reset to original time
        setTimeRemaining(timerMinutes * 60);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timeRemaining, timerMinutes]);

  const handleTimerMinutesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMinutes = parseInt(e.target.value, 10);
    if (!isNaN(newMinutes) && newMinutes > 0) {
        setTimerMinutes(newMinutes);
        if(!isTimerRunning) {
            setTimeRemaining(newMinutes * 60);
        }
    }
  };

  const handleStartPause = () => {
    setIsTimerRunning(prev => !prev);
  };
  
  const handleReset = () => {
    setIsTimerRunning(false);
    setTimeRemaining(timerMinutes * 60);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (goal.trim() && !isLoading) {
      onGenerate(goal);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800/50 rounded-xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
      <form onSubmit={handleSubmit}>
        <label htmlFor="study-goal" className="block text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
          What's your learning objective?
        </label>
        <textarea
          id="study-goal"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="e.g., 'Master React Hooks in one week' or 'Prepare for my Calculus II final in 10 days'"
          className="w-full h-28 p-3 bg-slate-50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-200 resize-none placeholder-slate-400 dark:placeholder-slate-500 text-slate-800 dark:text-slate-200"
          disabled={isLoading}
        />

        <div className="mt-4">
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-400">
            Upload supplementary materials (optional)
          </label>
          <div className="mt-2 flex items-center gap-4">
            <input
              id="file-upload"
              type="file"
              multiple
              className="hidden"
              onChange={handleFileChange}
              disabled={isLoading}
            />
            <label
              htmlFor="file-upload"
              className={`flex items-center gap-2 cursor-pointer bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium py-2 px-4 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600 transition duration-200 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <PaperclipIcon className="w-4 h-4" />
              <span>Attach Files</span>
            </label>
          </div>
          {files.length > 0 && (
            <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-md border border-slate-200 dark:border-slate-700">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Selected files:</p>
              <ul className="mt-1 list-disc list-inside text-sm text-slate-500 dark:text-slate-400 space-y-1">
                {files.map((file, index) => (
                  <li key={index} className="truncate">
                    {file.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="submit"
            disabled={isLoading || !goal.trim()}
            className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white font-semibold py-3 px-6 rounded-md hover:bg-indigo-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition duration-200"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                <span>Generating...</span>
              </>
            ) : (
              <>
                <WandSparklesIcon className="w-5 h-5" />
                <span>Create Plan</span>
              </>
            )}
          </button>
          
          {onShowMindMap && (
            <button
              type="button"
              onClick={() => onShowMindMap(goal)}
              disabled={isLoading || !goal.trim()}
              className="flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold py-3 px-6 rounded-md hover:bg-emerald-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition duration-200"
              title="Generate an interactive mind map to visualize the entire concept and its relationships"
            >
              <BrainCircuitIcon className="w-5 h-5" />
              <span className="hidden sm:inline">Mind Map</span>
            </button>
          )}
        </div>
        
        {/* Feature hint */}
        <div className="mt-3 text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            💡 <strong>Create Plan</strong> for a detailed study schedule • <strong>Mind Map</strong> for a visual concept overview
          </p>
        </div>
      </form>

      {/* --- STUDY BREAK TIMER --- */}
      <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
            <TimerIcon className="w-5 h-5" />
            Study Break Timer
          </h3>
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-50 dark:bg-slate-900/80 rounded-lg">
              <div className="flex-grow text-center sm:text-left">
                  <div className="text-4xl font-bold font-mono text-slate-800 dark:text-slate-100 tabular-nums">
                      {formatTime(timeRemaining)}
                  </div>
              </div>
              <div className="flex-shrink-0 flex items-center gap-2">
                  <input 
                      type="number" 
                      value={timerMinutes}
                      onChange={handleTimerMinutesChange}
                      className="w-20 p-2 text-center bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-indigo-500"
                      disabled={isTimerRunning}
                      aria-label="Timer duration in minutes"
                  />
                  <span className="text-slate-500 dark:text-slate-400">min</span>
              </div>
              <div className="flex items-center gap-2">
                  <button onClick={handleStartPause} className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-md transition">
                      {isTimerRunning ? 'Pause' : 'Start'}
                  </button>
                  <button onClick={handleReset} className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-md transition" disabled={isTimerRunning && timeRemaining === timerMinutes * 60}>
                      Reset
                  </button>
              </div>
          </div>
      </div>
    </div>
  );
};

export default StudyInput;


