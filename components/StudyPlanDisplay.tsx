import React, { useState } from 'react';
import type { StudyDay } from '../types';
import { BookOpenIcon, CoffeeIcon, CalendarDaysIcon, CheckCircleIcon, BrainCircuitIcon } from './IconComponents';
import { generateTestQuestions } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';
import TopicModal from './TopicModal';

interface Question {
  question: string;
  answer: string;
}

interface StudyPlanDisplayProps {
  plan: StudyDay[];
  onToggleCompletion: (index: number) => void;
  studyGoal?: string;
  onShowMindMap?: (concept: string) => void;
}

const StudyPlanDisplay: React.FC<StudyPlanDisplayProps> = ({ plan, onToggleCompletion, studyGoal, onShowMindMap }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState<number | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);

  if (!plan || plan.length === 0) return null;

  const handleGenerateTest = async (topic: string, index: number) => {
    if (activeIndex === index) {
      setActiveIndex(null);
      setQuestions([]);
      setShowAnswer(null);
      return;
    }
    setLoadingQuestions(true);
    setActiveIndex(index);
    setShowAnswer(null);
    try {
      const generatedQuestions = await generateTestQuestions(topic);
      setQuestions(generatedQuestions);
    } catch (error) {
      console.error("Failed to generate test questions", error);
      // Optionally, show an error message to the user
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleShowAnswer = (index: number) => {
    setShowAnswer(showAnswer === index ? null : index);
  };

  const handleTopicClick = (topic: string) => {
    setSelectedTopic(topic);
    setIsTopicModalOpen(true);
  };

  const closeTopicModal = () => {
    setIsTopicModalOpen(false);
    setSelectedTopic(null);
  };

  return (
    <div className="bg-white dark:bg-slate-800/50 rounded-xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
          <CalendarDaysIcon className="w-7 h-7 text-indigo-500 dark:text-indigo-400" />
          Your Personalized Study Plan
        </h2>
        {onShowMindMap && studyGoal && (
          <button
            onClick={() => onShowMindMap(studyGoal)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors duration-200 text-sm font-medium"
            title="View concept mind map"
          >
            <BrainCircuitIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Mind Map</span>
          </button>
        )}
      </div>
      <div className="relative border-l-2 border-slate-300 dark:border-slate-600 ml-4 pl-8 space-y-8">
        {plan.map((item, index) => (
          <div key={index} className="relative">
            <div className="absolute -left-[3.2rem] top-1 h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center">
              {item.isBreak ? (
                <CoffeeIcon className="w-5 h-5 text-teal-500 dark:text-teal-400" />
              ) : item.completed ? (
                <CheckCircleIcon className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
              ) : (
                <BookOpenIcon className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
              )}
            </div>
            <div className={`p-4 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors duration-200 ${item.completed ? 'bg-slate-100/50 dark:bg-slate-800/50' : 'bg-slate-100 dark:bg-slate-800'}`}>
              <div className="flex justify-between items-start gap-4">
                  <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Day {item.day} &bull; {item.duration}</p>
                      <h3 
                        className={`text-lg font-semibold mt-1 cursor-pointer transition-colors duration-200 ${
                          item.isBreak 
                            ? 'text-teal-500 dark:text-teal-400' 
                            : 'text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400'
                        } ${
                          item.completed ? 'line-through text-slate-500 dark:text-slate-400' : ''
                        }`}
                        onClick={() => !item.isBreak && handleTopicClick(item.topic)}
                        title={!item.isBreak ? 'Click to explore this topic in detail' : undefined}
                      >
                          {item.topic}
                      </h3>
                  </div>
                  {!item.isBreak && (
                    <div className="flex items-center flex-shrink-0 pt-1">
                       <input
                          type="checkbox"
                          checked={!!item.completed}
                          onChange={() => onToggleCompletion(index)}
                          className="w-5 h-5 rounded bg-slate-200 dark:bg-slate-700 border-slate-400 dark:border-slate-500 text-indigo-500 focus:ring-indigo-600 cursor-pointer"
                          aria-label={`Mark '${item.topic}' as complete`}
                       />
                    </div>
                  )}
              </div>
              <p className={`mt-2 text-slate-600 dark:text-slate-300 transition-colors duration-200 ${item.completed ? 'text-slate-400 dark:text-slate-500' : ''}`}>
                {item.details}
                {!item.isBreak && (
                  <span className="block mt-1 text-xs text-indigo-500 dark:text-indigo-400 opacity-75">
                    💡 Click topic above for detailed content & flashcards
                  </span>
                )}
              </p>
              {!item.isBreak && (
                <div className="mt-4">
                  <div>
                         <iframe
                          src="https://calendar.google.com/calendar/embed?src=your_public_calendar_id%40group.calendar.google.com&ctz=America%2FNew_York"
                          style={{ border: 0 }}
                          width="180"
                          height="160"
                          frameBorder="0"
                          scrolling="no"
                          ></iframe>
                         </div>
                  <button
                    onClick={() => handleGenerateTest(item.topic, index)}
                    className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    {activeIndex === index ? 'Hide Test' : 'Test Yourself'}
                  </button>
                  {activeIndex === index && (
                    <div className="mt-4">
                      {loadingQuestions ? (
                        <div className="flex items-center gap-2">
                          <LoadingSpinner />
                          <p>Generating questions...</p>
                        </div>
                      ) : (
                        <ul className="space-y-4 list-decimal list-inside">
                          {questions.map((q, i) => (
                            <li key={i} className="text-slate-700 dark:text-slate-300">
                              {q.question}
                              <button
                                onClick={() => handleShowAnswer(i)}
                                className="ml-4 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                              >
                                {showAnswer === i ? 'Hide Answer' : 'Show Answer'}
                              </button>
                              {showAnswer === i && (
                                <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400 pl-4">
                                  <strong>Answer:</strong> {q.answer}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {/* Topic Modal */}
      <TopicModal
        topic={selectedTopic || ''}
        isOpen={isTopicModalOpen}
        onClose={closeTopicModal}
      />
    </div>
  );
};

export default StudyPlanDisplay;