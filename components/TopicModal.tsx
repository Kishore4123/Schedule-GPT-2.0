import React, { useState, useEffect } from 'react';
import { XIcon, BookOpenIcon, BrainCircuitIcon, ChevronLeftIcon, ChevronRightIcon } from './IconComponents';
import { generateTopicContent, generateFlashcards } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

interface TopicContent {
  content: string;
  keyPoints: string[];
}

interface Flashcard {
  front: string;
  back: string;
}

interface TopicModalProps {
  topic: string;
  isOpen: boolean;
  onClose: () => void;
}

const TopicModal: React.FC<TopicModalProps> = ({ topic, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'content' | 'flashcards'>('content');
  const [topicContent, setTopicContent] = useState<TopicContent | null>(null);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);
  const [loadingFlashcards, setLoadingFlashcards] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && topic) {
      loadTopicContent();
    }
  }, [isOpen, topic]);

  const loadTopicContent = async () => {
    setLoadingContent(true);
    setError(null);
    try {
      const content = await generateTopicContent(topic);
      setTopicContent(content);
    } catch (error) {
      console.error('Failed to load topic content:', error);
      setError('Failed to load topic content. Please try again.');
    } finally {
      setLoadingContent(false);
    }
  };

  const loadFlashcards = async () => {
    if (flashcards.length > 0) return; // Don't reload if already loaded
    
    setLoadingFlashcards(true);
    setError(null);
    try {
      const cards = await generateFlashcards(topic);
      setFlashcards(cards);
    } catch (error) {
      console.error('Failed to load flashcards:', error);
      setError('Failed to load flashcards. Please try again.');
    } finally {
      setLoadingFlashcards(false);
    }
  };

  const handleTabChange = (tab: 'content' | 'flashcards') => {
    setActiveTab(tab);
    if (tab === 'flashcards' && flashcards.length === 0) {
      loadFlashcards();
    }
  };

  const nextCard = () => {
    setCurrentCardIndex((prev) => (prev + 1) % flashcards.length);
    setIsCardFlipped(false);
  };

  const prevCard = () => {
    setCurrentCardIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
    setIsCardFlipped(false);
  };

  const flipCard = () => {
    setIsCardFlipped(!isCardFlipped);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white truncate pr-4">
            {topic}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            aria-label="Close modal"
          >
            <XIcon className="w-6 h-6 text-slate-500 dark:text-slate-400" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-700">
          <button
            onClick={() => handleTabChange('content')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'content'
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 border-b-2 border-indigo-600 dark:border-indigo-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <BookOpenIcon className="w-5 h-5" />
            Content
          </button>
          <button
            onClick={() => handleTabChange('flashcards')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'flashcards'
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 border-b-2 border-indigo-600 dark:border-indigo-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <BrainCircuitIcon className="w-5 h-5" />
            Flashcards
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {error && (
            <div className="mb-4 p-4 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg">
              {error}
            </div>
          )}

          {activeTab === 'content' && (
            <div>
              {loadingContent ? (
                <div className="flex items-center justify-center py-12">
                  <LoadingSpinner />
                </div>
              ) : topicContent ? (
                <div className="space-y-6">
                  <div className="prose dark:prose-invert max-w-none">
                    <div className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {topicContent.content}
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">
                      Key Points to Remember
                    </h3>
                    <ul className="space-y-2">
                      {topicContent.keyPoints.map((point, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <span className="text-indigo-500 dark:text-indigo-400 mt-1">•</span>
                          <span className="text-slate-700 dark:text-slate-300">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {activeTab === 'flashcards' && (
            <div>
              {loadingFlashcards ? (
                <div className="flex items-center justify-center py-12">
                  <LoadingSpinner />
                </div>
              ) : flashcards.length > 0 ? (
                <div className="space-y-6">
                  {/* Flashcard Counter */}
                  <div className="text-center text-sm text-slate-500 dark:text-slate-400">
                    Card {currentCardIndex + 1} of {flashcards.length}
                  </div>

                  {/* Flashcard */}
                  <div className="relative mx-auto max-w-md">
                    <div
                      className={`relative w-full h-64 cursor-pointer transform-style-preserve-3d transition-transform duration-500 ${
                        isCardFlipped ? 'rotate-y-180' : ''
                      }`}
                      onClick={flipCard}
                    >
                      {/* Front */}
                      <div className="absolute inset-0 w-full h-full backface-hidden bg-indigo-500 dark:bg-indigo-600 rounded-xl shadow-lg flex items-center justify-center p-6">
                        <div className="text-center text-white">
                          <div className="text-sm font-medium mb-2 opacity-80">Front</div>
                          <div className="text-lg font-semibold">{flashcards[currentCardIndex]?.front}</div>
                        </div>
                      </div>

                      {/* Back */}
                      <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-emerald-500 dark:bg-emerald-600 rounded-xl shadow-lg flex items-center justify-center p-6">
                        <div className="text-center text-white">
                          <div className="text-sm font-medium mb-2 opacity-80">Back</div>
                          <div className="text-lg font-semibold">{flashcards[currentCardIndex]?.back}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Navigation */}
                  <div className="flex items-center justify-center gap-4">
                    <button
                      onClick={prevCard}
                      className="p-2 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                      disabled={flashcards.length <= 1}
                    >
                      <ChevronLeftIcon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                    </button>

                    <button
                      onClick={flipCard}
                      className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors"
                    >
                      Flip Card
                    </button>

                    <button
                      onClick={nextCard}
                      className="p-2 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                      disabled={flashcards.length <= 1}
                    >
                      <ChevronRightIcon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                    </button>
                  </div>

                  {/* Instructions */}
                  <div className="text-center text-sm text-slate-500 dark:text-slate-400">
                    Click the card to flip it, or use the navigation buttons
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .transform-style-preserve-3d {
          transform-style: preserve-3d;
        }
        .backface-hidden {
          backface-visibility: hidden;
        }
        .rotate-y-180 {
          transform: rotateY(180deg);
        }
      `}</style>
    </div>
  );
};

export default TopicModal;