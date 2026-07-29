import React, { useState, useRef } from 'react';
import './App.css';

export default function App() {
  const [inputtext, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [studyData, setStudyData] = useState(null);

  // Active UI View: 'flashcards' | 'quiz'
  const [activeTab, setActiveTab] = useState('flashcards');

  // Flashcard State
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);
  const [score, setScore] = useState(0);

  // Ref to track latest request to prevent race conditions (stale response handling)
  const latestRequestId = useRef(0);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!inputtext.trim()) return;

    const requestId = ++latestRequestId.current;
    setLoading(true);
    setError(null);
    setStudyData(null);
    setSubmittedQuiz(false);
    setSelectedAnswers({});
    setCurrentCardIndex(0);
    setIsFlipped(false);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: inputtext })
      });

      const data = await response.json();

      // Guard against race conditions: ignore if a newer request was dispatched
      if (requestId !== latestRequestId.current) return;

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch structured content from server.');
      }

      // Validate JSON structure shape
      if (!data.flashcards || !Array.isArray(data.flashcards) || !data.quiz || !Array.isArray(data.quiz)) {
        throw new Error('Model returned unexpected data structure shape.');
      }

      setStudyData(data);
    } catch (err) {
      if (requestId === latestRequestId.current) {
        setError(err.message || 'An unexpected error occurred. Please try again.');
      }
    } finally {
      if (requestId === latestRequestId.current) {
        setLoading(false);
      }
    }
  };

  const handleOptionSelect = (questionId, optionIndex) => {
    if (submittedQuiz) return;
    setSelectedAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleQuizSubmit = () => {
    if (!studyData || !studyData.quiz) return;
    let correctCount = 0;
    studyData.quiz.forEach(q => {
      if (selectedAnswers[q.id] === q.correctAnswer) {
        correctCount++;
      }
    });
    setScore(correctCount);
    setSubmittedQuiz(true);
  };

  const retryFailedOnlyWrongAnswers = () => {
    if (!studyData) return;
    const wrongQuizItems = studyData.quiz.filter(q => selectedAnswers[q.id] !== q.correctAnswer);
    if (wrongQuizItems.length === 0) {
      alert("No wrong answers to re-test! Great job!");
      return;
    }
    setStudyData(prev => ({ ...prev, quiz: wrongQuizItems }));
    setSelectedAnswers({});
    setSubmittedQuiz(false);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🧠 AI Study Assistant</h1>
        <p>Transform raw study notes into interactive flashcards and quizzes instantly.</p>
      </header>

      {/* Input Section */}
      <section className="input-section">
        <form onSubmit={handleGenerate}>
          <textarea
            rows="4"
            placeholder="Paste your study notes, lecture summary, or topic description here..."
            value={inputtext}
            onChange={(e) => setInputText(e.target.value)}
            disabled={loading}
          />
          <div className="button-row">
            <button type="submit" className="primary-btn" disabled={loading || !inputtext.trim()}>
              {loading ? 'Generating Study Material...' : 'Generate Assistant Tools'}
            </button>
          </div>
        </form>
      </section>

      {/* Loading State */}
      {loading && (
        <div className="status-box loading">
          <div className="spinner"></div>
          <p>Analyzing text and constructing interactive learning components...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="status-box error">
          <h3>⚠️ Generation Error</h3>
          <p>{error}</p>
          <button className="secondary-btn" onClick={handleGenerate}>Retry Request</button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && !studyData && (
        <div className="status-box empty">
          <p>No study modules loaded yet. Enter your notes above and click generate to begin!</p>
        </div>
      )}

      {/* Success / Interactive Content View */}
      {!loading && studyData && (
        <div className="dashboard-container">
          <div className="tab-navigation">
            <button
              className={`tab-btn ${activeTab === 'flashcards' ? 'active' : ''}`}
              onClick={() => setActiveTab('flashcards')}
            >
              📚 Flashcards ({studyData.flashcards?.length || 0})
            </button>
            <button
              className={`tab-btn ${activeTab === 'quiz' ? 'active' : ''}`}
              onClick={() => setActiveTab('quiz')}
            >
              ✍️ Practice Quiz ({studyData.quiz?.length || 0})
            </button>
          </div>

          {/* Flashcards View */}
          {activeTab === 'flashcards' && studyData.flashcards?.length > 0 && (
            <div className="flashcards-wrapper">
              <div
                className={`flashcard ${isFlipped ? 'flipped' : ''}`}
                onClick={() => setIsFlipped(!isFlipped)}
              >
                <div className="card-face card-front">
                  <span className="card-badge">Question {currentCardIndex + 1} of {studyData.flashcards.length}</span>
                  <h3>{studyData.flashcards[currentCardIndex].question}</h3>
                  <span className="flip-hint">Click card to reveal answer 🔄</span>
                </div>
                <div className="card-face card-back">
                  <span className="card-badge">Answer</span>
                  <p>{studyData.flashcards[currentCardIndex].answer}</p>
                  <span className="flip-hint">Click card to flip back 🔄</span>
                </div>
              </div>

              <div className="card-controls">
                <button
                  className="secondary-btn"
                  disabled={currentCardIndex === 0}
                  onClick={() => { setCurrentCardIndex(prev => prev - 1); setIsFlipped(false); }}
                >
                  Previous
                </button>
                <button
                  className="secondary-btn"
                  disabled={currentCardIndex === studyData.flashcards.length - 1}
                  onClick={() => { setCurrentCardIndex(prev => prev + 1); setIsFlipped(false); }}
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {/* Quiz View */}
          {activeTab === 'quiz' && studyData.quiz?.length > 0 && (
            <div className="quiz-wrapper">
              {studyData.quiz.map((q, idx) => (
                <div key={q.id || idx} className="quiz-question-card">
                  <h4>Q{idx + 1}. {q.question}</h4>
                  <div className="options-grid">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = selectedAnswers[q.id] === optIdx;
                      let optionClass = 'option-btn';
                      if (submittedQuiz) {
                        if (optIdx === q.correctAnswer) optionClass += ' correct';
                        else if (isSelected) optionClass += ' incorrect';
                      } else if (isSelected) {
                        optionClass += ' selected';
                      }
                      return (
                        <button
                          key={optIdx}
                          className={optionClass}
                          onClick={() => handleOptionSelect(q.id, optIdx)}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {!submittedQuiz ? (
                <button className="primary-btn submit-quiz-btn" onClick={handleQuizSubmit}>
                  Submit Quiz Answers
                </button>
              ) : (
                <div className="quiz-results-banner">
                  <h3>Score Result: {score} / {studyData.quiz.length}</h3>
                  <div className="result-actions">
                    <button className="primary-btn" onClick={retryFailedOnlyWrongAnswers}>
                      Re-test Wrong Answers
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
