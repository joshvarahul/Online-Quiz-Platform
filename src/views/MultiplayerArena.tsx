import React, { useState, useEffect } from 'react';
import { Swords, Trophy, Users, Send, Zap, Shield } from 'lucide-react';
import { realtimeService } from '../services/realtimeService';
import { localDb, isSupabaseConfigured } from '../lib/supabase';
import type { QuizRoom, Question } from '../types';

export const MultiplayerArena: React.FC = () => {
  const user = localDb.getUser();
  const [activeStep, setActiveStep] = useState<'lobby' | 'room' | 'battle' | 'results'>('lobby');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [currentRoom, setCurrentRoom] = useState<QuizRoom | null>(null);

  // Battle status variables
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [timerVal, setTimerVal] = useState(15);

  // Emojis and chats
  const [messages, setMessages] = useState<{ username: string; text: string }[]>([
    { username: 'System', text: 'Welcome to the Battle Room! Play nice.' },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [activeEmoji, setActiveEmoji] = useState<string | null>(null);

  useEffect(() => {
    if (!currentRoom) return;

    // Subscribe to room changes
    const handler = (room: QuizRoom, event?: { type: 'chat' | 'emoji'; payload: any }) => {
      setCurrentRoom(room);
      
      if (event) {
        if (event.type === 'chat') {
          setMessages((prev) => [...prev, { username: event.payload.username, text: event.payload.text }]);
        } else if (event.type === 'emoji') {
          setActiveEmoji(event.payload.emoji);
          setTimeout(() => setActiveEmoji(null), 1500);
        }
      }
      
      // Keep state sync
      if (room.status === 'active' && activeStep !== 'battle') {
        setActiveStep('battle');
        startBattleQuestionCycle();
      } else if (room.status === 'completed' && activeStep !== 'results') {
        setActiveStep('results');
        realtimeService.leaveRoom(room.roomCode);
      }
    };

    realtimeService.subscribe(currentRoom.roomCode, handler);

    return () => {
      if (currentRoom) {
        realtimeService.unsubscribe(currentRoom.roomCode, handler);
      }
    };
  }, [currentRoom, activeStep]);

  // Handle question timers in multiplayer
  const startBattleQuestionCycle = () => {
    setTimerVal(15);
    setCurrentQIndex(0);
    setHasAnswered(false);
    setSelectedOption(null);
  };

  useEffect(() => {
    if (activeStep !== 'battle' || quizFinishedCheck()) return;

    const interval = setInterval(() => {
      setTimerVal((t) => {
        if (t <= 1) {
          // Time expired, auto submit if not answered
          if (!hasAnswered) {
            handleAnswerSelect('');
          }
          // Move to next question
          if (currentQIndex < (currentRoom?.quizData.questions.length || 0) - 1) {
            setCurrentQIndex((idx) => idx + 1);
            setHasAnswered(false);
            setSelectedOption(null);
            return 15; // reset timer
          } else {
            clearInterval(interval);
            finishMultiplayerQuiz();
            return 0;
          }
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeStep, currentQIndex, hasAnswered]);

  const quizFinishedCheck = () => {
    if (!currentRoom) return true;
    return currentQIndex >= currentRoom.quizData.questions.length;
  };

  const finishMultiplayerQuiz = () => {
    if (!currentRoom) return;
    
    // Save results to user profile
    const userProfile = localDb.getUser();
    const finalScore = currentRoom.players.find((p) => p.id === user.id)?.score || 0;
    
    userProfile.xp += 50; // multiplayer participation bonus
    userProfile.coins += 20;
    localDb.saveUser(userProfile);

    // Save history
    localDb.saveExamHistory({
      id: `eh-${Date.now()}`,
      userId: user.id,
      examName: `Multiplayer Room Battle`,
      score: finalScore,
      maxScore: currentRoom.quizData.questions.length * 150,
      weakTopics: [],
      strongTopics: ['Multiplayer Tactics'],
      durationSeconds: currentRoom.quizData.questions.length * 15,
      accuracy: 80,
      speed: 10,
      createdAt: new Date().toISOString(),
    });

    setActiveStep('results');
    realtimeService.leaveRoom(currentRoom.roomCode);
  };

  const handleCreateRoom = async () => {
    try {
      const room = await realtimeService.createRoom(user.id, user.username, 'Daily General CS Battle');
      setCurrentRoom(room);
      setActiveStep('room');
    } catch (err: any) {
      alert(err.message || 'Failed to create room.');
    }
  };

  const handleJoinRoom = async () => {
    if (!roomCodeInput) return alert('Please enter room code.');
    try {
      const room = await realtimeService.joinRoom(roomCodeInput, user.id, user.username);
      if (!room) {
        alert('Room not found or game already started!');
        return;
      }
      setCurrentRoom(room);
      setActiveStep('room');
    } catch (err: any) {
      alert(err.message || 'Failed to join room.');
    }
  };

  const handleStartGame = async () => {
    if (!currentRoom) return;
    try {
      await realtimeService.startQuiz(currentRoom.roomCode);
    } catch (err: any) {
      alert(err.message || 'Failed to start game.');
    }
  };

  const handleAnswerSelect = (option: string) => {
    if (hasAnswered || !currentRoom) return;
    setSelectedOption(option);
    setHasAnswered(true);

    const question = currentRoom.quizData.questions[currentQIndex];
    if (question) {
      const isCorrect = option === question.correctAnswer;
      realtimeService.submitPlayerAnswer(
        currentRoom.roomCode,
        user.id,
        isCorrect,
        15 - timerVal
      );
    }
  };

  const triggerPowerUp = (power: 'Shield' | 'Freeze' | 'Double XP') => {
    if (!currentRoom) return;
    realtimeService.activatePowerUp(currentRoom.roomCode, user.id, power);
    setMessages((prev) => [
      ...prev,
      { username: 'System', text: `⚡ ${user.username} activated power-up: ${power}!` },
    ]);
  };

  const triggerEmoji = (emoji: string) => {
    setActiveEmoji(emoji);
    setTimeout(() => setActiveEmoji(null), 1500);

    realtimeService.sendEmoji(currentRoom?.roomCode || '', user.username, emoji);

    // Sync mock bot chats reacting (offline only)
    if (!isSupabaseConfigured) {
      setTimeout(() => {
        const reactions = ['Whoa!', 'No way!', 'Awesome!', 'Calculated.'];
        const botName = currentRoom?.players.find((p) => p.id.startsWith('bot-'))?.username || 'Player2';
        setMessages((prev) => [
          ...prev,
          { username: botName, text: reactions[Math.floor(Math.random() * reactions.length)] || '🔥' },
        ]);
      }, 1000);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !currentRoom) return;
    
    setMessages((prev) => [...prev, { username: user.username, text: chatInput }]);
    realtimeService.sendChat(currentRoom.roomCode, user.username, chatInput);
    setChatInput('');
  };

  const currentQ: Question | undefined = currentRoom?.quizData.questions[currentQIndex];

  return (
    <div className="page-container">
      {/* Visual floating emoji overlay */}
      {activeEmoji && (
        <div
          style={{
            position: 'fixed',
            top: '40%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            fontSize: '5rem',
            zIndex: 1000,
            animation: 'shake-element 0.4s ease-in-out infinite',
            pointerEvents: 'none',
          }}
        >
          {activeEmoji}
        </div>
      )}

      {activeStep === 'lobby' && (
        // MULTIPLAYER LOBBY PANEL
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', maxWidth: '1000px', margin: '40px auto' }}>
          {/* Create room card */}
          <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Swords size={48} style={{ color: 'var(--accent-indigo)', alignSelf: 'center' }} className="pulse-glow-element" />
            <h3 style={{ fontFamily: 'var(--font-display)' }}>Create Custom Battle</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Host a room, receive a 6-digit room code, invite friends, or wait for automated match-making bots to fill the empty seats.
            </p>
            <button className="cyber-btn" onClick={handleCreateRoom} style={{ marginTop: '10px', justifyContent: 'center' }}>
              Create Room
            </button>
          </div>

          {/* Join room card */}
          <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Trophy size={48} style={{ color: 'var(--accent-cyan)', alignSelf: 'center' }} />
            <h3 style={{ fontFamily: 'var(--font-display)' }}>Join Room Code</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Have a code? Enter it below to join the live competitive battle arena.
            </p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              <input
                type="text"
                placeholder="Enter 6-Digit Code"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value)}
                style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '1.1rem' }}
              />
              <button className="cyber-btn cyber-btn-cyan" onClick={handleJoinRoom}>
                Join
              </button>
            </div>
          </div>
        </div>
      )}

      {activeStep === 'room' && currentRoom && (
        // ROOM WAITING LOBBY
        <div className="glass-panel" style={{ padding: '32px', maxWidth: '600px', margin: '30px auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ textAlign: 'center' }}>
            <Users size={36} style={{ color: 'var(--accent-cyan)' }} />
            <h3 style={{ fontFamily: 'var(--font-display)', marginTop: '8px' }}>Waiting Lobby</h3>
            <div
              style={{
                fontSize: '1.6rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--accent-cyan)',
                margin: '12px 0',
                padding: '10px',
                border: '1px dashed var(--border-primary)',
                borderRadius: '8px',
                backgroundColor: 'rgba(0,0,0,0.2)',
              }}
            >
              {currentRoom.roomCode}
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Share this code with your friends to join.</p>
          </div>

          <div>
            <h4 style={{ fontFamily: 'var(--font-display)', marginBottom: '10px', borderBottom: '1px solid var(--border-muted)', paddingBottom: '6px' }}>
              Active Players ({currentRoom.players.length})
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {currentRoom.players.map((p) => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', backgroundColor: 'var(--bg-secondary)', borderRadius: '6px' }}>
                  <span style={{ fontWeight: 600 }}>{p.username}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{p.id === currentRoom.hostId ? 'Host' : 'Ready'}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              className="cyber-btn"
              onClick={async () => {
                await realtimeService.leaveRoom(currentRoom.roomCode);
                setActiveStep('lobby');
              }}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              Leave Room
            </button>
            {currentRoom.hostId === user.id && (
              <button className="cyber-btn cyber-btn-cyan" onClick={handleStartGame} style={{ flex: 1, justifyContent: 'center' }}>
                Start Battle Match
              </button>
            )}
          </div>
        </div>
      )}

      {activeStep === 'battle' && currentRoom && currentQ && (
        // LIVE BATTLE ARENA PAGE
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '24px' }}>
          {/* Left panel: Active Question & Choices */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Question {currentQIndex + 1} of {currentRoom.quizData.questions.length}
              </span>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: timerVal <= 5 ? 'var(--danger)' : 'var(--text-primary)',
                  fontWeight: 700,
                }}
              >
                <Zap size={16} fill={timerVal <= 5 ? 'var(--danger)' : 'none'} />
                <span>Timer: {timerVal}s</span>
              </div>
            </div>

            {/* Timer visual bar */}
            <div style={{ width: '100%', height: '6px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${(timerVal / 15) * 100}%`,
                  height: '100%',
                  backgroundColor: timerVal <= 5 ? 'var(--danger)' : 'var(--accent-cyan)',
                  transition: 'width 1s linear',
                }}
              />
            </div>

            <h3 style={{ fontSize: '1.25rem', lineHeight: '1.5' }}>{currentQ.questionText}</h3>

            {/* Answer buttons */}
            {currentQ.options && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {currentQ.options.map((opt) => {
                  const isSelected = selectedOption === opt;
                  return (
                    <button
                      key={opt}
                      onClick={() => handleAnswerSelect(opt)}
                      style={{
                        textAlign: 'left',
                        padding: '14px',
                        borderRadius: '8px',
                        border: isSelected ? '1px solid var(--accent-cyan)' : '1px solid var(--border-muted)',
                        backgroundColor: isSelected ? 'rgba(6,182,212,0.1)' : 'var(--bg-secondary)',
                        color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                        cursor: hasAnswered ? 'not-allowed' : 'pointer',
                        transition: 'var(--transition-fast)',
                      }}
                      disabled={hasAnswered}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Power-ups Panel */}
            <div style={{ borderTop: '1px solid var(--border-muted)', paddingTop: '16px' }}>
              <h5 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px', color: 'var(--accent-cyan)' }}>🔋 Battle Power-ups</h5>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  className="cyber-btn"
                  onClick={() => triggerPowerUp('Shield')}
                  style={{ flex: 1, justifyContent: 'center', borderColor: 'var(--success)', color: 'var(--success)' }}
                >
                  <Shield size={14} /> Shield (No Deduction)
                </button>
                <button
                  className="cyber-btn"
                  onClick={() => triggerPowerUp('Freeze')}
                  style={{ flex: 1, justifyContent: 'center', borderColor: 'var(--accent-cyan)', color: 'var(--accent-cyan)' }}
                >
                  <Zap size={14} /> Freeze Opponents
                </button>
                <button
                  className="cyber-btn"
                  onClick={() => triggerPowerUp('Double XP')}
                  style={{ flex: 1, justifyContent: 'center', borderColor: 'var(--accent-purple)', color: 'var(--accent-purple)' }}
                >
                  <Trophy size={14} /> Double Score
                </button>
              </div>
            </div>
          </div>

          {/* Right panel: Live Scoreboard, Chat and Reactions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Live Scoreboard */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h4 style={{ fontFamily: 'var(--font-display)', marginBottom: '12px' }}>Live Leaderboard</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {currentRoom.players
                  .sort((a, b) => b.score - a.score)
                  .map((p, idx) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        backgroundColor: p.id === user.id ? 'rgba(99, 102, 241, 0.1)' : 'var(--bg-secondary)',
                        border: p.id === user.id ? '1px solid var(--border-primary)' : '1px solid transparent',
                        borderRadius: '6px',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 800, color: 'var(--text-secondary)' }}>#{idx + 1}</span>
                        <span>{p.username}</span>
                        {p.powerUp && (
                          <span style={{ fontSize: '0.65rem', padding: '1px 4px', backgroundColor: 'var(--accent-cyan)', color: '#000', borderRadius: '3px', fontWeight: 800 }}>
                            {p.powerUp}
                          </span>
                        )}
                      </div>
                      <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>{p.score} pts</strong>
                    </div>
                  ))}
              </div>
            </div>

            {/* Chat & Emojis Panel */}
            <div className="glass-panel" style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              {/* Emojis drawer */}
              <div style={{ display: 'flex', gap: '6px', justifyContent: 'space-between', borderBottom: '1px solid var(--border-muted)', paddingBottom: '10px', marginBottom: '10px' }}>
                {['😀', '🔥', '❄️', '😱', '🤪', '🏆'].map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => triggerEmoji(emoji)}
                    style={{ fontSize: '1.4rem', background: 'transparent', border: 'none', cursor: 'pointer', transition: 'transform 0.1s' }}
                    onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.2)')}
                    onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1.0)')}
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {/* Chat messages */}
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.85rem' }}>
                {messages.map((m, idx) => (
                  <div key={idx}>
                    <b style={{ color: m.username === user.username ? 'var(--accent-indigo)' : m.username === 'System' ? 'var(--warning)' : 'var(--accent-cyan)' }}>
                      {m.username}:
                    </b>{' '}
                    <span style={{ color: 'var(--text-secondary)' }}>{m.text}</span>
                  </div>
                ))}
              </div>

              {/* Input text */}
              <form onSubmit={handleSendChat} style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                <input
                  type="text"
                  placeholder="Send a quick chat..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  style={{ padding: '8px 12px' }}
                />
                <button type="submit" className="cyber-btn" style={{ padding: '8px 12px' }}>
                  <Send size={14} />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {activeStep === 'results' && currentRoom && (
        // BATTLE END RESULTS SCREEN
        <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', maxWidth: '600px', margin: '30px auto' }}>
          <Trophy size={48} style={{ color: 'var(--warning)', alignSelf: 'center', marginBottom: '16px' }} className="pulse-glow-element" />
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem' }}>Match Finished!</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Let's review the final podium standings:</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '30px' }}>
            {currentRoom.players
              .sort((a, b) => b.score - a.score)
              .map((p, idx) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '12px 18px',
                    backgroundColor: idx === 0 ? 'rgba(245, 158, 11, 0.1)' : 'var(--bg-secondary)',
                    border: idx === 0 ? '1px solid var(--warning)' : '1px solid var(--border-muted)',
                    borderRadius: '8px',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '1.2rem', fontWeight: 800, color: idx === 0 ? 'var(--warning)' : 'var(--text-secondary)' }}>
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
                    </span>
                    <span style={{ fontWeight: 600 }}>{p.username}</span>
                  </div>
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: 'var(--accent-cyan)' }}>
                    {p.score} pts
                  </strong>
                </div>
              ))}
          </div>

          <div style={{ display: 'flex', gap: '16px' }}>
            <button className="cyber-btn" onClick={() => setActiveStep('lobby')} style={{ flex: 1, justifyContent: 'center' }}>
              Return to Arena Lobby
            </button>
            <button className="cyber-btn cyber-btn-cyan" onClick={() => alert('Demo share details compiled: Match Result shared!')} style={{ flex: 1, justifyContent: 'center' }}>
              Share Standings
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
