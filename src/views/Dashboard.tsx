import React, { useState } from 'react';
import {
  TrendingUp,
  Clock,
  Target,
  Brain,
  AlertTriangle,
  FileSpreadsheet,
  Settings,
  Sparkles,
  TrendingDown
} from 'lucide-react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid
} from 'recharts';
import { localDb } from '../lib/supabase';

export const Dashboard: React.FC = () => {
  const examHistory = localDb.getExamHistory();
  const user = localDb.getUser();
  
  // Set default view to admin if authenticated as the administrator
  const [isAdminView, setIsAdminView] = useState(user?.role === 'admin');

  // Assigner states
  const [assignedTests, setAssignedTests] = useState<any[]>(localDb.getAssignedTests());
  const [assignUser, setAssignUser] = useState('student');
  const [assignTitle, setAssignTitle] = useState('');
  const [assignTopic, setAssignTopic] = useState('Police Exam');
  const [assignDifficulty, setAssignDifficulty] = useState('medium');

  const handleAssignTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTitle) {
      alert('Please enter a test title.');
      return;
    }
    const newTest = {
      id: `t-${Date.now()}`,
      title: assignTitle,
      topic: assignTopic,
      difficulty: assignDifficulty,
      assignedTo: assignUser,
      assignedBy: 'admin',
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    localDb.assignTest(newTest);
    setAssignedTests(localDb.getAssignedTests());
    setAssignTitle('');
    alert(`Successfully assigned test "${assignTitle}" to student "${assignUser}".`);
  };

  const pendingTests = assignedTests.filter((t: any) => (t.assignedTo === user?.username || t.assignedTo === 'student') && t.status === 'pending');

  // Student metrics
  const studyHours = 45;
  const focusScore = 88;
  const consistencyScore = 94;
  const confidenceScore = 82;
  const predictedExamScore = 85.5; // Out of 100

  // 1. Radar Chart Data (Skill Matrix)
  const skillData = [
    { subject: 'Aptitude', A: 85, fullMark: 100 },
    { subject: 'Data Structures', A: 92, fullMark: 100 },
    { subject: 'Polity', A: 68, fullMark: 100 },
    { subject: 'Algorithms', A: 78, fullMark: 100 },
    { subject: 'Language', A: 80, fullMark: 100 },
    { subject: 'General Sci', A: 60, fullMark: 100 },
  ];

  // 2. Learning Curve Data (Progress over last quizzes)
  const learningCurveData = examHistory.map((item) => ({
    name: item.examName.split(' ')[0],
    score: item.score,
    accuracy: item.accuracy,
    speed: item.speed,
  })).reverse();

  // 3. Topic Mastery Data
  const topicMasteryData = [
    { topic: 'Trees', mastery: 90 },
    { topic: 'Rel. Speed', mastery: 82 },
    { topic: 'Fund. Rights', mastery: 74 },
    { topic: 'Sorting', mastery: 80 },
    { topic: 'Probability', mastery: 45 },
  ];

  // Admin Predictive Analytics Mock Data
  const studentRiskLogs = [
    { id: '101', name: 'Alice Smith', risk: 'High', dropoutChance: 82, avgScore: 42, lastActive: '5d ago' },
    { id: '102', name: 'Bob Johnson', risk: 'Medium', dropoutChance: 54, avgScore: 58, lastActive: '2d ago' },
    { id: '103', name: 'Charlie Brown', risk: 'Low', dropoutChance: 12, avgScore: 84, lastActive: '2h ago' },
    { id: '104', name: 'David Lee', risk: 'High', dropoutChance: 78, avgScore: 39, lastActive: '7d ago' },
    { id: '105', name: 'Emma Watson', risk: 'Low', dropoutChance: 8, avgScore: 91, lastActive: '1h ago' },
  ];

  const adminRetentionTrend = [
    { week: 'Week 1', activeUsers: 450, dropoutCount: 15 },
    { week: 'Week 2', activeUsers: 510, dropoutCount: 12 },
    { week: 'Week 3', activeUsers: 490, dropoutCount: 22 },
    { week: 'Week 4', activeUsers: 580, dropoutCount: 8 },
  ];

  const handleGenerateReport = () => {
    alert('AI Predictive Report generated successfully!\nReport summary: Platform performance has improved by 8.4%. 2 students are identified at high risk of failure due to low study consistency.');
  };

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem' }}>
            {isAdminView ? 'Predictive Analytics Panel (Admin)' : 'Student Analytics & Insights'}
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {isAdminView
              ? 'Predictive models estimating cohort metrics, dropouts, and student risk.'
              : 'Detailed breakdown of your topic mastery, learning curve, and predicted exam outcomes.'}
          </p>
        </div>

        {/* View Toggle (Only shown to Admin users) */}
        {user?.role === 'admin' && (
          <button
            onClick={() => setIsAdminView(!isAdminView)}
            className="cyber-btn"
            style={{ borderColor: isAdminView ? 'var(--accent-purple)' : 'var(--accent-indigo)' }}
          >
            <Settings size={16} />
            <span>Switch to {isAdminView ? 'Student View' : 'Admin Analytics'}</span>
          </button>
        )}
      </div>

      {!isAdminView ? (
        // STUDENT DASHBOARD VIEW
        <>
          {/* ASSIGNED TESTS PANEL */}
          {pendingTests.length > 0 && (
            <div className="glass-panel" style={{ padding: '24px', borderLeft: '4px solid var(--accent-cyan)', marginBottom: '24px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-cyan)', marginBottom: '12px' }}>
                📋 Assigned Tasks & Tests from Administrator
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {pendingTests.map((test: any) => (
                  <div
                    key={test.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 16px',
                      backgroundColor: 'rgba(6, 182, 212, 0.05)',
                      borderRadius: '8px',
                      border: '1px solid rgba(6, 182, 212, 0.15)'
                    }}
                  >
                    <div>
                      <strong style={{ display: 'block', color: 'var(--text-primary)' }}>{test.title}</strong>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        Subject: <b>{test.topic}</b> | Level: <b>{test.difficulty.toUpperCase()}</b>
                      </span>
                    </div>
                    <button
                      className="cyber-btn cyber-btn-cyan"
                      onClick={() => {
                        // Mark test as completed in local database
                        localDb.completeAssignedTest(test.id);
                        // Redirect to the quiz
                        window.location.href = `/adaptive-quiz?topic=${encodeURIComponent(test.topic)}&level=${test.difficulty}&autostart=true`;
                      }}
                      style={{ fontSize: '0.8rem', padding: '6px 12px' }}
                    >
                      Attend Test Now
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* QUIZ.COM STYLE ARENA BANNER & QUICK LINKS */}
          <div className="glass-panel" style={{ padding: '32px', marginBottom: '24px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '300px', height: '300px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, transparent 70%)', filter: 'blur(30px)', pointerEvents: 'none' }} />
            
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '1.8rem', marginBottom: '8px' }} className="text-gradient">
              Welcome to the Quiz Arena
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '0.95rem' }}>
              Select a customized exam preparation category to test your knowledge, check answer explanations, and climb the leaderboard!
            </p>

            {/* Quick Search */}
            <div style={{ position: 'relative', maxWidth: '600px', marginBottom: '32px' }}>
              <input
                type="text"
                placeholder="Search quiz categories, topics (e.g. Police, IAS, Aptitude)..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    window.location.href = `/search?q=${encodeURIComponent(e.currentTarget.value)}`;
                  }
                }}
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid var(--border-primary)',
                  fontSize: '1rem',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                className="cyber-btn cyber-btn-cyan"
                onClick={(e) => {
                  const inputEl = e.currentTarget.previousSibling as HTMLInputElement;
                  if (inputEl) {
                    window.location.href = `/search?q=${encodeURIComponent(inputEl.value)}`;
                  }
                }}
                style={{
                  position: 'absolute',
                  right: '6px',
                  top: '6px',
                  padding: '10px 20px',
                  fontSize: '0.85rem',
                }}
              >
                Search
              </button>
            </div>

            {/* Preparation Category Cards Grid */}
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🎯 Hot Categories
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              {[
                { title: 'Police Exam Prep', desc: 'CrPC rules, police administration, penal laws.', icon: '👮', topic: 'Police Exam', color: 'var(--accent-cyan)' },
                { title: 'IAS Exam Prep', desc: 'Constitutional articles, federal polity, union history.', icon: '🏛️', topic: 'IAS Exam', color: 'var(--accent-purple)' },
                { title: 'Aptitude Prep', desc: 'Time, speed, work rates, percentages, simple interest.', icon: '⏱️', topic: 'Aptitude', color: 'var(--accent-indigo)' },
                { title: 'General Knowledge', desc: 'Latitudes, capital cities, trade geography.', icon: '🌍', topic: 'General Knowledge', color: 'var(--accent-emerald)' },
                { title: 'Verbal Prep', desc: 'Subject-verb agreement, synonym building.', icon: '💬', topic: 'Verbal', color: 'var(--warning)' }
              ].map((item) => (
                <div
                  key={item.title}
                  className="glass-panel"
                  style={{
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                    border: '1px solid var(--border-primary)',
                    transition: 'var(--transition-fast)',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = item.color)}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-primary)')}
                  onClick={() => {
                    window.location.href = `/adaptive-quiz?topic=${encodeURIComponent(item.topic)}&autostart=true`;
                  }}
                >
                  <div>
                    <span style={{ fontSize: '2rem', marginBottom: '8px', display: 'block' }}>{item.icon}</span>
                    <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>{item.title}</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>{item.desc}</p>
                  </div>
                  <button className="cyber-btn" style={{ fontSize: '0.8rem', padding: '6px 12px', width: '100%', justifyContent: 'center', borderColor: item.color }}>
                    Start Mock Quiz
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Key Metrics Grid */}
          <div className="dashboard-grid">
            <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', backgroundColor: 'rgba(6, 182, 212, 0.1)', borderRadius: '12px', color: 'var(--accent-cyan)' }}>
                <Target size={24} />
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Predicted Exam Score</span>
                <h3 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-display)', color: 'var(--accent-cyan)' }}>
                  {predictedExamScore}%
                </h3>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', backgroundColor: 'rgba(99, 102, 241, 0.1)', borderRadius: '12px', color: 'var(--accent-indigo)' }}>
                <Clock size={24} />
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Study Time (Hours)</span>
                <h3 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-display)' }}>
                  {studyHours} hrs
                </h3>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', color: 'var(--success)' }}>
                <TrendingUp size={24} />
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Focus Score</span>
                <h3 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-display)', color: 'var(--success)' }}>
                  {focusScore}/100
                </h3>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', backgroundColor: 'rgba(139, 92, 246, 0.1)', borderRadius: '12px', color: 'var(--accent-purple)' }}>
                <Brain size={24} />
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Consistency Index</span>
                <h3 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-display)' }}>
                  {consistencyScore}%
                </h3>
              </div>
            </div>
          </div>

          {/* Secondary stats row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div className="glass-panel" style={{ padding: '16px', borderLeft: '3px solid var(--accent-indigo)' }}>
              <h5 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Confidence Index</h5>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '6px' }}>
                <span style={{ fontSize: '1.4rem', fontWeight: 700 }}>{confidenceScore}%</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--success)' }}>High</span>
              </div>
            </div>
            <div className="glass-panel" style={{ padding: '16px', borderLeft: '3px solid var(--accent-cyan)' }}>
              <h5 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Solve Speed Trend</h5>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '6px' }}>
                <span style={{ fontSize: '1.4rem', fontWeight: 700 }}>17.6s</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--success)' }}>-1.2s faster</span>
              </div>
            </div>
            <div className="glass-panel" style={{ padding: '16px', borderLeft: '3px solid var(--success)' }}>
              <h5 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Accuracy Quotient</h5>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '6px' }}>
                <span style={{ fontSize: '1.4rem', fontWeight: 700 }}>79.6%</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--success)' }}>+4% improvement</span>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px', marginTop: '12px' }}>
            {/* Skill Radar Chart */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Brain size={18} /> Skill Radar Profile
              </h3>
              <div style={{ width: '100%', height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={skillData}>
                    <PolarGrid stroke="var(--border-muted)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'var(--text-muted)' }} />
                    <Radar name={user.username} dataKey="A" stroke="var(--accent-indigo)" fill="var(--accent-indigo)" fillOpacity={0.3} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Learning Curve Line Chart */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={18} /> Learning Curve Timeline
              </h3>
              <div style={{ width: '100%', height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={learningCurveData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-muted)" />
                    <XAxis dataKey="name" stroke="var(--text-secondary)" />
                    <YAxis stroke="var(--text-secondary)" />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--accent-indigo)', color: '#fff' }} />
                    <Line type="monotone" dataKey="score" stroke="var(--accent-cyan)" strokeWidth={3} name="Quiz Score" activeDot={{ r: 8 }} />
                    <Line type="monotone" dataKey="accuracy" stroke="var(--accent-purple)" strokeWidth={2} name="Accuracy (%)" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Masteries and Recommendations */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
            {/* Topic Mastery Bar Chart */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px' }}>Subject Masteries</h3>
              <div style={{ width: '100%', height: '260px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topicMasteryData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-muted)" />
                    <XAxis dataKey="topic" stroke="var(--text-secondary)" />
                    <YAxis stroke="var(--text-secondary)" />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--accent-indigo)' }} />
                    <Bar dataKey="mastery" fill="var(--accent-indigo)" radius={[4, 4, 0, 0]} name="Mastery %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* AI Recommendations */}
            <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={18} className="text-gradient" /> AI Study Recommendations
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ padding: '12px', backgroundColor: 'rgba(239, 68, 68, 0.03)', border: '1px solid rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
                  <h4 style={{ color: 'var(--danger)', fontSize: '0.9rem', marginBottom: '4px' }}>⚠️ Target Weak Topic: Probability</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Your accuracy stands at 45%. Practicing 15 basic-level questions is recommended.
                  </p>
                </div>
                <div style={{ padding: '12px', backgroundColor: 'rgba(16, 185, 129, 0.03)', border: '1px solid rgba(16, 185, 129, 0.1)', borderRadius: '8px' }}>
                  <h4 style={{ color: 'var(--success)', fontSize: '0.9rem', marginBottom: '4px' }}>🚀 Advanced Study: Trees</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Mastery is at 90%. Recommend attempting Tree Validation coding challenge to build recursive bounds mastery.
                  </p>
                </div>
                <div style={{ padding: '12px', backgroundColor: 'rgba(6, 182, 212, 0.03)', border: '1px solid rgba(6, 182, 212, 0.1)', borderRadius: '8px' }}>
                  <h4 style={{ color: 'var(--accent-cyan)', fontSize: '0.9rem', marginBottom: '4px' }}>⏰ Optimum Study Hour</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Data suggests your solve speeds improve by 20% when studying between 9:00 AM - 11:30 AM.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        // ADMIN PREDICTIVE VIEW
        <>
          {/* Predictive Metrics Grid */}
          <div className="dashboard-grid">
            <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid var(--danger)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>High Dropout Risks</span>
                <AlertTriangle size={18} style={{ color: 'var(--danger)' }} />
              </div>
              <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', margin: '8px 0 4px 0' }}>2 Students</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Inactive for more than 5 days with falling test scores.</p>
            </div>

            <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid var(--success)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Est. Pass Rate</span>
                <TrendingUp size={18} style={{ color: 'var(--success)' }} />
              </div>
              <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', margin: '8px 0 4px 0', color: 'var(--success)' }}>84.2%</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Based on current mock test average performance trend.</p>
            </div>

            <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid var(--accent-cyan)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Avg. Mastery Gain</span>
                <Clock size={18} style={{ color: 'var(--accent-cyan)' }} />
              </div>
              <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', margin: '8px 0 4px 0' }}>+12.4% / mo</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Growth in adaptive quiz performance rates.</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
            {/* Student risk tracker table */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={18} style={{ color: 'var(--warning)' }} /> Student At-Risk Predictive Logs
                </h3>
                <button onClick={handleGenerateReport} className="cyber-btn" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                  <FileSpreadsheet size={14} /> Export Report
                </button>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Student Name</th>
                      <th>Risk Level</th>
                      <th>Dropout Prob.</th>
                      <th>Avg Quiz Score</th>
                      <th>Last Active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentRiskLogs.map((s) => (
                      <tr key={s.id}>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>#{s.id}</td>
                        <td style={{ fontWeight: 600 }}>{s.name}</td>
                        <td>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              backgroundColor:
                                s.risk === 'High'
                                  ? 'rgba(239, 68, 68, 0.15)'
                                  : s.risk === 'Medium'
                                  ? 'rgba(245, 158, 11, 0.15)'
                                  : 'rgba(16, 185, 129, 0.15)',
                              color:
                                s.risk === 'High'
                                  ? 'var(--danger)'
                                  : s.risk === 'Medium'
                                  ? 'var(--warning)'
                                  : 'var(--success)',
                            }}
                          >
                            {s.risk}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{s.dropoutChance}%</td>
                        <td>{s.avgScore}%</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{s.lastActive}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Retention Trend & Risk Prediction Graph */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingDown size={18} /> Cohort Retention & Churn Predictions
              </h3>
              <div style={{ width: '100%', height: '240px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={adminRetentionTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-muted)" />
                    <XAxis dataKey="week" stroke="var(--text-secondary)" />
                    <YAxis stroke="var(--text-secondary)" />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--accent-indigo)' }} />
                    <Line type="monotone" dataKey="activeUsers" stroke="var(--accent-cyan)" strokeWidth={3} name="Active Cohort" />
                    <Line type="monotone" dataKey="dropoutCount" stroke="var(--danger)" strokeWidth={2} name="Dropout Alerts" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <div style={{ flex: 1, padding: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-muted)', fontSize: '0.8rem' }}>
                  <div style={{ color: 'var(--text-secondary)' }}>Predicted Monthly Retention</div>
                  <strong style={{ fontSize: '1.2rem', color: 'var(--accent-cyan)' }}>96.5%</strong>
                </div>
                <div style={{ flex: 1, padding: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-muted)', fontSize: '0.8rem' }}>
                  <div style={{ color: 'var(--text-secondary)' }}>Churn Risk Factor</div>
                  <strong style={{ fontSize: '1.2rem', color: 'var(--danger)' }}>Low (4%)</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Members & Assign Test Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px', marginTop: '24px' }}>
            {/* Active Members Directory */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Brain size={18} /> Active Arena Members Directory ({localDb.getAllUserProfiles().length} users)
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '16px' }}>
                Below is the list of active competitor profiles registered in the database, along with their mock credentials for quick logins.
              </p>
              
              <div className="table-wrapper" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Level / XP</th>
                      <th>Mock Password</th>
                    </tr>
                  </thead>
                  <tbody>
                    {localDb.getAllUserProfiles().map((p: any) => (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 600 }}>{p.username}</td>
                        <td>{p.email}</td>
                        <td>
                          <span style={{ color: 'var(--accent-cyan)' }}>Lvl {p.level}</span>
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginLeft: '6px' }}>({p.xp} XP)</span>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--accent-indigo)' }}>
                          {p.username === 'admin' ? 'Password123!' : 'UserPass123!'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Test Assigner Console */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Settings size={18} /> Assign Test Console
              </h3>
              <form onSubmit={handleAssignTest} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Assign To Student:</label>
                  <select
                    value={assignUser}
                    onChange={(e) => setAssignUser(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-primary)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="student">All Students</option>
                    {localDb.getAllUserProfiles().filter((p: any) => p.username !== 'admin').map((p: any) => (
                      <option key={p.id} value={p.username}>{p.username} ({p.email})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Test Title:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Weekly CrPC Assessment, Verbal Synonym Drill"
                    value={assignTitle}
                    onChange={(e) => setAssignTitle(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-primary)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Subject Focus:</label>
                    <select
                      value={assignTopic}
                      onChange={(e) => setAssignTopic(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-primary)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <option value="Police Exam">Police Exam Prep</option>
                      <option value="IAS Exam">IAS Exam Prep</option>
                      <option value="Aptitude">Aptitude Prep</option>
                      <option value="General Knowledge">General Knowledge</option>
                      <option value="Verbal">Verbal Prep</option>
                    </select>
                  </div>

                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Difficulty Level:</label>
                    <select
                      value={assignDifficulty}
                      onChange={(e) => setAssignDifficulty(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-primary)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="cyber-btn cyber-btn-cyan" style={{ justifyContent: 'center', marginTop: '10px', width: '100%', padding: '12px' }}>
                  Assign Mock Test
                </button>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
