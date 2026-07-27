import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './views/Dashboard';
import { Search } from './views/Search';
import { AIStudio } from './views/AIStudio';
import { OCRImport } from './views/OCRImport';
import { AdaptiveQuiz } from './views/AdaptiveQuiz';
import { AITutor } from './views/AITutor';
import { VoiceQuiz } from './views/VoiceQuiz';
import { MultiplayerArena } from './views/MultiplayerArena';
import { Tournaments } from './views/Tournaments';
import { InstitutionPanel } from './views/InstitutionPanel';
import { Subscriptions } from './views/Subscriptions';
import { Gamification } from './views/Gamification';
import { ProctoringDemo } from './views/ProctoringDemo';
import { AttemptQuiz } from './views/AttemptQuiz';
import Login from './views/Login';
import './App.css';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isLoggedIn = !!localStorage.getItem('examverse_user_profile');

  if (!isLoggedIn) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <div className="app-container">
        {/* Navigation Sidebar */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Main Content Workspace */}
        <div className="main-content">
          {/* Top profile & notification status navbar */}
          <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

          <main style={{ width: '100%' }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/attempt-quiz" element={<AttemptQuiz />} />
              <Route path="/search" element={<Search />} />
              <Route path="/ai-studio" element={<AIStudio />} />
              <Route path="/ocr-import" element={<OCRImport />} />
              <Route path="/adaptive-quiz" element={<AdaptiveQuiz />} />
              <Route path="/ai-tutor" element={<AITutor />} />
              <Route path="/voice-mode" element={<VoiceQuiz />} />
              <Route path="/multiplayer" element={<MultiplayerArena />} />
              <Route path="/tournaments" element={<Tournaments />} />
              <Route path="/gamification" element={<Gamification />} />
              <Route path="/subscriptions" element={<Subscriptions />} />
              <Route path="/institution" element={<InstitutionPanel />} />
              <Route path="/proctoring" element={<ProctoringDemo />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
