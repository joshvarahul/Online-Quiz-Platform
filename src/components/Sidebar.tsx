import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  Sparkles,
  ScanLine,
  Cpu,
  Bot,
  Mic,
  Swords,
  Trophy,
  Gamepad2,
  CreditCard,
  Building2,
  Eye,
  LogOut,
  Sparkle,
  PenTool,
  X
} from 'lucide-react';
import { localDb } from '../lib/supabase';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const sub = localDb.getSubscription();

  const user = localDb.getUser();
  const isAdmin = user?.role === 'admin';

  const allMenuItems = [
    { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { name: 'Attempt Quiz', path: '/attempt-quiz', icon: <PenTool size={20} /> },
    { name: 'Smart AI Search', path: '/search', icon: <Search size={20} /> },
    { name: 'AI Studio', path: '/ai-studio', icon: <Sparkles size={20} /> },
    { name: 'OCR & PDF Import', path: '/ocr-import', icon: <ScanLine size={20} /> },
    { name: 'Adaptive Testing', path: '/adaptive-quiz', icon: <Cpu size={20} /> },
    { name: 'AI Tutor & Cards', path: '/ai-tutor', icon: <Bot size={20} /> },
    { name: 'Voice Quiz Mode', path: '/voice-mode', icon: <Mic size={20} /> },
    { name: 'Multiplayer Arena', path: '/multiplayer', icon: <Swords size={20} /> },
    { name: 'Tournaments', path: '/tournaments', icon: <Trophy size={20} /> },
    { name: 'Play & Gamify', path: '/gamification', icon: <Gamepad2 size={20} /> },
    { name: 'Plans & Billing', path: '/subscriptions', icon: <CreditCard size={20} /> },
    { name: 'Institution Panel', path: '/institution', icon: <Building2 size={20} />, adminOnly: true },
    { name: 'Proctoring Desk', path: '/proctoring', icon: <Eye size={20} />, adminOnly: true },
  ];

  const menuItems = allMenuItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside
      className={`glass-panel ${isOpen ? 'sidebar-open' : ''}`}
      style={{
        width: '260px',
        height: 'calc(100vh - 32px)',
        position: 'fixed',
        top: '16px',
        left: '12px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '24px 16px',
        zIndex: 100,
        overflowY: 'auto',
      }}
    >
      <div>
        {/* Brand header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px', paddingLeft: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: 'var(--accent-indigo)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 0 10px var(--accent-indigo-glow)',
              }}
            >
              <Sparkle size={18} fill="#fff" />
            </div>
            <div>
              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  letterSpacing: '0.5px',
                  color: 'var(--text-primary)',
                }}
              >
                ExamVerse
              </h1>
              <p style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                COMPETITIVE PLATFORM
              </p>
            </div>
          </div>

          <button
            className="hamburger-menu-btn"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'none',
              padding: '4px',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation list */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {menuItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              onClick={onClose}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                backgroundColor: isActive ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                border: isActive ? '1px solid var(--border-primary)' : '1px solid transparent',
                textDecoration: 'none',
                fontFamily: 'var(--font-display)',
                fontWeight: 600,
                fontSize: '0.925rem',
                transition: 'var(--transition-fast)',
              })}
              onMouseEnter={(e) => {
                const isCurrentActive = e.currentTarget.style.backgroundColor !== 'transparent';
                if (!isCurrentActive) {
                  e.currentTarget.style.color = 'var(--text-primary)';
                  e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)';
                }
              }}
              onMouseLeave={(e) => {
                const isCurrentActive = e.currentTarget.style.borderColor !== 'transparent';
                if (!isCurrentActive) {
                  e.currentTarget.style.color = 'var(--text-secondary)';
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              <div
                style={{
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {item.icon}
              </div>
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Footer / Account upgrade banner */}
      <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-muted)' }}>
        <div
          style={{
            padding: '12px',
            backgroundColor: 'rgba(6, 182, 212, 0.05)',
            border: '1px solid rgba(6, 182, 212, 0.15)',
            borderRadius: '10px',
            marginBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Current Plan:</span>
            <span
              style={{
                fontSize: '0.65rem',
                padding: '1px 6px',
                backgroundColor: sub.plan === 'Free Plan' ? 'var(--text-muted)' : 'var(--accent-cyan)',
                color: sub.plan === 'Free Plan' ? 'var(--text-primary)' : '#000',
                fontWeight: 800,
                borderRadius: '4px',
              }}
            >
              {sub.plan.toUpperCase()}
            </span>
          </div>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            {sub.plan === 'Free Plan' ? 'Upgrade to unlock full AI analytical insights.' : 'Premium features activated.'}
          </p>
        </div>

        <button
          onClick={() => {
            localDb.logout();
            window.location.href = '/login';
          }}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '10px 14px',
            borderRadius: '8px',
            color: 'var(--danger)',
            backgroundColor: 'transparent',
            border: '1px solid transparent',
            cursor: 'pointer',
            fontFamily: 'var(--font-display)',
            fontWeight: 600,
            fontSize: '0.9rem',
            transition: 'var(--transition-fast)',
            textAlign: 'left',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.15)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.borderColor = 'transparent';
          }}
        >
          <LogOut size={18} />
          <span>Exit App</span>
        </button>
      </div>
    </aside>
  );
};
