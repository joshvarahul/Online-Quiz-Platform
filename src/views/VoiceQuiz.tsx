import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, VolumeX, ArrowRight, RefreshCw, CheckCircle } from 'lucide-react';
import { voiceService } from '../services/voiceService';
import { localDb } from '../lib/supabase';
import type { Question } from '../types';

export const VoiceQuiz: React.FC = () => {
  const [isTtsActive, setIsTtsActive] = useState(true);
  const [isSttActive, setIsSttActive] = useState(false);
  const [transcriptText, setTranscriptText] = useState('');
  const [voiceLog, setVoiceLog] = useState<string[]>(['Voice environment ready.']);

  const [questions] = useState<Question[]>(() => {
    const dbQs = localDb.getQuestions();
    return dbQs.slice(0, 3);
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [quizComplete, setQuizComplete] = useState(false);

  const currentQ = questions[currentIndex];

  useEffect(() => {
    if (quizComplete || !currentQ) return;
    
    // Read question on mount or change
    if (isTtsActive) {
      readQuestionAloud(currentQ);
    }
  }, [currentIndex, quizComplete]);

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      voiceService.stopSpeaking();
      voiceService.stopListening();
    };
  }, []);

  const readQuestionAloud = (q: Question) => {
    let speakText = `Question ${currentIndex + 1}. ${q.questionText}. `;
    if (q.options) {
      speakText += `The options are: `;
      q.options.forEach((opt, idx) => {
        speakText += `Option ${String.fromCharCode(65 + idx)}: ${opt}. `;
      });
    }
    speakText += `Say option A, B, C, or D, or say Next to skip.`;

    setVoiceLog((prev) => [...prev, `🔊 Speaking: "Question ${currentIndex + 1}..."`]);
    voiceService.speak(speakText);
  };

  const handleToggleStt = () => {
    if (isSttActive) {
      voiceService.stopListening();
      setIsSttActive(false);
      setVoiceLog((prev) => [...prev, '🎤 Voice commands turned OFF.']);
    } else {
      setIsSttActive(true);
      setVoiceLog((prev) => [...prev, '🎤 Microphone listening... Say "Option A", "Next", or "Repeat".']);
      
      voiceService.startListening(
        (speech) => {
          setTranscriptText(speech);
          const cmd = voiceService.parseCommand(speech);
          executeVoiceCommand(cmd, speech);
        },
        (status) => {
          if (status === 'error') {
            setIsSttActive(false);
            setVoiceLog((prev) => [...prev, '❌ Speech Recognition error. Please check micro permissions.']);
          }
        }
      );
    }
  };

  const executeVoiceCommand = (cmd: string, originalText: string) => {
    setVoiceLog((prev) => [...prev, `🗣️ Heard: "${originalText}" -> Action: ${cmd.toUpperCase()}`]);

    if (cmd === 'next') {
      handleNext();
    } else if (cmd === 'repeat') {
      if (currentQ) readQuestionAloud(currentQ);
    } else if (cmd === 'pause') {
      voiceService.stopSpeaking();
      voiceService.stopListening();
      setIsSttActive(false);
    } else if (['a', 'b', 'c', 'd'].includes(cmd) && currentQ && currentQ.options) {
      const idx = cmd.charCodeAt(0) - 97; // 'a' -> 0, 'b' -> 1
      const opt = currentQ.options[idx];
      if (opt) {
        setSelectedOption(opt);
        setIsAnswered(true);
        const isCorrect = opt === currentQ.correctAnswer;
        
        // Speak feedback
        const feedback = isCorrect 
          ? 'Correct! Say next to continue.' 
          : `Incorrect. The correct answer was option ${currentQ.correctAnswer}. Say next to continue.`;
        voiceService.speak(feedback);
      }
    } else if (['true', 'false'].includes(cmd) && currentQ && currentQ.type === 'tf') {
      const ans = cmd === 'true' ? 'True' : 'False';
      setSelectedOption(ans);
      setIsAnswered(true);
      const isCorrect = ans === currentQ.correctAnswer;
      const feedback = isCorrect 
        ? 'Correct! Say next to continue.' 
        : `Incorrect. The answer is ${currentQ.correctAnswer}. Say next to continue.`;
      voiceService.speak(feedback);
    }
  };

  const handleOptionClick = (opt: string) => {
    setSelectedOption(opt);
    setIsAnswered(true);
    if (isTtsActive && currentQ) {
      const isCorrect = opt === currentQ.correctAnswer;
      voiceService.speak(isCorrect ? 'Correct!' : `Incorrect. The answer is ${currentQ.correctAnswer}`);
    }
  };

  const handleNext = () => {
    voiceService.stopSpeaking();
    if (currentIndex < questions.length - 1) {
      setSelectedOption(null);
      setIsAnswered(false);
      setCurrentIndex((idx) => idx + 1);
    } else {
      setQuizComplete(true);
      voiceService.speak('Quiz completed. Well done!');
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setQuizComplete(false);
    setVoiceLog(['Voice environment restarted.']);
  };

  return (
    <div className="page-container">
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
        {/* Left panel: Active Question Card */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>
              ACCESSIBILITY VOICE MODE (HANDS-FREE)
            </span>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                className="cyber-btn"
                onClick={() => setIsTtsActive(!isTtsActive)}
                style={{ padding: '8px', borderRadius: '50%', borderColor: isTtsActive ? 'var(--accent-indigo)' : 'var(--border-primary)' }}
              >
                {isTtsActive ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>

              <button
                className="cyber-btn"
                onClick={handleToggleStt}
                style={{
                  padding: '8px',
                  borderRadius: '50%',
                  borderColor: isSttActive ? 'var(--accent-cyan)' : 'var(--border-primary)',
                  boxShadow: isSttActive ? '0 0 10px var(--accent-cyan-glow)' : 'none',
                }}
              >
                {isSttActive ? <Mic size={18} className="pulse-glow-element" /> : <MicOff size={18} />}
              </button>
            </div>
          </div>

          {!quizComplete && currentQ ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Question progress */}
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Question {currentIndex + 1} of {questions.length}
              </div>

              {/* Question Text */}
              <h3 style={{ fontSize: '1.25rem', lineHeight: '1.5', fontWeight: 600 }}>{currentQ.questionText}</h3>

              {/* Options */}
              {currentQ.options && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {currentQ.options.map((opt, idx) => {
                    const isSelected = selectedOption === opt;
                    const char = String.fromCharCode(65 + idx);

                    return (
                      <button
                        key={opt}
                        onClick={() => handleOptionClick(opt)}
                        style={{
                          textAlign: 'left',
                          padding: '14px',
                          borderRadius: '8px',
                          border: isSelected ? '1px solid var(--accent-indigo)' : '1px solid var(--border-muted)',
                          backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.1)' : 'var(--bg-secondary)',
                          color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                          cursor: isAnswered ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          gap: '12px',
                          alignItems: 'center',
                        }}
                        disabled={isAnswered}
                      >
                        <span
                          style={{
                            fontWeight: 800,
                            padding: '2px 8px',
                            backgroundColor: 'rgba(255,255,255,0.05)',
                            borderRadius: '4px',
                            fontSize: '0.85rem',
                          }}
                        >
                          Option {char}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Nav controls */}
              <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                <button className="cyber-btn" onClick={() => readQuestionAloud(currentQ)} style={{ flex: 1, justifyContent: 'center' }}>
                  <Volume2 size={16} /> Read Question
                </button>
                <button className="cyber-btn cyber-btn-cyan" onClick={handleNext} style={{ flex: 1, justifyContent: 'center' }}>
                  Next Question <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '16px' }} />
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '12px' }}>Voice Quiz Finished!</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Speech checks and command processing executed flawlessly.</p>
              <button className="cyber-btn" onClick={handleRestart}>
                <RefreshCw size={16} /> Restart Session
              </button>
            </div>
          )}
        </div>

        {/* Right panel: Speech commands and logging monitor */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', height: 'calc(100vh - 140px)' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Mic size={18} /> Voice Log Monitor
          </h3>

          {/* Microphone Animation Wave when active */}
          {isSttActive && (
            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center', alignItems: 'center', height: '30px', margin: '10px 0' }}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  style={{
                    width: '3px',
                    height: '100%',
                    backgroundColor: 'var(--accent-cyan)',
                    borderRadius: '2px',
                    animation: `pulse-glow ${0.5 + i * 0.15}s ease-in-out infinite`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Live Transcript text display */}
          {transcriptText && (
            <div
              style={{
                padding: '10px 14px',
                backgroundColor: 'rgba(6, 182, 212, 0.05)',
                border: '1px solid rgba(6, 182, 212, 0.2)',
                borderRadius: '8px',
                fontSize: '0.85rem',
              }}
            >
              🗣️ <b>Live Spoken Words:</b> "{transcriptText}"
            </div>
          )}

          {/* Voice events stream log */}
          <div
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.2)',
              borderRadius: '8px',
              padding: '16px',
              overflowY: 'auto',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.825rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              border: '1px solid var(--border-muted)',
            }}
          >
            {voiceLog.map((log, index) => (
              <div key={index} style={{ color: log.startsWith('🗣️') ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}>
                {log}
              </div>
            ))}
          </div>

          {/* Commands documentation cheatsheet */}
          <div style={{ padding: '12px', backgroundColor: 'rgba(255,255,255,0.01)', borderRadius: '8px', border: '1px solid var(--border-muted)' }}>
            <h5 style={{ fontFamily: 'var(--font-display)', marginBottom: '6px', fontSize: '0.85rem' }}>🗣️ Spoken Command Shortcuts</h5>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <div>• "Option A / B / C / D"</div>
              <div>• "Next" / "Skip"</div>
              <div>• "Repeat" / "Say again"</div>
              <div>• "Pause" / "Stop"</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
