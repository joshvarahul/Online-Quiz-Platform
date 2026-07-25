import React, { useState } from 'react';
import {
  Bot,
  Send,
  Layers,
  Shuffle,
  Star
} from 'lucide-react';
import { localDb } from '../lib/supabase';
import type { Flashcard } from '../types';

export const AITutor: React.FC = () => {
  const [messages, setMessages] = useState<{ sender: 'user' | 'tutor'; text: string; time: string }[]>([
    {
      sender: 'tutor',
      text: 'Hello! I am your ExamVerse AI Tutor. I track your performance and note archives. Ask me to teach topics, build study plans, explain mistakes, or write mnemonics!',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState('');
  
  // Flashcards state
  const [flashcards, setFlashcards] = useState<Flashcard[]>(localDb.getFlashcards());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg = {
      sender: 'user' as const,
      text: inputText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    const query = inputText;
    setInputText('');

    // Simulate AI response based on query
    setTimeout(() => {
      let replyText = '';
      const text = query.toLowerCase();

      if (text.includes('polity') || text.includes('dpsp') || text.includes('directive')) {
        replyText = 'Directive Principles of State Policy (DPSPs) are Part IV (Articles 36-51) of the Indian Constitution. \n\n💡 Mnemonic: Part IV = "Directives" (Four letters in "Part" - Part IV). DPSPs are non-justiciable (Article 37) meaning they cannot be sued in court, but serve as guides for building a welfare state.';
      } else if (text.includes('binary') || text.includes('bst') || text.includes('tree')) {
        replyText = 'To validate a Binary Search Tree (BST), every node must fall within a strict boundary (Low, High). \n\nRecursive Rule:\n- Left children: upper limit = node.val\n- Right children: lower limit = node.val\n\nComplexity: O(N) time and O(H) call stack space.';
      } else if (text.includes('mnemonic') || text.includes('trick')) {
        replyText = 'Here is a mnemonic for Big-O complexity ranking:\n"Only Little Owls Never Nap Quad-weekly"\n\nO(1) < O(log N) < O(N) < O(N log N) < O(N^2)';
      } else if (text.includes('study plan') || text.includes('roadmap')) {
        replyText = 'Based on your recent scores, I have updated your UPSC study plan: \n\n1️⃣ Practice Aptitude Ratio equations (1h today)\n2️⃣ Read fundamental rights Part III (2h tomorrow)\n3️⃣ Attempt the Adaptive Quiz level 2 (Friday)';
      } else if (text.includes('flashcard') || text.includes('cards')) {
        replyText = 'I have updated your flashcard deck with 2 new cards from your recent tree search logs! Check the Flashcards panel on the right.';
        // Add card
        const updated = [
          ...flashcards,
          {
            id: `fc-${Date.now()}`,
            userId: 'mock-user-123',
            question: 'What is the worst-case time complexity of Quick Sort?',
            answer: 'O(N^2) when the pivot selection divides elements into highly unbalanced splits (e.g. sorted arrays).',
            topic: 'Computer Science',
            nextReview: new Date().toISOString(),
            intervalDays: 1,
            easeFactor: 2.5,
            repetitions: 0,
            isFavorite: false,
          },
        ];
        setFlashcards(updated);
        localDb.saveFlashcards(updated);
      } else {
        replyText = `Understood. I will analyze your topic logs for "${query}". Your mastery stands at 82% overall. Recommending a short quiz on this topic to calibrate our learning path.`;
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: 'tutor' as const,
          text: replyText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }, 1000);
  };

  const handleShortcutClick = (prompt: string) => {
    setInputText(prompt);
    // short delay to let input populate before auto-sending
    setTimeout(() => {
      const btn = document.getElementById('chat-send-btn');
      if (btn) btn.click();
    }, 50);
  };

  // Spaced Repetition scheduler
  const rateFlashcard = (rating: 'easy' | 'medium' | 'hard') => {
    if (flashcards.length === 0) return;
    
    const updated = [...flashcards];
    const card = updated[currentIndex];
    
    if (card) {
      let addDays = 1;
      if (rating === 'easy') {
        addDays = 4;
        card.easeFactor = Number(card.easeFactor) + 0.15;
      } else if (rating === 'medium') {
        addDays = 2;
      } else {
        addDays = 1;
        card.easeFactor = Math.max(1.3, Number(card.easeFactor) - 0.15);
      }

      card.repetitions += 1;
      card.nextReview = new Date(Date.now() + addDays * 24 * 60 * 60 * 1000).toISOString();
      card.intervalDays = addDays;

      setFlashcards(updated);
      localDb.saveFlashcards(updated);
      alert(`Card rated: ${rating.toUpperCase()}. Review scheduled in ${addDays} days!`);
    }

    // Move to next card
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((idx) => (idx + 1) % flashcards.length);
    }, 200);
  };

  const toggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (flashcards.length === 0) return;
    const updated = [...flashcards];
    const card = updated[currentIndex];
    if (card) {
      card.isFavorite = !card.isFavorite;
      setFlashcards(updated);
      localDb.saveFlashcards(updated);
    }
  };

  const shuffleCards = () => {
    const shuffled = [...flashcards].sort(() => Math.random() - 0.5);
    setFlashcards(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const currentCard = flashcards[currentIndex];

  return (
    <div className="page-container">
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
        {/* Left Column: Tutor Chat */}
        <div className="glass-panel" style={{ height: 'calc(100vh - 140px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Chat Header */}
          <div style={{ padding: '20px', borderBottom: '1px solid var(--border-muted)', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', backgroundColor: 'rgba(99,102,241,0.1)', borderRadius: '50%', color: 'var(--accent-indigo)' }}>
              <Bot size={20} />
            </div>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>Personalized AI Study Tutor</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Answers contextually based on your profile history.</p>
            </div>
          </div>

          {/* Messages body */}
          <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: '12px',
                    fontSize: '0.925rem',
                    lineHeight: '1.5',
                    backgroundColor: msg.sender === 'user' ? 'var(--accent-indigo)' : 'var(--bg-secondary)',
                    color: '#fff',
                    border: msg.sender === 'user' ? 'none' : '1px solid var(--border-primary)',
                    whiteSpace: 'pre-line',
                  }}
                >
                  {msg.text}
                </div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start' }}>
                  {msg.time}
                </span>
              </div>
            ))}
          </div>

          {/* Shortcuts panel */}
          <div style={{ padding: '10px 20px', display: 'flex', gap: '8px', overflowX: 'auto', borderTop: '1px solid var(--border-muted)' }}>
            {[
              'Explain Binary Trees',
              'Give Polity Mnemonics',
              'Summarize notes',
              'Generate study plan',
              'Create flashcards'
            ].map((shortcut) => (
              <button
                key={shortcut}
                onClick={() => handleShortcutClick(shortcut)}
                style={{
                  fontSize: '0.75rem',
                  padding: '6px 12px',
                  borderRadius: '15px',
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--border-muted)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'var(--transition-fast)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--text-primary)';
                  e.currentTarget.style.borderColor = 'var(--accent-indigo)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-secondary)';
                  e.currentTarget.style.borderColor = 'var(--border-muted)';
                }}
              >
                {shortcut}
              </button>
            ))}
          </div>

          {/* Input text form */}
          <form onSubmit={handleSendMessage} style={{ padding: '20px', display: 'flex', gap: '10px', borderTop: '1px solid var(--border-muted)' }}>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask the Tutor anything..."
              style={{ flex: 1 }}
            />
            <button id="chat-send-btn" type="submit" className="cyber-btn" style={{ padding: '12px' }}>
              <Send size={18} />
            </button>
          </form>
        </div>

        {/* Right Column: Flashcards spaced repetition */}
        <div className="glass-panel" style={{ height: 'calc(100vh - 140px)', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={20} className="text-gradient" /> Smart Flashcards
            </h3>
            <button className="cyber-btn" onClick={shuffleCards} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
              <Shuffle size={14} /> Shuffle
            </button>
          </div>

          {currentCard ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              {/* Flashcard Body (Flip Card mechanism) */}
              <div
                onClick={() => setIsFlipped(!isFlipped)}
                style={{
                  flex: 1,
                  backgroundColor: 'var(--bg-secondary)',
                  border: isFlipped ? '1px solid var(--accent-indigo)' : '1px solid var(--border-primary)',
                  borderRadius: '16px',
                  padding: '30px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'transform 0.4s ease',
                  boxShadow: isFlipped ? '0 0 15px var(--accent-indigo-glow)' : 'none',
                }}
              >
                {/* Header elements inside card */}
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                  <span>📚 Topic: <b>{currentCard.topic}</b></span>
                  <button onClick={toggleFavorite} style={{ background: 'transparent', border: 'none', color: currentCard.isFavorite ? 'var(--warning)' : 'var(--text-muted)', cursor: 'pointer' }}>
                    <Star size={18} fill={currentCard.isFavorite ? 'var(--warning)' : 'none'} />
                  </button>
                </div>

                {/* Question / Answer */}
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  {!isFlipped ? (
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {currentCard.question}
                    </h3>
                  ) : (
                    <p style={{ fontSize: '1.05rem', lineHeight: '1.5', color: 'var(--text-secondary)' }}>
                      {currentCard.answer}
                    </p>
                  )}
                </div>

                {/* Click to flip tip */}
                <span style={{ alignSelf: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {isFlipped ? 'Click card to view question' : 'Click card to reveal answer'}
                </span>
              </div>

              {/* Spaced repetition scoring buttons */}
              {isFlipped ? (
                <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Rate your recall difficulty:</label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      className="cyber-btn"
                      onClick={() => rateFlashcard('hard')}
                      style={{ flex: 1, borderColor: 'var(--danger)', color: 'var(--danger)', justifyContent: 'center' }}
                    >
                      Hard (1d review)
                    </button>
                    <button
                      className="cyber-btn"
                      onClick={() => rateFlashcard('medium')}
                      style={{ flex: 1, borderColor: 'var(--warning)', color: 'var(--warning)', justifyContent: 'center' }}
                    >
                      Medium (2d review)
                    </button>
                    <button
                      className="cyber-btn"
                      onClick={() => rateFlashcard('easy')}
                      style={{ flex: 1, borderColor: 'var(--success)', color: 'var(--success)', justifyContent: 'center' }}
                    >
                      Easy (4d review)
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ height: '70px' }} /> // spacer
              )}
            </div>
          ) : (
            <div className="flex-center" style={{ flex: 1, color: 'var(--text-muted)' }}>
              <Layers size={36} />
              <p style={{ marginTop: '10px' }}>No flashcards left! Ask AI Tutor to "Create flashcards" from notes.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
