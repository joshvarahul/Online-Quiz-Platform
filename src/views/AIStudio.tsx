import React, { useState } from 'react';
import {
  Sparkles,
  FileText,
  Link2,
  Settings,
  BookOpen,
  Edit2,
  CheckCircle,
  FileCheck,
  Network
} from 'lucide-react';
import { aiService } from '../services/aiService';
import type { GeneratedQuizResult } from '../services/aiService';
import { localDb } from '../lib/supabase';
import type { Question, QuestionType, BloomLevel } from '../types';

export const AIStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'generate' | 'notes'>('generate');
  const [sourceType, setSourceType] = useState<'text' | 'file' | 'url'>('text');
  const [inputText, setInputText] = useState('');
  const [urlLink, setUrlLink] = useState('');
  const [docName, setDocName] = useState('My Lecture Notes');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [numQuestions, setNumQuestions] = useState(5);

  // Selected Bloom Taxonomy
  const [bloomTaxonomy, setBloomTaxonomy] = useState<BloomLevel[]>([
    'remembering',
    'understanding',
    'applying',
  ]);

  // Selected Question formats
  const [qTypes, setQTypes] = useState<QuestionType[]>(['mcq', 'tf', 'fib', 'match', 'coding']);

  // Loading & Generation states
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressLogs, setProgressLogs] = useState<string[]>([]);
  const [generatedResult, setGeneratedResult] = useState<GeneratedQuizResult | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);

  // Notes state
  const [notesTitle, setNotesTitle] = useState('Data Structure Basics');
  const [notesContent, setNotesContent] = useState('');
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
  const [notesInsights, setNotesInsights] = useState<any | null>(null);

  const toggleBloom = (level: BloomLevel) => {
    if (bloomTaxonomy.includes(level)) {
      setBloomTaxonomy(bloomTaxonomy.filter((b) => b !== level));
    } else {
      setBloomTaxonomy([...bloomTaxonomy, level]);
    }
  };

  const toggleQType = (type: QuestionType) => {
    if (qTypes.includes(type)) {
      setQTypes(qTypes.filter((t) => t !== type));
    } else {
      setQTypes([...qTypes, type]);
    }
  };

  const handleGenerateQuiz = async () => {
    if (sourceType === 'text' && !inputText) return alert('Please enter plain text.');
    if (sourceType === 'url' && !urlLink) return alert('Please enter a valid URL.');

    setIsGenerating(true);
    setGeneratedResult(null);
    setProgressLogs([]);

    const logs = [
      '🔍 Detecting document language and structure...',
      '📑 Extracting core concepts and headings...',
      '🧬 Formulating topic-wise questions based on difficulty configurations...',
      '🎯 Validating Bloom\'s Taxonomy mappings and parameters...',
      '✨ Generating hints, step-by-step explanations, and tag metadata...',
      '🎉 Quiz generated successfully!'
    ];

    for (let i = 0; i < logs.length; i++) {
      await new Promise((r) => setTimeout(r, 600));
      setProgressLogs((prev) => [...prev, logs[i] || '']);
    }

    const payload = sourceType === 'text' ? inputText : sourceType === 'url' ? urlLink : 'Document File Content';
    const result = await aiService.generateQuiz(payload, {
      difficulty,
      bloomTaxonomy,
      questionTypes: qTypes,
      numQuestions,
    });

    setGeneratedResult(result);
    setIsGenerating(false);
  };

  const handleEditQuestion = (id: string, updatedField: Partial<Question>) => {
    if (!generatedResult) return;
    const updatedQuestions = generatedResult.questions.map((q) => {
      if (q.id === id) {
        return { ...q, ...updatedField };
      }
      return q;
    });
    setGeneratedResult({
      ...generatedResult,
      questions: updatedQuestions,
    });
  };

  const handlePublishQuiz = () => {
    if (!generatedResult) return;

    const quizRoomData = {
      title: `${docName} (${difficulty.toUpperCase()} AI-Quiz)`,
      questions: generatedResult.questions,
    };

    localDb.saveCustomQuiz(quizRoomData);

    // Give user XP reward
    const user = localDb.getUser();
    user.xp += 25;
    user.coins += 10;
    localDb.saveUser(user);

    alert(`Quiz successfully published!\nSaved ${generatedResult.questions.length} questions to your Question Bank.\nXP gained: +25 | Coins: +10!`);
    setGeneratedResult(null);
    setInputText('');
    setUrlLink('');
  };

  const handleGenerateNotes = async () => {
    if (!notesContent) return alert('Please input note content.');
    setIsGeneratingNotes(true);
    setNotesInsights(null);

    const insights = await aiService.generateNotesInsights(notesTitle, notesContent);
    setNotesInsights(insights);
    setIsGeneratingNotes(false);
  };

  return (
    <div className="page-container">
      <div className="tabs-header">
        <button className={`tab-btn ${activeTab === 'generate' ? 'active' : ''}`} onClick={() => setActiveTab('generate')}>
          AI Quiz Generator
        </button>
        <button className={`tab-btn ${activeTab === 'notes' ? 'active' : ''}`} onClick={() => setActiveTab('notes')}>
          AI Notes Summarizer & Roadmaps
        </button>
      </div>

      {activeTab === 'generate' ? (
        // QUIZ GENERATOR PANEL
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {!generatedResult && !isGenerating ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
              {/* Left Column: Material Input */}
              <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BookOpen size={20} className="text-gradient" /> Source Material Input
                </h3>

                <div>
                  <label>Document / Quiz Title</label>
                  <input type="text" value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="e.g. Lecture 4: Binary Trees" />
                </div>

                <div>
                  <label>Select Material Type</label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      className="cyber-btn"
                      onClick={() => setSourceType('text')}
                      style={{ flex: 1, backgroundColor: sourceType === 'text' ? 'rgba(99, 102, 241, 0.2)' : 'transparent' }}
                    >
                      <FileText size={16} /> Plain Text
                    </button>
                    <button
                      className="cyber-btn"
                      onClick={() => setSourceType('file')}
                      style={{ flex: 1, backgroundColor: sourceType === 'file' ? 'rgba(99, 102, 241, 0.2)' : 'transparent' }}
                    >
                      <FileCheck size={16} /> Doc/PDF File
                    </button>
                    <button
                      className="cyber-btn"
                      onClick={() => setSourceType('url')}
                      style={{ flex: 1, backgroundColor: sourceType === 'url' ? 'rgba(99, 102, 241, 0.2)' : 'transparent' }}
                    >
                      <Link2 size={16} /> Web URL
                    </button>
                  </div>
                </div>

                {sourceType === 'text' && (
                  <div>
                    <label>Paste Lecture Notes / Plain Text Content</label>
                    <textarea
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder="Paste research paper segments, chapter texts, or classroom notes here (minimum 20 words)..."
                      style={{ minHeight: '180px' }}
                    />
                  </div>
                )}

                {sourceType === 'file' && (
                  <div
                    style={{
                      border: '2px dashed var(--border-primary)',
                      borderRadius: '12px',
                      padding: '40px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      backgroundColor: 'rgba(255,255,255,0.01)',
                    }}
                    onClick={() => alert('Demo PDF/Doc/PPTX upload: File "lecture_slides.pptx" detected. Reading metadata...')}
                  >
                    <FileText size={48} style={{ color: 'var(--accent-indigo)', marginBottom: '12px' }} />
                    <p style={{ fontWeight: 600 }}>Click to browse or drag & drop files</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Supports PDF, DOCX, PPTX, Markdown or Text files up to 25MB
                    </p>
                  </div>
                )}

                {sourceType === 'url' && (
                  <div>
                    <label>Article or Documentation URL</label>
                    <input
                      type="text"
                      value={urlLink}
                      onChange={(e) => setUrlLink(e.target.value)}
                      placeholder="https://wikipedia.org/wiki/Binary_search_algorithm"
                    />
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                      ExamVerse AI will scrape, clean, and extract questions directly from this website.
                    </p>
                  </div>
                )}

                <button className="cyber-btn" onClick={handleGenerateQuiz} style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }}>
                  <Sparkles size={18} /> Generate AI Quiz
                </button>
              </div>

              {/* Right Column: Configurations */}
              <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Settings size={20} /> Generation Settings
                </h3>

                <div>
                  <label>Difficulty Preference</label>
                  <select value={difficulty} onChange={(e: any) => setDifficulty(e.target.value)}>
                    <option value="easy">Easy (Conceptual / Remembering)</option>
                    <option value="medium">Medium (Analytical / Applying)</option>
                    <option value="hard">Hard (Advanced / Creating & Evaluating)</option>
                  </select>
                </div>

                <div>
                  <label>Number of Questions</label>
                  <input type="number" min={1} max={25} value={numQuestions} onChange={(e) => setNumQuestions(Number(e.target.value))} />
                </div>

                <div>
                  <label>Bloom's Taxonomy Coverage</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '6px' }}>
                    {(['remembering', 'understanding', 'applying', 'analyzing', 'evaluating', 'creating'] as BloomLevel[]).map((level) => (
                      <label key={level} className="checkbox-label" style={{ textTransform: 'capitalize' }}>
                        <input type="checkbox" checked={bloomTaxonomy.includes(level)} onChange={() => toggleBloom(level)} />
                        <span style={{ fontSize: '0.85rem' }}>{level}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label>Question Formats to Include</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '6px' }}>
                    {[
                      { type: 'mcq', label: 'Multiple Choice' },
                      { type: 'msq', label: 'Multiple Select' },
                      { type: 'tf', label: 'True / False' },
                      { type: 'fib', label: 'Fill in Blank' },
                      { type: 'match', label: 'Match Matrix' },
                      { type: 'coding', label: 'Coding Snippet' },
                      { type: 'numerical', label: 'Numerical' },
                      { type: 'case_study', label: 'Case Study' },
                    ].map((item) => (
                      <label key={item.type} className="checkbox-label">
                        <input type="checkbox" checked={qTypes.includes(item.type as QuestionType)} onChange={() => toggleQType(item.type as QuestionType)} />
                        <span style={{ fontSize: '0.85rem' }}>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : isGenerating ? (
            // PROGRESS LOGS LOADER
            <div className="glass-panel flex-center" style={{ padding: '60px', flexDirection: 'column', gap: '20px' }}>
              <div
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  border: '3px solid var(--border-primary)',
                  borderTopColor: 'var(--accent-indigo)',
                  animation: 'spin-wheel 1.2s linear infinite',
                }}
              />
              <h3 style={{ fontFamily: 'var(--font-display)' }}>ExamVerse AI is generating your assessment...</h3>
              <div
                style={{
                  width: '100%',
                  maxWidth: '500px',
                  backgroundColor: 'rgba(255,255,255,0.02)',
                  borderRadius: '10px',
                  padding: '16px',
                  border: '1px solid var(--border-muted)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  textAlign: 'left',
                }}
              >
                {progressLogs.map((log, index) => (
                  <div key={index} style={{ fontSize: '0.85rem', color: index === progressLogs.length - 1 ? 'var(--accent-cyan)' : 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    {log}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            // GENERATED RESULT & EDITING SCREEN
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="glass-panel" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontFamily: 'var(--font-display)' }}>Generated: {docName}</h3>
                  <div style={{ display: 'flex', gap: '16px', marginTop: '6px', fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                    <span>Language: <b>{generatedResult?.language}</b></span>
                    <span>Concepts: <b>{generatedResult?.concepts.join(', ')}</b></span>
                    <span>Difficulty: <b>{difficulty.toUpperCase()}</b></span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button className="cyber-btn" onClick={() => setGeneratedResult(null)}>
                    Discard
                  </button>
                  <button className="cyber-btn cyber-btn-cyan" onClick={handlePublishQuiz}>
                    <CheckCircle size={16} /> Publish to Bank
                  </button>
                </div>
              </div>

              {/* Questions Edit Form */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {generatedResult?.questions.map((q, idx) => (
                  <div key={q.id} className="glass-panel" style={{ padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontFamily: 'var(--font-mono)',
                          padding: '2px 8px',
                          backgroundColor: 'rgba(99, 102, 241, 0.1)',
                          border: '1px solid var(--accent-indigo)',
                          borderRadius: '4px',
                        }}
                      >
                        Q{idx + 1} - {q.type.toUpperCase()} ({q.bloomTaxonomy.toUpperCase()})
                      </span>

                      <button
                        className="cyber-btn"
                        style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                        onClick={() => setEditingQuestionId(editingQuestionId === q.id ? null : q.id)}
                      >
                        <Edit2 size={12} /> {editingQuestionId === q.id ? 'Save Changes' : 'Edit Question'}
                      </button>
                    </div>

                    {editingQuestionId === q.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div>
                          <label>Question Prompt</label>
                          <textarea value={q.questionText} onChange={(e) => handleEditQuestion(q.id, { questionText: e.target.value })} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                          <div>
                            <label>Marks</label>
                            <input type="number" value={q.marks} onChange={(e) => handleEditQuestion(q.id, { marks: Number(e.target.value) })} />
                          </div>
                          <div>
                            <label>Solving Time (seconds)</label>
                            <input
                              type="number"
                              value={q.solvingTimeEstimateSeconds}
                              onChange={(e) => handleEditQuestion(q.id, { solvingTimeEstimateSeconds: Number(e.target.value) })}
                            />
                          </div>
                        </div>
                        <div>
                          <label>Correct Answer Definition</label>
                          <input type="text" value={q.correctAnswer} onChange={(e) => handleEditQuestion(q.id, { correctAnswer: e.target.value })} />
                        </div>
                      </div>
                    ) : (
                      <div>
                        <p style={{ fontWeight: 600, fontSize: '1.05rem', marginBottom: '10px' }}>{q.questionText}</p>
                        {q.options && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                            {q.options.map((opt, oIdx) => (
                              <div
                                key={oIdx}
                                style={{
                                  padding: '8px 12px',
                                  backgroundColor: 'rgba(255,255,255,0.01)',
                                  border: '1px solid var(--border-muted)',
                                  borderRadius: '6px',
                                }}
                              >
                                {opt}
                              </div>
                            ))}
                          </div>
                        )}
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', gap: '20px' }}>
                          <span>Marks: <b>{q.marks}</b></span>
                          <span>Time: <b>{q.solvingTimeEstimateSeconds}s</b></span>
                          <span>Ans: <b style={{ color: 'var(--success)' }}>{String(q.correctAnswer)}</b></span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        // NOTES & ROADMAPS PANEL
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px' }}>
          {/* Notes Input Panel */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={20} className="text-gradient" /> Input Study Notes
            </h3>

            <div>
              <label>Topic / Concept Title</label>
              <input type="text" value={notesTitle} onChange={(e) => setNotesTitle(e.target.value)} />
            </div>

            <div>
              <label>Raw Notes Content</label>
              <textarea
                value={notesContent}
                onChange={(e) => setNotesContent(e.target.value)}
                placeholder="Paste class lecture content, textbook paragraphs, code structures, or formulas..."
                style={{ minHeight: '200px' }}
              />
            </div>

            <button className="cyber-btn" onClick={handleGenerateNotes} style={{ width: '100%', justifyContent: 'center' }} disabled={isGeneratingNotes}>
              <Sparkles size={16} /> Generate AI Cheat Sheets & Map
            </button>
          </div>

          {/* AI Insights & Summaries Panel */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            {isGeneratingNotes ? (
              <div className="flex-center" style={{ height: '300px', flexDirection: 'column', gap: '16px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    border: '3px solid var(--border-primary)',
                    borderTopColor: 'var(--accent-cyan)',
                    animation: 'spin-wheel 1.2s linear infinite',
                  }}
                />
                <p>AI is distilling notes and planning roadmaps...</p>
              </div>
            ) : notesInsights ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <h3 style={{ fontFamily: 'var(--font-display)' }}>Distilled Summary: {notesTitle}</h3>
                
                <div style={{ padding: '12px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-muted)' }}>
                  <p style={{ fontSize: '0.9rem', lineHeight: '1.4', color: 'var(--text-secondary)' }}>{notesInsights.summary}</p>
                </div>

                <div>
                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', marginBottom: '8px', color: 'var(--accent-cyan)' }}>
                    🔑 Key Takeaways
                  </h4>
                  <ul style={{ paddingLeft: '20px', fontSize: '0.875rem', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {notesInsights.keyPoints.map((pt: string, idx: number) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', marginBottom: '8px', color: 'var(--accent-purple)' }}>
                    📊 Formula Sheets
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {notesInsights.formulas.map((form: string, idx: number) => (
                      <span
                        key={idx}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: 'rgba(139, 92, 246, 0.1)',
                          border: '1px solid rgba(139, 92, 246, 0.2)',
                          borderRadius: '6px',
                          fontSize: '0.85rem',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {form}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Network size={16} /> Mind Map Structure
                  </h4>
                  <div style={{ padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border-primary)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                    <div>📂 {notesInsights.mindMap.name}</div>
                    {notesInsights.mindMap.children.map((c: any, i: number) => (
                      <div key={i} style={{ paddingLeft: '20px', borderLeft: '1px dashed var(--border-muted)', marginLeft: '10px', marginTop: '4px' }}>
                        🌿 {c.name}
                        {c.children && c.children.map((sub: any, si: number) => (
                          <div key={si} style={{ paddingLeft: '20px', color: 'var(--text-secondary)' }}>
                            🔹 {sub.name}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-center" style={{ height: '300px', flexDirection: 'column', color: 'var(--text-muted)' }}>
                <Sparkles size={36} style={{ marginBottom: '10px' }} />
                <p>Distilled summaries, formulas, and conceptual node roadmaps will render here.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
