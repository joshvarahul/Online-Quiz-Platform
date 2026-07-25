import React, { useState } from 'react';
import { Search as SearchIcon, HelpCircle, ArrowRight } from 'lucide-react';
import { localDb } from '../lib/supabase';
import type { Question } from '../types';

export const Search: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Question[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSearched(true);

    const txt = query.toLowerCase();
    const questions = localDb.getQuestions();

    // Filter rules
    const filtered = questions.filter((q) => {
      // Query text match
      const textMatch =
        q.questionText.toLowerCase().includes(txt) ||
        q.tags.some((t: string) => t.toLowerCase().includes(txt)) ||
        q.type.toLowerCase().includes(txt);

      // Filter attributes match
      const difficultyMatch = filterDifficulty === 'all' || q.difficulty === filterDifficulty;
      const typeMatch = filterType === 'all' || q.type === filterType;

      return textMatch && difficultyMatch && typeMatch;
    });

    setResults(filtered);
  };

  const handleShortcutClick = (term: string) => {
    setQuery(term);
    // Submit search shortly after populating
    setTimeout(() => {
      const form = document.getElementById('search-form') as HTMLFormElement;
      if (form) form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }, 50);
  };

  return (
    <div className="page-container">
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <SearchIcon size={32} className="text-gradient" /> Global AI Smart Search
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Search naturally across syllabus banks, exam repositories, dynamic flashcards, and custom quizzes.
        </p>
      </div>

      {/* Search Input bar */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <form id="search-form" onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <SearchIcon
              size={20}
              style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Show me easy aptitude questions, Explain binary trees, Find UPSC polity..."
              style={{ paddingLeft: '48px' }}
            />
          </div>
          <button type="submit" className="cyber-btn cyber-btn-cyan" style={{ padding: '12px 28px' }}>
            Search
          </button>
        </form>

        {/* Shortcuts */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', overflowX: 'auto', fontSize: '0.8rem' }}>
          <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Try searching:</span>
          {[
            'Aptitude relative speed',
            'Binary search trees',
            'UPSC Polity Part IV',
            'Database RLS table security',
          ].map((term) => (
            <button
              key={term}
              onClick={() => handleShortcutClick(term)}
              style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--border-muted)',
                color: 'var(--text-secondary)',
                padding: '4px 10px',
                borderRadius: '12px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'var(--transition-fast)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent-indigo)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-muted)')}
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {/* Query Filters */}
      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <div>
          <label>Difficulty Filter</label>
          <select value={filterDifficulty} onChange={(e) => setFilterDifficulty(e.target.value)} style={{ padding: '8px 12px' }}>
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div>
          <label>Question Type</label>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ padding: '8px 12px' }}>
            <option value="all">All Formats</option>
            <option value="mcq">Multiple Choice</option>
            <option value="msq">Multiple Select</option>
            <option value="tf">True / False</option>
            <option value="fib">Fill in Blank</option>
            <option value="coding">Coding Questions</option>
          </select>
        </div>
      </div>

      {/* Search results Grid */}
      {hasSearched && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
            Search Results ({results.length})
          </h3>

          {results.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
              {results.map((q) => (
                <div
                  key={q.id}
                  className="glass-panel"
                  style={{
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '200px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontFamily: 'var(--font-mono)',
                          padding: '2px 6px',
                          backgroundColor: 'rgba(255,255,255,0.05)',
                          borderRadius: '4px',
                        }}
                      >
                        {q.type.toUpperCase()}
                      </span>
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          color: q.difficulty === 'easy' ? 'var(--success)' : q.difficulty === 'medium' ? 'var(--warning)' : 'var(--danger)',
                        }}
                      >
                        {q.difficulty.toUpperCase()}
                      </span>
                    </div>

                    <h4 style={{ fontSize: '0.95rem', fontWeight: 600, lineHeight: '1.4', marginBottom: '10px' }}>{q.questionText}</h4>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <span>Estimated: <b>{q.solvingTimeEstimateSeconds}s</b></span>
                    <button
                      className="cyber-btn"
                      onClick={() => alert(`Launching Practice Session for Question: ${q.id}`)}
                      style={{ padding: '4px 10px', fontSize: '0.75rem', borderColor: 'var(--accent-cyan)' }}
                    >
                      Practice Q <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="glass-panel flex-center" style={{ padding: '60px', flexDirection: 'column', color: 'var(--text-muted)' }}>
              <HelpCircle size={32} />
              <p style={{ marginTop: '10px' }}>No matches found. Refine your query or check your filters.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
