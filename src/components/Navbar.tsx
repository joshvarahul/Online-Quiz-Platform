import React, { useState } from 'react';
import { Flame, Coins, Award, Bell, Menu } from 'lucide-react';
import { localDb } from '../lib/supabase';

interface NavbarProps {
  notificationsCount?: number;
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const user = localDb.getUser();
  const [showNotifications, setShowNotifications] = useState(false);

  const notifications = [
    { id: '1', text: '🔥 Your 5-day streak is active! Keep it up today.', time: '2h ago' },
    { id: '2', text: '🏆 Unlocked badge: "First Blood"!', time: '1d ago' },
    { id: '3', text: '⏰ Revision Alert: It is time to review Computer Science Flashcards.', time: '2d ago' },
  ];

  return (
    <header
      className="glass-panel"
      style={{
        position: 'fixed',
        top: '16px',
        left: '280px', // matches sidebar width + padding
        right: '24px',
        height: '70px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        zIndex: 50,
        borderRadius: '12px',
        border: '1px solid var(--border-primary)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {onToggleSidebar && (
          <button
            className="hamburger-menu-btn"
            onClick={onToggleSidebar}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              display: 'none',
              padding: '4px',
            }}
          >
            <Menu size={22} />
          </button>
        )}
        <h2 className="text-gradient" style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.4rem' }}>
          EXAMVERSE
        </h2>
        <span
          className="nav-version"
          style={{
            fontSize: '0.75rem',
            padding: '2px 8px',
            backgroundColor: 'rgba(6, 182, 212, 0.1)',
            border: '1px solid var(--accent-cyan)',
            borderRadius: '12px',
            color: 'var(--accent-cyan)',
            fontFamily: 'var(--font-mono)',
          }}
        >
          AI SaaS v2.0
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        {/* Streak Info */}
        <div
          className="tooltip-container nav-streak"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            borderRadius: '20px',
            color: '#f87171',
            fontWeight: 700,
            fontSize: '0.9rem',
          }}
        >
          <Flame size={18} fill="#ef4444" stroke="#ef4444" className="pulse-glow-element" />
          <span>{user.streak} Days</span>
          <span className="tooltip-text">Daily Streak count. Complete a quiz daily to grow!</span>
        </div>

        {/* Coins info */}
        <div
          className="tooltip-container nav-coins"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            backgroundColor: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.2)',
            borderRadius: '20px',
            color: '#fbbf24',
            fontWeight: 700,
            fontSize: '0.9rem',
          }}
        >
          <Coins size={18} fill="#f59e0b" stroke="#f59e0b" />
          <span>{user.coins} Coins</span>
          <span className="tooltip-text">Coins earned! Spend these in the Spin Wheel game.</span>
        </div>

        {/* Level and XP */}
        <div
          className="tooltip-container nav-level"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '6px 14px',
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            border: '1px solid rgba(139, 92, 246, 0.2)',
            borderRadius: '20px',
            color: '#a78bfa',
            fontWeight: 600,
            fontSize: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Award size={18} />
            <span>Lvl {user.level}</span>
          </div>
          <div
            style={{
              width: '80px',
              height: '6px',
              backgroundColor: 'rgba(255,255,255,0.1)',
              borderRadius: '3px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${(user.xp % 100)}%`,
                height: '100%',
                backgroundColor: 'var(--accent-purple)',
                boxShadow: '0 0 6px var(--accent-purple-glow)',
              }}
            />
          </div>
          <span className="tooltip-text">XP progress. {100 - (user.xp % 100)} XP to level {user.level + 1}!</span>
        </div>

        {/* Notifications Bell */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            style={{
              background: 'transparent',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px',
              borderRadius: '50%',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-primary)',
              transition: 'var(--transition-fast)',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent-indigo)')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-primary)')}
          >
            <Bell size={20} />
            <div
              style={{
                position: 'absolute',
                top: '0',
                right: '0',
                width: '10px',
                height: '10px',
                backgroundColor: 'var(--danger)',
                borderRadius: '50%',
                border: '2px solid var(--bg-primary)',
              }}
            />
          </button>

          {showNotifications && (
            <div
              className="glass-panel"
              style={{
                position: 'absolute',
                top: '50px',
                right: '0',
                width: '320px',
                padding: '16px',
                zIndex: 1000,
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                border: '1px solid var(--accent-indigo)',
                backgroundColor: 'rgba(23, 23, 29, 0.98)',
                backdropFilter: 'blur(24px)',
                boxShadow: '0 10px 40px rgba(0, 0, 0, 0.85)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>Notifications</h4>
                <button
                  onClick={() => setShowNotifications(false)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Dismiss All
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: '8px 10px',
                      backgroundColor: 'rgba(255,255,255,0.02)',
                      borderRadius: '6px',
                      border: '1px solid rgba(255,255,255,0.05)',
                      fontSize: '0.825rem',
                    }}
                  >
                    <p style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>{n.text}</p>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{n.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User avatar summary */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              backgroundColor: 'var(--accent-indigo)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontFamily: 'var(--font-display)',
              border: '2px solid var(--border-glow)',
            }}
          >
            {user.username.charAt(0)}
          </div>
          <span className="nav-user-name" style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user.username}</span>
        </div>
      </div>
    </header>
  );
};
