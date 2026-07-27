import React, { useState, useEffect, useRef } from 'react';
import {
  Clock,
  Award,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Shield,
  Play,
  CheckCircle,
  XCircle,
  Brain,
  Building2,
  Trophy,
  Globe,
  Sparkles,
  Eye,
  RotateCcw,
  Flag,
  FileText
} from 'lucide-react';
import { localDb } from '../lib/supabase';
import type { Question } from '../types';

export const AttemptQuiz: React.FC = () => {
  // Navigation states
  const [viewState, setViewState] = useState<'lobby' | 'exam' | 'result'>('lobby');

  // Lobby Configs
  const [selectedSubject, setSelectedSubject] = useState<string>('Aptitude');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(10);

  // Active Exam states
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({}); // { questionId: selectedOption }
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({}); // { questionId: isFlagged }
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(0);
  const [proctoringViolations, setProctoringViolations] = useState<number>(0);
  const [showViolationWarning, setShowViolationWarning] = useState<boolean>(false);
  const [examStartedAt, setExamStartedAt] = useState<number>(0);

    const [correctCount, setCorrectCount] = useState<number>(0);
    const [pointsEarned, setPointsEarned] = useState<number>(0);
    const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);
  
    const timerRef = useRef<any>(null);

  const subjectOptions = [
    { name: 'Aptitude', label: 'Aptitude Test', icon: Brain, description: 'Quantitative, logical reasoning, and puzzle-solving assessments.', color: 'var(--accent-indigo)' },
    { name: 'Police', label: 'Police Exam', icon: Trophy, description: 'Criminal procedure codes, physical standards and duty rules.', color: 'var(--accent-purple)' },
    { name: 'IAS', label: 'IAS Exam', icon: Building2, description: 'Constitutional law, Union-State administrative dynamics.', color: 'var(--accent-cyan)' },
    { name: 'GK', label: 'General Knowledge', icon: Globe, description: 'World capitals, political geography, and current facts.', color: 'var(--accent-orange)' },
    { name: 'Verbal', label: 'Verbal Ability', icon: Sparkles, description: 'Vocabulary building, synonyms, antonyms and verbal comprehension.', color: 'var(--accent-purple)' }
  ];

  // Proctoring tab switch detector
  useEffect(() => {
    if (viewState !== 'exam') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setProctoringViolations((v) => v + 1);
        setShowViolationWarning(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [viewState]);

  // Exam Countdown Timer
  useEffect(() => {
    if (viewState === 'exam' && timeLeftSeconds > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeftSeconds((t) => {
          if (t <= 1) {
            clearInterval(timerRef.current);
            handleSubmitExam(true); // Auto submit
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [viewState, timeLeftSeconds]);

  // Initialize Exam
  const handleStartExam = () => {
    // 1. Get all questions
    const allQuestions = localDb.getQuestions();

    // 2. Filter questions matching the topic and difficulty
    let filtered = allQuestions.filter((q) => {
      // Find matching tag for topic
      const matchesTopic = q.tags.some((tag: string) => {
        // Tag could be "Aptitude Preparation", "Aptitude", "Police", etc.
        const normalTag = tag.toLowerCase();
        const normalSubject = selectedSubject.toLowerCase();
        return normalTag === normalSubject || normalTag.includes(normalSubject);
      });
      const matchesDifficulty = q.difficulty === selectedDifficulty;
      return matchesTopic && matchesDifficulty;
    });

    // Fallback if no questions are found for combination (shouldn't happen with our seed data)
    if (filtered.length === 0) {
      filtered = allQuestions.filter((q) => {
        return q.tags.some((tag: string) => tag.toLowerCase().includes(selectedSubject.toLowerCase()));
      });
    }

    // Fallback to absolute all if still empty
    if (filtered.length === 0) {
      filtered = allQuestions;
    }

    // Shuffle and slice
    const shuffled = [...filtered].sort(() => 0.5 - Math.random());
    const selectedQuestions = shuffled.slice(0, Math.min(questionCount, filtered.length));

    if (selectedQuestions.length === 0) {
      alert('Could not find any questions for the selected subject. Please try again!');
      return;
    }

    setExamQuestions(selectedQuestions);
    setCurrentQuestionIndex(0);
    setUserAnswers({});
    setFlaggedQuestions({});
    setTimeLeftSeconds(timeLimitMinutes * 60);
    setProctoringViolations(0);
    setShowViolationWarning(false);
    setExamStartedAt(Date.now());
    setViewState('exam');
  };

  // Submit Exam
  const handleSubmitExam = (isAutoSubmit = false) => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (!isAutoSubmit) {
      const unansweredCount = examQuestions.length - Object.keys(userAnswers).length;
      if (unansweredCount > 0) {
        const confirmSubmit = window.confirm(
          `You have ${unansweredCount} unanswered questions remaining. Are you sure you want to submit the exam?`
        );
        if (!confirmSubmit) {
          // Resume timer if cancelled
          timerRef.current = setInterval(() => {
            setTimeLeftSeconds((t) => {
              if (t <= 1) {
                clearInterval(timerRef.current);
                handleSubmitExam(true);
                return 0;
              }
              return t - 1;
            });
          }, 1000);
          return;
        }
      }
    } else {
      alert('Time is up! Your exam has been automatically submitted.');
    }

    // Calculate score
    let corrects = 0;
    examQuestions.forEach((q) => {
      const selected = userAnswers[q.id];
      if (selected && selected === q.correctAnswer) {
        corrects++;
      }
    });

    const elapsed = Math.floor((Date.now() - examStartedAt) / 1000);
    const scoreVal = corrects;
    const finalScorePoints = scoreVal * 10;

    setCorrectCount(corrects);
    setPointsEarned(finalScorePoints);
    setTimeSpentSeconds(elapsed);

    // Save to localDb
    const user = localDb.getUser();
    const xpGained = finalScorePoints;
    const coinsGained = corrects * 5;

    user.xp += xpGained;
    user.coins += coinsGained;
    user.streak += 1;
    localDb.saveUser(user);

    const historyId = `eh-${Date.now()}`;
    const subjectDetails = subjectOptions.find(s => s.name === selectedSubject);
    const subjectLabel = subjectDetails ? subjectDetails.label : selectedSubject;

    const finalAccuracy = Math.round((corrects / Math.max(1, examQuestions.length)) * 100);
    const avgSpeed = Math.round(elapsed / Math.max(1, examQuestions.length));

    localDb.saveExamHistory({
      id: historyId,
      userId: user.id,
      examName: `${subjectLabel} Customized Practice`,
      score: finalScorePoints,
      maxScore: examQuestions.length * 10,
      weakTopics: finalAccuracy < 70 ? [selectedSubject] : [],
      strongTopics: finalAccuracy >= 80 ? [selectedSubject] : [],
      durationSeconds: elapsed,
      accuracy: finalAccuracy,
      speed: avgSpeed,
      createdAt: new Date().toISOString(),
    });

    setViewState('result');
  };

  const selectOption = (questionId: string, option: string) => {
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: option
    }));
  };

  const toggleFlag = (questionId: string) => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  const clearSelection = (questionId: string) => {
    setUserAnswers((prev) => {
      const updated = { ...prev };
      delete updated[questionId];
      return updated;
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const currentQuestion = examQuestions[currentQuestionIndex];

  return (
    <div className="page-container" style={{ position: 'relative' }}>
      
      {/* Tab Switch Proctoring Violation Warning Modal */}
      {showViolationWarning && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0,0,0,0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div className="glass-panel" style={{
            padding: '32px',
            maxWidth: '500px',
            textAlign: 'center',
            border: '2px solid var(--danger)',
            boxShadow: '0 0 30px rgba(239, 68, 68, 0.2)'
          }}>
            <AlertTriangle size={64} style={{ color: 'var(--danger)', marginBottom: '16px' }} className="pulse-glow-element" />
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              Proctoring Alert!
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '0.95rem', lineHeight: '1.6' }}>
              ExamVerse has detected that you switched browser tabs or minimized this window. Leaving the active test screen is a violation of exam integrity rules.
            </p>
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              padding: '10px 16px',
              borderRadius: '8px',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              marginBottom: '24px',
              fontSize: '0.9rem',
              color: 'var(--danger)',
              fontWeight: 600
            }}>
              Violation Incident Count: {proctoringViolations}
            </div>
            <button
              className="cyber-btn"
              style={{
                borderColor: 'var(--danger)',
                color: 'var(--danger)',
                width: '100%',
                justifyContent: 'center',
                padding: '12px'
              }}
              onClick={() => setShowViolationWarning(false)}
            >
              I Understand & Will Return to Exam
            </button>
          </div>
        </div>
      )}

      {/* LOBBY VIEW */}
      {viewState === 'lobby' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2.2rem', display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-primary)' }}>
              <Shield size={36} className="text-gradient" /> Attempt Exam Arena
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem' }}>
              Select a specialized test area, customize limits, configure difficulty level, and take an officially timed examination.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
            
            {/* Left Box: Subject and Difficulty Selection */}
            <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginBottom: '16px', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-muted)', paddingBottom: '8px' }}>
                  1. Click an Exam Subject
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                  {subjectOptions.map((subj) => {
                    const IconComp = subj.icon;
                    const isSelected = selectedSubject === subj.name;
                    return (
                      <button
                        key={subj.name}
                        onClick={() => setSelectedSubject(subj.name)}
                        style={{
                          textAlign: 'left',
                          padding: '20px',
                          borderRadius: '12px',
                          border: isSelected ? `2px solid ${subj.color}` : '1px solid var(--border-muted)',
                          backgroundColor: isSelected ? 'rgba(255,255,255,0.02)' : 'transparent',
                          boxShadow: isSelected ? `0 0 15px ${subj.color}40` : 'none',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px'
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = 'var(--text-secondary)';
                            e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.01)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = 'var(--border-muted)';
                            e.currentTarget.style.backgroundColor = 'transparent';
                          }
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            padding: '8px',
                            borderRadius: '8px',
                            backgroundColor: isSelected ? subj.color : 'rgba(255,255,255,0.05)',
                            color: isSelected ? '#000' : 'var(--text-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s ease'
                          }}>
                            <IconComp size={20} />
                          </div>
                          <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>
                            {subj.label}
                          </span>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                          {subj.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginBottom: '16px', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-muted)', paddingBottom: '8px' }}>
                  2. Choose Difficulty Level
                </h3>
                <div style={{ display: 'flex', gap: '12px' }}>
                  {(['easy', 'medium', 'hard'] as const).map((diff) => {
                    const isSelected = selectedDifficulty === diff;
                    return (
                      <button
                        key={diff}
                        onClick={() => setSelectedDifficulty(diff)}
                        className={`cyber-btn ${isSelected ? 'cyber-btn-cyan' : ''}`}
                        style={{
                          flex: 1,
                          justifyContent: 'center',
                          padding: '12px',
                          textTransform: 'uppercase',
                          fontWeight: 700,
                          letterSpacing: '0.5px'
                        }}
                      >
                        {diff}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Box: Limits and Start Exam */}
            <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-muted)', paddingBottom: '8px', marginBottom: '4px' }}>
                  3. Exam Properties
                </h3>
                
                <div>
                  <label htmlFor="questions-select" style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Number of Questions:</label>
                  <select
                    id="questions-select"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-primary)',
                      color: 'var(--text-primary)',
                      fontWeight: 600
                    }}
                  >
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                    <option value={20}>20 Questions</option>
                    <option value={25}>25 Questions</option>
                    <option value={30}>30 Questions</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="time-select" style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Duration Limit:</label>
                  <select
                    id="time-select"
                    value={timeLimitMinutes}
                    onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-primary)',
                      color: 'var(--text-primary)',
                      fontWeight: 600
                    }}
                  >
                    <option value={1}>1 Minute</option>
                    <option value={2}>2 Minutes</option>
                    <option value={5}>5 Minutes</option>
                    <option value={10}>10 Minutes</option>
                    <option value={15}>15 Minutes</option>
                    <option value={20}>20 Minutes</option>
                    <option value={30}>30 Minutes</option>
                    <option value={60}>60 Minutes</option>
                  </select>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', backgroundColor: 'rgba(6, 182, 212, 0.05)', borderRadius: '8px', border: '1px solid rgba(6, 182, 212, 0.1)', marginBottom: '16px' }}>
                  <Eye size={16} style={{ color: 'var(--accent-cyan)' }} />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Tab visibility check will be enabled automatically during active exam.
                  </span>
                </div>
                <button
                  onClick={handleStartExam}
                  className="cyber-btn cyber-btn-cyan"
                  style={{ width: '100%', justifyContent: 'center', gap: '10px', padding: '16px', fontSize: '1.05rem', fontWeight: 800 }}
                >
                  <Play size={18} fill="currentColor" /> START EXAM NOW
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ACTIVE EXAM VIEW */}
      {viewState === 'exam' && currentQuestion && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '28px' }}>
          
          {/* Left Side: Question Screen */}
          <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-muted)', paddingBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{
                  padding: '4px 12px',
                  backgroundColor: 'rgba(99, 102, 241, 0.1)',
                  border: '1px solid var(--accent-indigo)',
                  borderRadius: '6px',
                  color: 'var(--accent-indigo)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  textTransform: 'uppercase'
                }}>
                  Question {currentQuestionIndex + 1} of {examQuestions.length}
                </span>
                <span style={{
                  padding: '4px 10px',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderRadius: '6px',
                  color: 'var(--text-secondary)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  textTransform: 'capitalize'
                }}>
                  Difficulty: {currentQuestion.difficulty}
                </span>
              </div>
              <button
                onClick={() => toggleFlag(currentQuestion.id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: flaggedQuestions[currentQuestion.id] ? 'var(--warning)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  transition: 'color 0.2s ease'
                }}
              >
                <Flag size={16} fill={flaggedQuestions[currentQuestion.id] ? 'var(--warning)' : 'none'} />
                <span>{flaggedQuestions[currentQuestion.id] ? 'Flagged' : 'Flag Question'}</span>
              </button>
            </div>

            <div>
              <h2 style={{
                fontSize: '1.25rem',
                lineHeight: '1.6',
                fontWeight: 600,
                color: 'var(--text-primary)',
                marginBottom: '24px',
                fontFamily: 'var(--font-body)'
              }}>
                {currentQuestion.questionText}
              </h2>

              {/* MCQ Options Rendering */}
              {currentQuestion.options && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {currentQuestion.options.map((opt, idx) => {
                    const letter = String.fromCharCode(65 + idx);
                    const isSelected = userAnswers[currentQuestion.id] === opt;
                    return (
                      <button
                        key={opt}
                        onClick={() => selectOption(currentQuestion.id, opt)}
                        style={{
                          textAlign: 'left',
                          padding: '16px 20px',
                          borderRadius: '10px',
                          border: isSelected ? '1px solid var(--accent-indigo)' : '1px solid var(--border-muted)',
                          backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.08)' : 'var(--bg-secondary)',
                          color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '16px',
                          transition: 'all 0.15s ease',
                          fontWeight: isSelected ? 600 : 500
                        }}
                      >
                        <div style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          border: isSelected ? '2px solid var(--accent-indigo)' : '1.5px solid var(--border-primary)',
                          backgroundColor: isSelected ? 'var(--accent-indigo)' : 'transparent',
                          color: isSelected ? '#000' : 'var(--text-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.85rem'
                        }}>
                          {letter}
                        </div>
                        <span style={{ fontSize: '0.95rem' }}>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Previous and Next Navigation Buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', borderTop: '1px solid var(--border-muted)', paddingTop: '24px' }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  className="cyber-btn"
                  onClick={() => setCurrentQuestionIndex((i) => Math.max(0, i - 1))}
                  disabled={currentQuestionIndex === 0}
                  style={{
                    opacity: currentQuestionIndex === 0 ? 0.4 : 1,
                    pointerEvents: currentQuestionIndex === 0 ? 'none' : 'auto'
                  }}
                >
                  <ArrowLeft size={16} /> Prev
                </button>
                <button
                  className="cyber-btn"
                  onClick={() => setCurrentQuestionIndex((i) => Math.min(examQuestions.length - 1, i + 1))}
                  disabled={currentQuestionIndex === examQuestions.length - 1}
                  style={{
                    opacity: currentQuestionIndex === examQuestions.length - 1 ? 0.4 : 1,
                    pointerEvents: currentQuestionIndex === examQuestions.length - 1 ? 'none' : 'auto'
                  }}
                >
                  Next <ArrowRight size={16} />
                </button>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  className="cyber-btn"
                  style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
                  onClick={() => clearSelection(currentQuestion.id)}
                  disabled={!userAnswers[currentQuestion.id]}
                >
                  Clear Choice
                </button>
                <button
                  className="cyber-btn cyber-btn-cyan"
                  onClick={() => handleSubmitExam(false)}
                >
                  Submit Exam
                </button>
              </div>
            </div>

          </div>

          {/* Right Side: Status Sidebar & Navigator */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Countdown timer card */}
            <div className="glass-panel" style={{ padding: '24px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <Clock size={16} /> TIME REMAINING
              </span>
              <h2 style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '2.5rem',
                fontWeight: 800,
                color: timeLeftSeconds < 60 ? 'var(--danger)' : 'var(--accent-cyan)',
                textShadow: timeLeftSeconds < 60 ? '0 0 15px rgba(239, 68, 68, 0.4)' : '0 0 15px var(--accent-cyan-glow)',
                margin: '10px 0'
              }}>
                {formatTime(timeLeftSeconds)}
              </h2>
              <div style={{
                width: '100%',
                height: '6px',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: '3px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${(timeLeftSeconds / (timeLimitMinutes * 60)) * 100}%`,
                  height: '100%',
                  backgroundColor: timeLeftSeconds < 60 ? 'var(--danger)' : 'var(--accent-cyan)',
                  transition: 'width 1s linear'
                }} />
              </div>
            </div>

            {/* Proctoring Card */}
            <div className="glass-panel" style={{ padding: '20px', borderLeft: '3px solid var(--accent-indigo)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <Shield size={18} style={{ color: 'var(--accent-indigo)' }} />
                <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                  Integrity Proctor Active
                </h4>
              </div>
              <p style={{ fontSize: '0.785rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginBottom: '12px' }}>
                Tab switching is logged dynamically. Swapping screens registers violations.
              </p>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.8rem',
                color: proctoringViolations > 0 ? 'var(--danger)' : 'var(--success)'
              }}>
                <span>Incident Violations:</span>
                <strong>{proctoringViolations}</strong>
              </div>
            </div>

            {/* Questions Navigator Grid */}
            <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-muted)', paddingBottom: '8px' }}>
                Exam Grid Navigator
              </h4>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: '8px'
              }}>
                {examQuestions.map((q, idx) => {
                  const isCurrent = idx === currentQuestionIndex;
                  const isAnswered = !!userAnswers[q.id];
                  const isFlagged = flaggedQuestions[q.id];

                  let border = '1px solid var(--border-muted)';
                  let bg = 'transparent';
                  let textColor = 'var(--text-secondary)';

                  if (isAnswered) {
                    border = '1px solid var(--accent-indigo)';
                    bg = 'rgba(99, 102, 241, 0.15)';
                    textColor = 'var(--text-primary)';
                  }
                  if (isFlagged) {
                    border = '1px solid var(--warning)';
                    bg = 'rgba(245, 158, 11, 0.15)';
                    textColor = 'var(--warning)';
                  }
                  if (isCurrent) {
                    border = '2px solid var(--accent-cyan)';
                    textColor = 'var(--accent-cyan)';
                  }

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQuestionIndex(idx)}
                      style={{
                        height: '38px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px',
                        border,
                        backgroundColor: bg,
                        color: textColor,
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        fontSize: '0.85rem'
                      }}
                      onMouseEnter={(e) => {
                        if (!isCurrent) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)';
                      }}
                      onMouseLeave={(e) => {
                        if (!isCurrent) e.currentTarget.style.backgroundColor = bg;
                      }}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Navigator Legend */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.725rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-muted)', paddingTop: '12px', marginTop: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '2px', border: '1px solid var(--accent-indigo)', backgroundColor: 'rgba(99, 102, 241, 0.15)' }} />
                  <span>Answered</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '2px', border: '1px solid var(--warning)', backgroundColor: 'rgba(245, 158, 11, 0.15)' }} />
                  <span>Flagged</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '2px', border: '2px solid var(--accent-cyan)' }} />
                  <span>Current</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '2px', border: '1px solid var(--border-muted)' }} />
                  <span>Unanswered</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* RESULTS VIEW */}
      {viewState === 'result' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Main Card */}
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
            <Award size={64} style={{ color: 'var(--accent-cyan)' }} className="pulse-glow-element" />
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', color: 'var(--text-primary)' }}>
                Exam Assessment Complete!
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginTop: '6px', fontSize: '0.975rem' }}>
                Your exam profile has been processed, XP rewarded, and performance indexed into history logs.
              </p>
            </div>

            {/* Score Grid Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
              width: '100%',
              maxWidth: '850px',
              margin: '16px 0'
            }}>
              
              <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border-primary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Points Score</span>
                <h3 style={{ fontSize: '2rem', fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--accent-cyan)' }}>
                  {pointsEarned} <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-muted)' }}>/ {examQuestions.length * 10}</span>
                </h3>
              </div>

              <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border-primary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Accuracy Rate</span>
                <h3 style={{
                  fontSize: '2rem',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  color: (correctCount / examQuestions.length) >= 0.8 ? 'var(--success)' : (correctCount / examQuestions.length) >= 0.5 ? 'var(--warning)' : 'var(--danger)'
                }}>
                  {Math.round((correctCount / examQuestions.length) * 100)}%
                </h3>
              </div>

              <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border-primary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Completion Speed</span>
                <h3 style={{ fontSize: '2rem', fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {formatTime(timeSpentSeconds)} <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-muted)' }}>spent</span>
                </h3>
              </div>

              <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border-primary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Proctor Violations</span>
                <h3 style={{ fontSize: '2rem', fontFamily: 'var(--font-display)', fontWeight: 800, color: proctoringViolations > 0 ? 'var(--danger)' : 'var(--success)' }}>
                  {proctoringViolations}
                </h3>
              </div>

            </div>

            <div style={{ display: 'flex', gap: '16px' }}>
              <button
                className="cyber-btn cyber-btn-cyan"
                onClick={() => setViewState('lobby')}
                style={{ padding: '12px 24px', fontSize: '0.95rem' }}
              >
                <RotateCcw size={16} /> Attempt Another Exam
              </button>
              <button
                className="cyber-btn"
                onClick={() => window.location.href = '/'}
                style={{ padding: '12px 24px', fontSize: '0.95rem' }}
              >
                Go to Dashboard
              </button>
            </div>
          </div>

          {/* Question Breakdown and Explanations Review */}
          <div className="glass-panel" style={{ padding: '32px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-muted)', paddingBottom: '12px' }}>
              <FileText size={20} className="text-gradient" /> Comprehensive Exam Review & Answer Keys
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {examQuestions.map((q, idx) => {
                const selected = userAnswers[q.id];
                const isCorrect = selected === q.correctAnswer;
                
                return (
                  <div
                    key={q.id}
                    style={{
                      padding: '24px',
                      backgroundColor: 'var(--bg-secondary)',
                      borderRadius: '12px',
                      border: isCorrect ? '1px solid rgba(16, 185, 129, 0.2)' : selected ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid var(--border-muted)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px'
                    }}
                  >
                    
                    {/* Review Header info */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          color: 'var(--text-primary)'
                        }}>
                          Question {idx + 1}
                        </span>
                        <span style={{
                          fontSize: '0.75rem',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          backgroundColor: 'rgba(255,255,255,0.05)',
                          color: 'var(--text-muted)',
                          textTransform: 'uppercase',
                          fontWeight: 600
                        }}>
                          {q.difficulty}
                        </span>
                      </div>

                      {/* Correct or Incorrect tag */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {isCorrect ? (
                          <>
                            <CheckCircle size={18} style={{ color: 'var(--success)' }} />
                            <span style={{ fontSize: '0.85rem', color: 'var(--success)', fontWeight: 700 }}>CORRECT</span>
                          </>
                        ) : selected ? (
                          <>
                            <XCircle size={18} style={{ color: 'var(--danger)' }} />
                            <span style={{ fontSize: '0.85rem', color: 'var(--danger)', fontWeight: 700 }}>INCORRECT</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={18} style={{ color: 'var(--warning)' }} />
                            <span style={{ fontSize: '0.85rem', color: 'var(--warning)', fontWeight: 700 }}>UNANSWERED</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Question text */}
                    <p style={{
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      lineHeight: '1.5',
                      fontSize: '1rem'
                    }}>
                      {q.questionText}
                    </p>

                    {/* User choices vs Correct choice mapping */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '16px',
                      backgroundColor: 'rgba(255,255,255,0.01)',
                      padding: '16px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-primary)'
                    }}>
                      <div>
                        <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>Your Selected Answer:</span>
                        <span style={{
                          fontSize: '0.9rem',
                          color: selected ? (isCorrect ? 'var(--success)' : 'var(--danger)') : 'var(--text-muted)',
                          fontWeight: 600
                        }}>
                          {selected || 'No option selected / Skipped'}
                        </span>
                      </div>
                      <div>
                        <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>Correct Answer Key:</span>
                        <span style={{
                          fontSize: '0.9rem',
                          color: 'var(--success)',
                          fontWeight: 600
                        }}>
                          {q.correctAnswer}
                        </span>
                      </div>
                    </div>

                    {/* Detailed explanation block */}
                    {q.explanation && (
                      <div style={{
                        marginTop: '10px',
                        borderTop: '1px solid var(--border-muted)',
                        paddingTop: '16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Sparkles size={14} /> AI Solution Breakdown
                        </span>

                        {q.explanation.whyCorrect && (
                          <div>
                            <strong style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-primary)', marginBottom: '2px' }}>Rationale:</strong>
                            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                              {q.explanation.whyCorrect}
                            </p>
                          </div>
                        )}

                        {q.explanation.steps && q.explanation.steps.length > 0 && (
                          <div>
                            <strong style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-primary)', marginBottom: '4px' }}>Step-by-Step Logic:</strong>
                            <ol style={{ paddingLeft: '16px', fontSize: '0.825rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {q.explanation.steps.map((step, sIdx) => (
                                <li key={sIdx}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        )}

                        {q.explanation.formulas && q.explanation.formulas.length > 0 && (
                          <div>
                            <strong style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-primary)', marginBottom: '2px' }}>Formulas Applied:</strong>
                            <div style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.75rem',
                              padding: '8px',
                              backgroundColor: 'rgba(255,255,255,0.02)',
                              borderRadius: '6px',
                              color: 'var(--accent-cyan)',
                              border: '1px solid var(--border-primary)'
                            }}>
                              {q.explanation.formulas.join(', ')}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                  </div>
                );
              })}
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
