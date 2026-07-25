import React from 'react';
import { Trophy, Calendar, Users, Award, ShieldCheck, Play } from 'lucide-react';

export const Tournaments: React.FC = () => {
  const activeTournaments = [
    {
      id: 't1',
      title: 'Daily Aptitude Sprint',
      type: 'Daily',
      prize: '50 Coins + Lvl 1 Badge',
      participants: 340,
      startTime: 'Live Now',
      status: 'active',
    },
    {
      id: 't2',
      title: 'Weekly Computer Science Championship',
      type: 'Weekly',
      prize: '250 Coins + "Binary King" Badge',
      participants: 1200,
      startTime: 'Starts in 4 hours',
      status: 'pending',
    },
    {
      id: 't3',
      title: 'National Mock UPSC Prelims Exam',
      type: 'National',
      prize: 'Certificate of Merit + Premium Access (6m)',
      participants: 8900,
      startTime: 'Tomorrow, 10:00 AM',
      status: 'pending',
    },
  ];

  const handleRegister = (title: string) => {
    alert(`Successfully registered for: ${title}!\nYou will receive a push notification 5 minutes before the exam begins.`);
  };

  return (
    <div className="page-container">
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Trophy size={32} className="text-gradient" /> Tournaments & Leagues
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Compete in time-bound national, college, and organizational quizzes. Earn verified badges, certificates, and coin payouts.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        {activeTournaments.map((t) => (
          <div
            key={t.id}
            className="glass-panel"
            style={{
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              border: t.status === 'active' ? '1px solid var(--accent-cyan)' : '1px solid var(--border-primary)',
              boxShadow: t.status === 'active' ? '0 0 15px var(--accent-cyan-glow)' : 'none',
              height: '280px',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span
                  style={{
                    fontSize: '0.7rem',
                    padding: '2px 8px',
                    backgroundColor: t.status === 'active' ? 'rgba(6,182,212,0.15)' : 'rgba(255,255,255,0.03)',
                    color: t.status === 'active' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                    fontWeight: 700,
                    borderRadius: '4px',
                  }}
                >
                  {t.type.toUpperCase()} LEAGUE
                </span>
                <span style={{ fontSize: '0.75rem', color: t.status === 'active' ? 'var(--success)' : 'var(--text-muted)' }}>
                  {t.startTime}
                </span>
              </div>

              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: '8px', color: 'var(--text-primary)' }}>
                {t.title}
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '14px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Award size={14} style={{ color: 'var(--warning)' }} />
                  <span>Prize: <b>{t.prize}</b></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={14} />
                  <span>Participants: <b>{t.participants}+ registered</b></span>
                </div>
              </div>
            </div>

            <button
              className="cyber-btn"
              onClick={() => handleRegister(t.title)}
              style={{
                width: '100%',
                justifyContent: 'center',
                borderColor: t.status === 'active' ? 'var(--accent-cyan)' : 'var(--accent-indigo)',
              }}
            >
              {t.status === 'active' ? <Play size={14} /> : <Calendar size={14} />}
              <span>{t.status === 'active' ? 'Enter League Arena' : 'Register Now'}</span>
            </button>
          </div>
        ))}
      </div>

      {/* Verified Hall of Fame */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldCheck size={20} style={{ color: 'var(--success)' }} /> Global Hall of Fame Standings
        </h3>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Participant</th>
                <th>League Unlocks</th>
                <th>Accuracy</th>
                <th>Total XP</th>
                <th>Verified Badge</th>
              </tr>
            </thead>
            <tbody>
              {[
                { rank: '1', name: 'Srinivas Murthy', locks: 42, acc: '95.4%', xp: '12,500', badge: '🥇 Grandmaster' },
                { rank: '2', name: 'Irina Petrova', locks: 38, acc: '93.2%', xp: '10,950', badge: '🥈 Master' },
                { rank: '3', name: 'Liam Neeson', locks: 31, acc: '89.6%', xp: '9,420', badge: '🥉 Expert' },
              ].map((row) => (
                <tr key={row.rank}>
                  <td><b>#{row.rank}</b></td>
                  <td style={{ fontWeight: 600 }}>{row.name}</td>
                  <td>{row.locks}</td>
                  <td>{row.acc}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{row.xp}</td>
                  <td style={{ color: 'var(--warning)', fontWeight: 600 }}>{row.badge}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
