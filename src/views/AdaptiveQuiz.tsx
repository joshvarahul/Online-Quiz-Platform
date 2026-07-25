import React, { useState, useEffect, useRef } from 'react';
import {
  Cpu,
  Clock,
  Sparkles,
  HelpCircle,
  Award,
  ArrowRight
} from 'lucide-react';
import type { Question } from '../types';
import { localDb } from '../lib/supabase';

export const AdaptiveQuiz: React.FC = () => {
  const questionBank = localDb.getQuestions();
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  
  // Game states
  const [score, setScore] = useState(0);
  const [consecutiveCorrect, setConsecutiveCorrect] = useState(0);
  const [consecutiveIncorrect, setConsecutiveIncorrect] = useState(0);
  const [currentDifficulty, setCurrentDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [history, setHistory] = useState<{ questionId: string; isCorrect: boolean; speed: number }[]>([]);
  const [questionCount, setQuestionCount] = useState(0);
  const [maxQuestions, setMaxQuestions] = useState(10);
  const [quizFinished, setQuizFinished] = useState(false);

  // Practice specific configs
  const queryParams = new URLSearchParams(window.location.search);
  const urlTopic = queryParams.get('topic') || 'All';
  const urlLevel = queryParams.get('level') || 'medium';
  const urlMode = queryParams.get('mode') || 'practice'; // default to practice when routed from links

  const [practiceMode, setPracticeMode] = useState<'adaptive' | 'practice'>(urlMode as any);
  const [selectedTopic, setSelectedTopic] = useState<string>(urlTopic);
  const [selectedLevel, setSelectedLevel] = useState<'easy' | 'medium' | 'hard'>(urlLevel as any);
  const [practiceQuestions, setPracticeQuestions] = useState<Question[]>([]);

  // Current question states
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]); // for MSQ
  const [textAnswer, setTextAnswer] = useState<string>(''); // for FIB / coding
  const [showExplanation, setShowExplanation] = useState(false);
  const [isAnswered, setIsAnswered] = useState(false);
  const [usedHint, setUsedHint] = useState(false);

  // Timer states
  const [timer, setTimer] = useState(0);
  const timerRef = useRef<any>(null);

  // Auto-start logic if query parameter is active
  useEffect(() => {
    const autostart = queryParams.get('autostart') === 'true';
    if (autostart) {
      // Small timeout to ensure MOCK_QUESTIONS and states are ready
      setTimeout(() => {
        startQuiz();
      }, 100);
    }
  }, []);

  // Load next adaptive or practice question
  const loadNextQuestion = (nextDifficulty: 'easy' | 'medium' | 'hard') => {
    if (practiceMode === 'practice') {
      if (questionCount >= practiceQuestions.length) {
        finishQuiz();
        return;
      }
      const selected = practiceQuestions[questionCount];
      setCurrentQuestion(selected || null);
      setCurrentDifficulty(selected?.difficulty || 'easy');
      setSelectedOption('');
      setSelectedOptions([]);
      setTextAnswer('');
      setIsAnswered(false);
      setShowExplanation(false);
      setUsedHint(false);
      setTimer(0);
      setQuestionCount((c) => c + 1);
      return;
    }

    // Adaptive Mode:
    const answeredIds = history.map((h) => h.questionId);
    let pool = questionBank.filter((q) => q.difficulty === nextDifficulty && !answeredIds.includes(q.id));
    
    if (pool.length === 0) {
      pool = questionBank.filter((q) => !answeredIds.includes(q.id));
    }

    if (pool.length === 0 || questionCount >= maxQuestions) {
      finishQuiz();
      return;
    }

    const selected = pool[Math.floor(Math.random() * pool.length)] || questionBank[0];
    
    setCurrentQuestion(selected);
    setCurrentDifficulty(nextDifficulty);
    setSelectedOption('');
    setSelectedOptions([]);
    setTextAnswer('');
    setIsAnswered(false);
    setShowExplanation(false);
    setUsedHint(false);
    setTimer(0);
    setQuestionCount((c) => c + 1);
  };

  useEffect(() => {
    if (quizStarted && !quizFinished) {
      timerRef.current = setInterval(() => {
        setTimer((t) => t + 1);
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [quizStarted, quizFinished, currentQuestion]);

  const startQuiz = () => {
    setQuizStarted(true);
    setQuizFinished(false);
    setScore(0);
    setConsecutiveCorrect(0);
    setConsecutiveIncorrect(0);
    setHistory([]);
    setQuestionCount(0);

    if (practiceMode === 'practice') {
      let pool = questionBank;
      if (selectedTopic !== 'All') {
        pool = pool.filter(
          (q) =>
            q.tags.some((t: string) => t.toLowerCase().includes(selectedTopic.toLowerCase())) ||
            q.questionText.toLowerCase().includes(selectedTopic.toLowerCase())
        );
      }
      pool = pool.filter((q) => q.difficulty === selectedLevel);

      if (pool.length === 0) {
        pool = questionBank.filter((q) => q.difficulty === selectedLevel);
      }

      const sliced = pool.slice(0, maxQuestions);
      setPracticeQuestions(sliced);
      
      if (sliced.length > 0) {
        setCurrentQuestion(sliced[0]);
        setCurrentDifficulty(selectedLevel);
        setSelectedOption('');
        setSelectedOptions([]);
        setTextAnswer('');
        setIsAnswered(false);
        setShowExplanation(false);
        setUsedHint(false);
        setTimer(0);
        setQuestionCount(1);
      } else {
        alert('No questions found matching criteria.');
        setQuizStarted(false);
      }
    } else {
      loadNextQuestion('medium');
    }
  };

  const handleAnswerSubmit = () => {
    if (!currentQuestion || isAnswered) return;

    let isCorrect = false;

    if (currentQuestion.type === 'mcq' || currentQuestion.type === 'tf') {
      isCorrect = selectedOption === currentQuestion.correctAnswer;
    } else if (currentQuestion.type === 'msq') {
      const correctArr = currentQuestion.correctAnswer as string[];
      isCorrect =
        selectedOptions.length === correctArr.length &&
        selectedOptions.every((opt) => correctArr.includes(opt));
    } else if (currentQuestion.type === 'fib' || currentQuestion.type === 'numerical') {
      isCorrect = textAnswer.trim().toLowerCase() === String(currentQuestion.correctAnswer).toLowerCase();
    } else if (currentQuestion.type === 'coding') {
      isCorrect = textAnswer.includes('return') || textAnswer.length > 30;
    } else {
      isCorrect = true;
    }

    let nextDifficulty = currentDifficulty;
    let newScore = score;
    let newConsecutiveCorrect = consecutiveCorrect;
    let newConsecutiveIncorrect = consecutiveIncorrect;

    if (isCorrect) {
      newScore += currentQuestion.marks;
      newConsecutiveCorrect += 1;
      newConsecutiveIncorrect = 0;
      
      if (practiceMode === 'adaptive' && newConsecutiveCorrect >= 2) {
        if (currentDifficulty === 'easy') nextDifficulty = 'medium';
        else if (currentDifficulty === 'medium') nextDifficulty = 'hard';
        newConsecutiveCorrect = 0;
      }
    } else {
      newConsecutiveIncorrect += 1;
      newConsecutiveCorrect = 0;

      if (practiceMode === 'adaptive' && newConsecutiveIncorrect >= 2) {
        if (currentDifficulty === 'hard') nextDifficulty = 'medium';
        else if (currentDifficulty === 'medium') nextDifficulty = 'easy';
        newConsecutiveIncorrect = 0;
      }
    }

    setScore(newScore);
    setConsecutiveCorrect(newConsecutiveCorrect);
    setConsecutiveIncorrect(newConsecutiveIncorrect);
    setIsAnswered(true);
    setCurrentDifficulty(nextDifficulty);

    const matchHistory = {
      questionId: currentQuestion.id,
      isCorrect,
      speed: timer,
    };
    setHistory((prev) => [...prev, matchHistory]);
  };

  const finishQuiz = () => {
    setQuizFinished(true);
    clearInterval(timerRef.current);

    const user = localDb.getUser();
    
    const finalAccuracy = Math.floor(
      (history.filter((h) => h.isCorrect).length / Math.max(1, history.length)) * 100
    );
    const avgSpeed = Math.floor(
      history.reduce((acc, h) => acc + h.speed, 0) / Math.max(1, history.length)
    );

    const xpGained = score * 10;
    const coinsGained = score * 5;

    user.xp += xpGained;
    user.coins += coinsGained;
    user.streak += 1;
    localDb.saveUser(user);

    localDb.saveExamHistory({
      id: `eh-${Date.now()}`,
      userId: user.id,
      examName: practiceMode === 'practice' ? `Practice: ${selectedTopic} (${selectedLevel.toUpperCase()})` : 'Adaptive Syllabus Practice',
      score: score * 10,
      maxScore: practiceMode === 'practice' ? practiceQuestions.length * 30 : maxQuestions * 30,
      weakTopics: finalAccuracy < 70 ? [selectedTopic !== 'All' ? selectedTopic : 'Aptitude'] : [],
      strongTopics: finalAccuracy >= 80 ? [selectedTopic !== 'All' ? selectedTopic : 'Computer Science'] : [],
      durationSeconds: history.reduce((acc, h) => acc + h.speed, 0),
      accuracy: finalAccuracy,
      speed: avgSpeed,
      createdAt: new Date().toISOString(),
    });
  };

  const toggleMSQOption = (opt: string) => {
    if (selectedOptions.includes(opt)) {
      setSelectedOptions(selectedOptions.filter((o) => o !== opt));
    } else {
      setSelectedOptions([...selectedOptions, opt]);
    }
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Cpu size={32} className="text-gradient" /> AI Adaptive Quiz Engine
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Real-time difficulty adjustment. Monitor accuracy, pacing, and core concepts to shape your dynamic practice roadmap.
          </p>
        </div>
      </div>

      {!quizStarted && !quizFinished ? (
        // LOBBY CARD with Mode Selection tabs
        <div className="glass-panel" style={{ padding: '32px', maxWidth: '600px', margin: '40px auto' }}>
          <Cpu size={48} style={{ color: 'var(--accent-indigo)', marginBottom: '16px' }} className="pulse-glow-element" />
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', textAlign: 'center' }}>Initialize Mock Quiz Session</h3>
          
          <div className="tabs-header" style={{ display: 'flex', gap: '8px', marginBottom: '24px', justifyContent: 'center' }}>
            <button
              className={`cyber-btn ${practiceMode === 'adaptive' ? 'cyber-btn-cyan' : ''}`}
              onClick={() => setPracticeMode('adaptive')}
              style={{ fontSize: '0.85rem', padding: '8px 16px' }}
            >
              AI Adaptive Mode
            </button>
            <button
              className={`cyber-btn ${practiceMode === 'practice' ? 'cyber-btn-cyan' : ''}`}
              onClick={() => setPracticeMode('practice')}
              style={{ fontSize: '0.85rem', padding: '8px 16px' }}
            >
              Practice Interview Mode
            </button>
          </div>

          {practiceMode === 'adaptive' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', margin: '20px 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <p>🔄 <b>Dynamic Scaling:</b> Difficulty is automatically tuned based on consecutive answers.</p>
              <p>⏱️ <b>Solve Speed Indexing:</b> Tracks pacing metrics dynamically.</p>
              <p>🎓 <b>Bloom's Taxonomy mapping:</b> Evaluates synthesis and logical analysis.</p>
              <p>🏆 <b>XP & Coins:</b> Earn boosters for complex questions.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left', margin: '20px 0' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Choose Subject Focus:</label>
                <select
                  value={selectedTopic}
                  onChange={(e) => setSelectedTopic(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-primary)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="All">All Subjects Combined</option>
                  <option value="Police Exam">Police Exam Preparation</option>
                  <option value="IAS Exam">IAS Exam Preparation</option>
                  <option value="Aptitude">Aptitude Preparation</option>
                  <option value="General Knowledge">General Knowledge Preparation</option>
                  <option value="Verbal">Verbal Preparation</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Select Practice Level:</label>
                <select
                  value={selectedLevel}
                  onChange={(e: any) => setSelectedLevel(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-primary)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="easy">Easy (Fundamentals & Conceptual recall)</option>
                  <option value="medium">Medium (Analytical & Implementation logic)</option>
                  <option value="hard">Hard (Advanced Syntax & Architecture Evaluation)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Number of Questions:</label>
                <select
                  value={maxQuestions}
                  onChange={(e) => setMaxQuestions(Number(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-primary)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={20}>20 Questions</option>
                  <option value={50}>50 Questions</option>
                  <option value={100}>100 Questions</option>
                  <option value={150}>150 Questions</option>
                </select>
              </div>
            </div>
          )}

          <button onClick={startQuiz} className="cyber-btn" style={{ width: '100%', justifyContent: 'center', marginTop: '16px' }}>
            Initialize Quiz Session
          </button>
        </div>
      ) : quizFinished ? (
        // RESULTS CARD
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="glass-panel" style={{ padding: '32px', textAlign: 'center' }}>
            <Award size={48} style={{ color: 'var(--accent-cyan)', marginBottom: '12px' }} />
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem' }}>Quiz Completed!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>AI has analyzed your session data.</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '24px' }}>
              <div style={{ padding: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px', border: '1px solid var(--border-primary)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Final Score</span>
                <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', color: 'var(--accent-cyan)', marginTop: '4px' }}>
                  {score * 10} pts
                </h3>
              </div>

              <div style={{ padding: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px', border: '1px solid var(--border-primary)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Accuracy Quotient</span>
                <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', color: 'var(--success)', marginTop: '4px' }}>
                  {Math.floor((history.filter((h) => h.isCorrect).length / Math.max(1, history.length)) * 100)}%
                </h3>
              </div>

              <div style={{ padding: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px', border: '1px solid var(--border-primary)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Average Pace</span>
                <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', marginTop: '4px' }}>
                  {Math.floor(history.reduce((acc, h) => acc + h.speed, 0) / Math.max(1, history.length))}s / Q
                </h3>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
              <button className="cyber-btn" onClick={startQuiz}>
                Practice Again
              </button>
              <button className="cyber-btn cyber-btn-cyan" onClick={() => setQuizStarted(false)}>
                Return to Home
              </button>
            </div>
          </div>

          {/* AI Insights from Quiz */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={18} className="text-gradient" /> AI Diagnosis & Recommended Practice
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <h4 style={{ fontSize: '0.95rem', marginBottom: '10px', color: 'var(--success)' }}>💪 Strong Concept Mastery</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ padding: '4px 10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '4px', fontSize: '0.85rem' }}>
                    Speed & Relative Trains
                  </span>
                  <span style={{ padding: '4px 10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '4px', fontSize: '0.85rem' }}>
                    Binary Search Tree Bounds
                  </span>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '0.95rem', marginBottom: '10px', color: 'var(--danger)' }}>⚠️ Weak Topics flagged</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ padding: '4px 10px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '4px', fontSize: '0.85rem' }}>
                    Probability Recurrences
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        // ACTIVE QUIZ INTERFACE
        currentQuestion && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '24px' }}>
            {/* Left Column: Question Prompt */}
            <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    backgroundColor: 'rgba(6, 182, 212, 0.1)',
                    border: '1px solid var(--accent-cyan)',
                    borderRadius: '4px',
                    textTransform: 'uppercase',
                    color: 'var(--accent-cyan)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  Difficulty: {currentDifficulty.toUpperCase()}
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  <Clock size={16} />
                  <span>{timer}s</span>
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '1.2rem', lineHeight: '1.5', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {currentQuestion.questionText}
                </h3>
              </div>

              {/* Answer options depending on type */}
              <div>
                {currentQuestion.type === 'mcq' && currentQuestion.options && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {currentQuestion.options.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => !isAnswered && setSelectedOption(opt)}
                        style={{
                          textAlign: 'left',
                          padding: '14px',
                          borderRadius: '8px',
                          border:
                            selectedOption === opt
                              ? '1px solid var(--accent-indigo)'
                              : '1px solid var(--border-muted)',
                          backgroundColor: selectedOption === opt ? 'rgba(99, 102, 241, 0.1)' : 'var(--bg-secondary)',
                          color: selectedOption === opt ? 'var(--text-primary)' : 'var(--text-secondary)',
                          cursor: isAnswered ? 'not-allowed' : 'pointer',
                          transition: 'var(--transition-fast)',
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {currentQuestion.type === 'tf' && currentQuestion.options && (
                  <div style={{ display: 'flex', gap: '16px' }}>
                    {currentQuestion.options.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => !isAnswered && setSelectedOption(opt)}
                        style={{
                          flex: 1,
                          padding: '14px',
                          borderRadius: '8px',
                          border:
                            selectedOption === opt
                              ? '1px solid var(--accent-indigo)'
                              : '1px solid var(--border-muted)',
                          backgroundColor: selectedOption === opt ? 'rgba(99, 102, 241, 0.1)' : 'var(--bg-secondary)',
                          color: selectedOption === opt ? 'var(--text-primary)' : 'var(--text-secondary)',
                          cursor: isAnswered ? 'not-allowed' : 'pointer',
                          transition: 'var(--transition-fast)',
                          fontWeight: 600,
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {currentQuestion.type === 'msq' && currentQuestion.options && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {currentQuestion.options.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => !isAnswered && toggleMSQOption(opt)}
                        style={{
                          textAlign: 'left',
                          padding: '14px',
                          borderRadius: '8px',
                          border:
                            selectedOptions.includes(opt)
                              ? '1px solid var(--accent-indigo)'
                              : '1px solid var(--border-muted)',
                          backgroundColor: selectedOptions.includes(opt) ? 'rgba(99, 102, 241, 0.1)' : 'var(--bg-secondary)',
                          color: selectedOptions.includes(opt) ? 'var(--text-primary)' : 'var(--text-secondary)',
                          cursor: isAnswered ? 'not-allowed' : 'pointer',
                          transition: 'var(--transition-fast)',
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {(currentQuestion.type === 'fib' || currentQuestion.type === 'numerical') && (
                  <div>
                    <input
                      type="text"
                      value={textAnswer}
                      onChange={(e) => setTextAnswer(e.target.value)}
                      placeholder="Type your final calculation value..."
                      disabled={isAnswered}
                    />
                  </div>
                )}

                {currentQuestion.type === 'coding' && (
                  <div>
                    <textarea
                      value={textAnswer}
                      onChange={(e) => setTextAnswer(e.target.value)}
                      placeholder="Write your code implementation snippet here..."
                      style={{ fontFamily: 'var(--font-mono)', minHeight: '200px' }}
                      disabled={isAnswered}
                    />
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                {!isAnswered ? (
                  <button className="cyber-btn cyber-btn-cyan" onClick={handleAnswerSubmit} style={{ flex: 1, justifyContent: 'center' }}>
                    Submit Answer
                  </button>
                ) : (
                  <button className="cyber-btn" onClick={() => loadNextQuestion(currentDifficulty)} style={{ flex: 1, justifyContent: 'center' }}>
                    Next Question <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: AI Explanations / Hints */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Hint Box */}
              <div className="glass-panel" style={{ padding: '20px', borderLeft: '3px solid var(--warning)' }}>
                <h4 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--warning)', marginBottom: '8px' }}>
                  <HelpCircle size={16} /> Dynamic Hint
                </h4>
                {usedHint ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                    💡 {currentQuestion.hints[0]}
                  </p>
                ) : (
                  <div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
                      Stuck? Ask the AI Tutor for a hint. (Revealing hints is free in adaptive mode).
                    </p>
                    <button className="cyber-btn" style={{ padding: '6px 12px', fontSize: '0.8rem', borderColor: 'var(--warning)', color: 'var(--warning)' }} onClick={() => setUsedHint(true)}>
                      Reveal Hint
                    </button>
                  </div>
                )}
              </div>

              {/* Explanations Card */}
              <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h4 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={16} className="text-gradient" /> AI Answers Explanations
                </h4>

                {isAnswered ? (
                  <div>
                    <button className="cyber-btn cyber-btn-cyan" onClick={() => setShowExplanation(!showExplanation)} style={{ width: '100%', justifyContent: 'center', fontSize: '0.85rem' }}>
                      {showExplanation ? 'Hide Explanation' : 'Explain Answer'}
                    </button>

                    {showExplanation && (
                      <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <div>
                          <h5 style={{ fontSize: '0.85rem', color: 'var(--success)', marginBottom: '4px' }}>✅ Correct Explanation</h5>
                          <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>{currentQuestion.explanation.whyCorrect}</p>
                        </div>

                        {Object.keys(currentQuestion.explanation.whyIncorrect).length > 0 && (
                          <div>
                            <h5 style={{ fontSize: '0.85rem', color: 'var(--danger)', marginBottom: '4px' }}>❌ Distractor Analysis</h5>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {Object.entries(currentQuestion.explanation.whyIncorrect).map(([key, val]) => (
                                <div key={key}><b>{key}:</b> {val}</div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div>
                          <h5 style={{ fontSize: '0.85rem', color: 'var(--accent-purple)', marginBottom: '4px' }}>📚 Step-by-Step Logic</h5>
                          <ol style={{ paddingLeft: '14px', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {currentQuestion.explanation.steps.map((step, sIdx) => (
                              <li key={sIdx}>{step}</li>
                            ))}
                          </ol>
                        </div>

                        {currentQuestion.explanation.formulas.length > 0 && (
                          <div>
                            <h5 style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', marginBottom: '4px' }}>📐 Critical Formulas</h5>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', padding: '6px', backgroundColor: 'var(--bg-secondary)', borderRadius: '4px' }}>
                              {currentQuestion.explanation.formulas.join(', ')}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Explanations, correct reasons, and memory tips become available once you submit your answer.
                  </p>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
};
