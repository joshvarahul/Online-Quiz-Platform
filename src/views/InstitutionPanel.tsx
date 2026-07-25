import React, { useState } from 'react';
import {
  Building2,
  Users,
  ClipboardList,
  Plus,
  Mail,
  CheckCircle,
  Search,
  Trash2,
  PlusCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Database
} from 'lucide-react';
import { localDb } from '../lib/supabase';

export const InstitutionPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'roster' | 'qbank'>('roster');
  
  // Organization Roster states
  const [orgName] = useState('IIT Bangalore Preparatory');
  const [students, setStudents] = useState([
    { id: 'st-01', name: 'Rohan Sharma', email: 'rohan@iit.edu', class: 'Section A', status: 'Active' },
    { id: 'st-02', name: 'Aditi Verma', email: 'aditi@iit.edu', class: 'Section A', status: 'Active' },
    { id: 'st-03', name: 'Vikram Malhotra', email: 'vikram@iit.edu', class: 'Section B', status: 'Pending Invitation' },
  ]);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteClass, setInviteClass] = useState('Section A');
  const [quizzes] = useState(localDb.getCustomQuizzes());
  const [assignedQuiz, setAssignedQuiz] = useState('');
  const [assignedClass, setAssignedClass] = useState('Section A');

  // Question Bank states
  const [questions, setQuestions] = useState<any[]>(localDb.getQuestions());
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTopic, setFilterTopic] = useState('All');
  const [filterDifficulty, setFilterDifficulty] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Add Question form states
  const [newQText, setNewQText] = useState('');
  const [newQTopic, setNewQTopic] = useState('Aptitude');
  const [newQDifficulty, setNewQDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [newQOptA, setNewQOptA] = useState('');
  const [newQOptB, setNewQOptB] = useState('');
  const [newQOptC, setNewQOptC] = useState('');
  const [newQOptD, setNewQOptD] = useState('');
  const [newQCorrect, setNewQCorrect] = useState('');
  const [newQExplanation, setNewQExplanation] = useState('');

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;

    const newStudent = {
      id: `st-${Date.now()}`,
      name: inviteEmail.split('@')[0] || 'New Student',
      email: inviteEmail,
      class: inviteClass,
      status: 'Pending Invitation',
    };

    setStudents([...students, newStudent]);
    setInviteEmail('');
    alert(`Invitation sent to ${inviteEmail}!`);
  };

  const handleAssignQuiz = () => {
    if (!assignedQuiz) return alert('Please select a quiz to assign.');
    // Trigger test assignment in local database
    const assignedTest = {
      id: `t-${Date.now()}`,
      title: `Assigned: ${assignedQuiz}`,
      topic: assignedQuiz.includes('Aptitude') ? 'Aptitude' : assignedQuiz.includes('Police') ? 'Police Exam' : 'IAS Exam',
      difficulty: 'medium',
      assignedTo: assignedClass === 'All Classrooms' ? 'student' : 'police_aspirant',
      assignedBy: 'admin',
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    localDb.assignTest(assignedTest);
    alert(`Successfully assigned quiz to ${assignedClass}!`);
  };

  // Add Question Handler
  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQText || !newQOptA || !newQOptB || !newQCorrect) {
      alert('Please fill out all required fields.');
      return;
    }

    const options = [newQOptA, newQOptB];
    if (newQOptC) options.push(newQOptC);
    if (newQOptD) options.push(newQOptD);

    if (!options.includes(newQCorrect)) {
      alert('Correct answer must match one of the option values.');
      return;
    }

    const newQ = {
      id: `q-custom-${Date.now()}`,
      type: 'mcq',
      questionText: newQText,
      options,
      correctAnswer: newQCorrect,
      explanation: {
        steps: [newQExplanation || 'Review the options carefully.'],
        whyCorrect: `The correct selection is ${newQCorrect}.`,
        whyIncorrect: {},
        concepts: [newQTopic],
        tips: [],
        memoryTricks: [],
        formulas: [],
        externalReferences: [],
        similarQuestionsIds: []
      },
      hints: ['Choose carefully.'],
      tags: [`${newQTopic} Preparation`, newQTopic, newQDifficulty],
      difficulty: newQDifficulty,
      solvingTimeEstimateSeconds: 60,
      marks: newQDifficulty === 'easy' ? 2 : newQDifficulty === 'medium' ? 3 : 4,
      bloomTaxonomy: newQDifficulty === 'easy' ? 'remembering' : newQDifficulty === 'medium' ? 'understanding' : 'analyzing'
    };

    localDb.saveQuestion(newQ);
    const updatedQs = localDb.getQuestions();
    setQuestions(updatedQs);
    
    // Clear form
    setNewQText('');
    setNewQOptA('');
    setNewQOptB('');
    setNewQOptC('');
    setNewQOptD('');
    setNewQCorrect('');
    setNewQExplanation('');

    alert('Question added successfully to the central bank!');
  };

  // Delete Question Handler
  const handleDeleteQuestion = (id: string) => {
    if (window.confirm('Are you sure you want to delete this question from the bank?')) {
      localDb.deleteQuestion(id);
      setQuestions(localDb.getQuestions());
    }
  };

  // Reset Bank Handler
  const handleResetBank = () => {
    if (window.confirm('This will restore the default 750 database questions and wipe custom questions. Proceed?')) {
      localDb.resetQuestions();
      setQuestions(localDb.getQuestions());
      setCurrentPage(1);
    }
  };

  // Filtering Logic
  const filteredQuestions = questions.filter((q) => {
    const textMatch = q.questionText.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      q.id.toLowerCase().includes(searchTerm.toLowerCase());
    
    const topicMatch = filterTopic === 'All' || 
                       q.tags.some((tag: string) => tag.toLowerCase().includes(filterTopic.toLowerCase())) ||
                       q.questionText.toLowerCase().includes(filterTopic.toLowerCase());
                       
    const diffMatch = filterDifficulty === 'All' || q.difficulty === filterDifficulty;

    return textMatch && topicMatch && diffMatch;
  });

  // Pagination Logic
  const totalPages = Math.ceil(filteredQuestions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentQuestionsSlice = filteredQuestions.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Building2 size={32} className="text-gradient" /> Institution & Faculty Panel
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Manage student rosters, assign AI-generated tests, and configure the central questions bank repository.
          </p>
        </div>

        {/* Tab Switch Buttons */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            className={`cyber-btn ${activeTab === 'roster' ? 'cyber-btn-indigo' : ''}`}
            onClick={() => setActiveTab('roster')}
          >
            <Users size={16} /> Roster & Assignments
          </button>
          <button 
            className={`cyber-btn ${activeTab === 'qbank' ? 'cyber-btn-cyan' : ''}`}
            onClick={() => setActiveTab('qbank')}
          >
            <Database size={16} /> Central Question Bank ({questions.length})
          </button>
        </div>
      </div>

      {activeTab === 'roster' ? (
        // TAB 1: ROSTER & ASSIGNMENTS
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
          {/* Student Roster */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={20} /> Student Roster ({orgName})
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Max Limit: 50 Students</span>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Class/Section</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((st) => (
                    <tr key={st.id}>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{st.id.slice(0, 5)}</td>
                      <td>
                        <div><b>{st.name}</b></div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{st.email}</div>
                      </td>
                      <td>{st.class}</td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            backgroundColor: st.status === 'Active' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                            color: st.status === 'Active' ? 'var(--success)' : 'var(--warning)',
                          }}
                        >
                          {st.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Action Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Invite Student form */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h4 style={{ fontFamily: 'var(--font-display)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Plus size={16} /> Invite Student / Faculty
              </h4>
              <form onSubmit={handleInvite} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label>Email Address</label>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="student@university.edu"
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label>Assign Classroom</label>
                    <select value={inviteClass} onChange={(e) => setInviteClass(e.target.value)}>
                      <option value="Section A">Section A</option>
                      <option value="Section B">Section B</option>
                      <option value="Section C">Section C</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <button type="submit" className="cyber-btn" style={{ width: '100%', justifyContent: 'center' }}>
                      <Mail size={14} /> Send Invitation
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Assign Quiz Box */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h4 style={{ fontFamily: 'var(--font-display)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ClipboardList size={16} /> Assign AI-Generated Quiz
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label>Select Quiz from Bank</label>
                  <select value={assignedQuiz} onChange={(e) => setAssignedQuiz(e.target.value)}>
                    <option value="">-- Choose Quiz --</option>
                    <option value="Aptitude Trains Mini Mock">Aptitude Trains Mini Mock (5 Qs)</option>
                    <option value="Police CrPC Basic Quiz">Police CrPC Basic Quiz (10 Qs)</option>
                    <option value="IAS Polity Constitutional Quiz">IAS Polity Constitutional Quiz (15 Qs)</option>
                    {quizzes.map((q: any, i: number) => (
                      <option key={i} value={q.title}>
                        {q.title} ({q.questions.length} Qs)
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label>Assign to Cohort</label>
                    <select value={assignedClass} onChange={(e) => setAssignedClass(e.target.value)}>
                      <option value="All Classrooms">All Classrooms</option>
                      <option value="Section A">Section A Only</option>
                      <option value="Section B">Section B Only</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <button onClick={handleAssignQuiz} className="cyber-btn cyber-btn-cyan" style={{ width: '100%', justifyContent: 'center' }}>
                      <CheckCircle size={14} /> Assign to Class
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        // TAB 2: CENTRAL QUESTION BANK MANAGER (750 QUESTIONS)
        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '24px' }}>
          
          {/* Question List Table */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={20} /> Question Bank Repository ({filteredQuestions.length} Questions found)
              </h3>
              <button 
                onClick={handleResetBank} 
                className="cyber-btn" 
                style={{ fontSize: '0.8rem', padding: '6px 12px', borderColor: 'var(--danger)', color: 'var(--danger)' }}
              >
                Reset Default Bank
              </button>
            </div>

            {/* Filter Panel */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: '12px' }}>
              <div style={{ position: 'relative' }}>
                <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  value={searchTerm} 
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  placeholder="Search questions text or ID..." 
                  style={{ paddingLeft: '38px', paddingRight: '12px', height: '42px' }}
                />
              </div>

              <div>
                <select 
                  value={filterTopic} 
                  onChange={(e) => { setFilterTopic(e.target.value); setCurrentPage(1); }}
                  style={{ height: '42px', padding: '0 12px' }}
                >
                  <option value="All">All Subjects</option>
                  <option value="Police">Police Prep</option>
                  <option value="IAS">IAS Prep</option>
                  <option value="Aptitude">Aptitude Prep</option>
                  <option value="GK">General Knowledge</option>
                  <option value="Verbal">Verbal Prep</option>
                </select>
              </div>

              <div>
                <select 
                  value={filterDifficulty} 
                  onChange={(e) => { setFilterDifficulty(e.target.value); setCurrentPage(1); }}
                  style={{ height: '42px', padding: '0 12px' }}
                >
                  <option value="All">All Levels</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th style={{ width: '45%' }}>Question Text</th>
                    <th>Topic</th>
                    <th>Difficulty</th>
                    <th style={{ textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {currentQuestionsSlice.map((q) => (
                    <tr key={q.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{q.id}</td>
                      <td>
                        <div style={{ fontWeight: 500, fontSize: '0.9rem', lineHeight: '1.4' }}>
                          {q.questionText.length > 80 ? `${q.questionText.substring(0, 80)}...` : q.questionText}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.8rem', padding: '2px 6px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '4px' }}>
                          {q.tags[1] || 'General'}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: q.difficulty === 'easy' ? 'var(--success)' : q.difficulty === 'medium' ? 'var(--warning)' : 'var(--danger)',
                          }}
                        >
                          {q.difficulty.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button 
                          onClick={() => handleDeleteQuestion(q.id)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {currentQuestionsSlice.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No questions matched the filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredQuestions.length)} of {filteredQuestions.length} Questions
                </span>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button 
                    className="cyber-btn"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(c => Math.max(1, c - 1))}
                    style={{ padding: '6px 12px' }}
                  >
                    <ChevronLeft size={16} /> Prev
                  </button>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button 
                    className="cyber-btn"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(c => Math.min(totalPages, c + 1))}
                    style={{ padding: '6px 12px' }}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Add Question Panel */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <PlusCircle size={20} className="text-gradient" /> Add Question to Bank
            </h3>
            <form onSubmit={handleAddQuestion} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label>Question Text</label>
                <textarea 
                  required
                  value={newQText}
                  onChange={(e) => setNewQText(e.target.value)}
                  placeholder="e.g. Under CRPC guidelines, what is the preventive arrest protocol?"
                  style={{ minHeight: '80px', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label>Subject / Topic</label>
                  <select value={newQTopic} onChange={(e) => setNewQTopic(e.target.value)}>
                    <option value="Police">Police Prep</option>
                    <option value="IAS">IAS Prep</option>
                    <option value="Aptitude">Aptitude Prep</option>
                    <option value="GK">General Knowledge</option>
                    <option value="Verbal">Verbal Prep</option>
                  </select>
                </div>
                <div>
                  <label>Difficulty</label>
                  <select value={newQDifficulty} onChange={(e: any) => setNewQDifficulty(e.target.value)}>
                    <option value="easy">Easy (2 marks)</option>
                    <option value="medium">Medium (3 marks)</option>
                    <option value="hard">Hard (4 marks)</option>
                  </select>
                </div>
              </div>

              <div>
                <label>Multiple Choice Options (At least 2)</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <input 
                    type="text" 
                    required 
                    value={newQOptA} 
                    onChange={(e) => setNewQOptA(e.target.value)}
                    placeholder="Option A (Required)" 
                  />
                  <input 
                    type="text" 
                    required 
                    value={newQOptB} 
                    onChange={(e) => setNewQOptB(e.target.value)}
                    placeholder="Option B (Required)" 
                  />
                  <input 
                    type="text" 
                    value={newQOptC} 
                    onChange={(e) => setNewQOptC(e.target.value)}
                    placeholder="Option C (Optional)" 
                  />
                  <input 
                    type="text" 
                    value={newQOptD} 
                    onChange={(e) => setNewQOptD(e.target.value)}
                    placeholder="Option D (Optional)" 
                  />
                </div>
              </div>

              <div>
                <label>Correct Answer (Must match exactly one option text)</label>
                <input 
                  type="text" 
                  required 
                  value={newQCorrect} 
                  onChange={(e) => setNewQCorrect(e.target.value)}
                  placeholder="e.g. Option A value" 
                />
              </div>

              <div>
                <label>Explanation Hint</label>
                <textarea 
                  value={newQExplanation}
                  onChange={(e) => setNewQExplanation(e.target.value)}
                  placeholder="Why is this answer correct? Provide concepts, tips or steps."
                  style={{ minHeight: '60px', fontSize: '0.9rem' }}
                />
              </div>

              <button type="submit" className="cyber-btn cyber-btn-cyan" style={{ justifyContent: 'center', marginTop: '10px' }}>
                <Plus size={16} /> Save Question to Repository
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
