import React, { useState } from 'react';
import { Gamepad2, Gift, Award, Flame } from 'lucide-react';
import { localDb } from '../lib/supabase';

export const Gamification: React.FC = () => {
  const [profile, setProfile] = useState(localDb.getUser());
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinClass, setSpinClass] = useState('');
  const [wonReward, setWonReward] = useState<string | null>(null);

  const dailyChallenges = [
    { id: 'c1', name: 'AI Explorer', desc: 'Generate a quiz from a web URL link.', progress: 1, total: 1, done: true, reward: '15 Coins' },
    { id: 'c2', name: 'Speed Runner', desc: 'Answer a question correct in under 5 seconds.', progress: 0, total: 1, done: false, reward: '20 Coins' },
    { id: 'c3', name: 'Study Buddy', desc: 'Revise 5 smart flashcards.', progress: 3, total: 5, done: false, reward: '30 XP' },
  ];

  const handleSpinWheel = () => {
    if (isSpinning) return;
    if (profile.coins < 25) {
      alert('You need at least 25 coins to spin the wheel!');
      return;
    }

    // Deduct coins
    const updatedCoins = profile.coins - 25;
    const nextProfile = { ...profile, coins: updatedCoins };
    setProfile(nextProfile);
    localDb.saveUser(nextProfile);

    setIsSpinning(true);
    setWonReward(null);
    setSpinClass('spin-animation');

    const rewards = [
      '+50 XP Booster',
      '+100 Coins Jackpot',
      'Double Streak Shield',
      '+20 Coins Spark',
      'Mystery Key Card',
      '+150 XP Mega Boost',
    ];

    const selectedReward = rewards[Math.floor(Math.random() * rewards.length)] || '+20 Coins Spark';

    setTimeout(() => {
      setIsSpinning(false);
      setSpinClass('');
      setWonReward(selectedReward);

      // Save wins to user profile
      const user = localDb.getUser();
      if (selectedReward.includes('XP')) {
        const xpAmount = Number(selectedReward.split(' ')[0]);
        user.xp += xpAmount;
      } else if (selectedReward.includes('Coins')) {
        const coinsAmount = Number(selectedReward.split(' ')[0]);
        user.coins += coinsAmount;
      } else {
        // Badge key items
        user.badges.push({
          id: `badge-spin-${Date.now()}`,
          name: 'Spin Conqueror',
          description: `Won a ${selectedReward} in the Spin Wheel`,
          icon: 'Gift',
          unlockedAt: new Date().toISOString(),
        });
      }

      localDb.saveUser(user);
      setProfile(user);
      
      // Update UI components
      window.dispatchEvent(new Event('storage'));
    }, 4000); // matches spin animation duration
  };

  return (
    <div className="page-container">
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Gamepad2 size={32} className="text-gradient" /> Gamification & Rewards
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Spin the wheel for mystery rewards, complete daily tasks to grow your streak, and view your verified achievement credentials.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
        {/* Spin wheel panel */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px', alignSelf: 'flex-start' }}>
            <Gift size={20} className="text-gradient" /> Spin the Lucky Wheel
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', alignSelf: 'flex-start' }}>
            Costs <b>25 Coins</b> to spin. Earn rewards like XP boosts, coin jackpots, and special items.
          </p>

          {/* Spin Wheel visual circle */}
          <div style={{ position: 'relative', width: '220px', height: '220px', margin: '20px 0' }}>
            {/* Arrow Pointer */}
            <div
              style={{
                position: 'absolute',
                top: '-10px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '0',
                height: '0',
                borderLeft: '12px solid transparent',
                borderRight: '12px solid transparent',
                borderTop: '20px solid var(--danger)',
                zIndex: 10,
              }}
            />
            {/* Wheel */}
            <div
              className={spinClass}
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                border: '6px solid var(--accent-indigo)',
                boxShadow: '0 0 25px var(--accent-indigo-glow)',
                background: 'conic-gradient(var(--bg-tertiary) 0deg 60deg, var(--bg-secondary) 60deg 120deg, var(--accent-indigo) 120deg 180deg, var(--bg-tertiary) 180deg 240deg, var(--bg-secondary) 240deg 300deg, var(--accent-cyan) 300deg 360deg)',
                transition: isSpinning ? 'none' : 'transform 0.4s ease-out',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--text-primary)',
                  border: '3px solid var(--bg-primary)',
                  zIndex: 2,
                }}
              />
            </div>
          </div>

          {wonReward && (
            <div style={{ padding: '10px 20px', backgroundColor: 'rgba(16,185,129,0.15)', border: '1px solid var(--success)', borderRadius: '8px', color: 'var(--success)', fontWeight: 700 }}>
              🎉 Congrats! You won: {wonReward}
            </div>
          )}

          <button
            className="cyber-btn cyber-btn-cyan"
            onClick={handleSpinWheel}
            disabled={isSpinning || profile.coins < 25}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            {isSpinning ? 'Spinning...' : 'Spin Wheel (Cost 25 Coins)'}
          </button>
        </div>

        {/* Daily Challenges */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Flame size={20} style={{ color: 'var(--warning)' }} /> Daily Challenges
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {dailyChallenges.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: '14px',
                    backgroundColor: 'rgba(255,255,255,0.01)',
                    borderRadius: '8px',
                    border: '1px solid var(--border-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ fontSize: '0.925rem', fontWeight: 600, color: c.done ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                      {c.name}
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>{c.reward}</span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{c.desc}</p>
                  
                  {/* Progress tracker bar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ flex: 1, height: '4px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${(c.progress / c.total) * 100}%`,
                          height: '100%',
                          backgroundColor: c.done ? 'var(--success)' : 'var(--accent-indigo)',
                        }}
                      />
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {c.progress}/{c.total}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Badges unlocked */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Award size={20} style={{ color: 'var(--accent-purple)' }} /> Achievements Unlocked ({profile.badges.length})
            </h3>
            
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {profile.badges.map((b: any) => (
                <div
                  key={b.id}
                  style={{
                    padding: '8px 12px',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    border: '1px solid rgba(139, 92, 246, 0.2)',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.8rem',
                  }}
                >
                  <Award size={14} style={{ color: 'var(--accent-purple)' }} />
                  <span><b>{b.name}:</b> {b.description}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
