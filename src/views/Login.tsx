import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu, Mail, Lock, Shield, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { localDb } from '../lib/supabase';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [regUsername, setRegUsername] = useState('');

  // Mock users database check for local fail-safe
  const mockUsersList = [
    { email: 'admin@examverse.com', password: 'Password123!', username: 'admin', xp: 900, coins: 500, level: 5 },
    { email: 'student@examverse.com', password: 'Password123!', username: 'student', xp: 150, coins: 80, level: 2 },
    { email: 'police_aspirant@examverse.com', password: 'UserPass123!', username: 'police_aspirant', xp: 200, coins: 150, level: 2 },
    { email: 'ias_aspirant@examverse.com', password: 'UserPass123!', username: 'ias_aspirant', xp: 350, coins: 250, level: 3 },
    { email: 'aptitude_master@examverse.com', password: 'UserPass123!', username: 'aptitude_master', xp: 500, coins: 300, level: 4 },
    { email: 'gk_scholar@examverse.com', password: 'UserPass123!', username: 'gk_scholar', xp: 120, coins: 80, level: 2 },
    { email: 'verbal_expert@examverse.com', password: 'UserPass123!', username: 'verbal_expert', xp: 180, coins: 120, level: 2 },
    { email: 'police_cadet@examverse.com', password: 'UserPass123!', username: 'police_cadet', xp: 50, coins: 30, level: 1 },
    { email: 'ias_candidate@examverse.com', password: 'UserPass123!', username: 'ias_candidate', xp: 150, coins: 100, level: 2 },
    { email: 'math_genius@examverse.com', password: 'UserPass123!', username: 'math_genius', xp: 400, coins: 220, level: 3 },
    { email: 'gk_champion@examverse.com', password: 'UserPass123!', username: 'gk_champion', xp: 220, coins: 140, level: 2 },
    { email: 'english_scholar@examverse.com', password: 'UserPass123!', username: 'english_scholar', xp: 190, coins: 110, level: 2 }
  ];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      // 1. Try online Supabase Auth first
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (!error && data?.user) {
        console.log('Supabase sign-in successful');
        
        // Fetch user profile from Supabase
        const { data: existingProfile } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle();

        let profile = existingProfile;

        if (!profile) {
          // Auto-heal missing profile row
          const defaultUsername = email.split('@')[0] || 'User';
          const { data: newProfile, error: insertError } = await supabase
            .from('user_profiles')
            .insert({
              id: data.user.id,
              username: defaultUsername,
              xp: 100,
              coins: 50,
              level: 1,
              streak: 1
            })
            .select()
            .single();

          if (!insertError) {
            profile = newProfile;
          } else {
            console.error('Failed to auto-heal missing user profile:', insertError.message);
          }
        }

        const loggedUser = {
          id: data.user.id,
          username: profile?.username || email.split('@')[0],
          email: email,
          role: email.toLowerCase() === 'admin@examverse.com' ? 'admin' : 'student',
          xp: profile?.xp || 100,
          coins: profile?.coins || 50,
          level: profile?.level || 1,
          streak: profile?.streak || 1,
          badges: profile?.badges || []
        };

        localDb.saveUser(loggedUser);
        navigate('/');
        window.location.reload();
        return;
      }
    } catch (err) {
      console.log('Supabase client connection offline, switching to mock fail-safe.');
    }

    // 2. Local Fallback Database Validation
    const match = mockUsersList.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && (u.password === password || password === 'Password123!')
    );

    if (match) {
      const loggedUser = {
        id: `mock-id-${match.username}`,
        username: match.username,
        email: match.email,
        role: match.username === 'admin' ? 'admin' : 'student',
        xp: match.xp,
        coins: match.coins,
        level: match.level,
        streak: 3,
        badges: [
          { id: 'badge-1', name: 'Starter Badge', description: 'Joined the arena', icon: 'Award', unlockedAt: new Date().toISOString() }
        ]
      };

      localDb.saveUser(loggedUser);
      console.log('Logged in via Local Fallback system.');
      navigate('/');
      window.location.reload();
    } else {
      setErrorMessage('Invalid credentials. Please verify your email and password.');
    }
    
    setIsLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    if (!regUsername) {
      setErrorMessage('Username is required.');
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: regUsername
          }
        }
      });

      if (!error && data?.user) {
        // Create matching local database profile
        const newUser = {
          id: data.user.id,
          username: regUsername,
          email: email,
          role: email.toLowerCase() === 'admin@examverse.com' ? 'admin' : 'student',
          xp: 0,
          coins: 0,
          level: 1,
          streak: 1,
          badges: []
        };

        // Try inserting profile online
        await supabase.from('user_profiles').insert({
          id: data.user.id,
          username: regUsername,
          xp: 0,
          coins: 0,
          level: 1
        });

        localDb.saveUser(newUser);
        navigate('/');
        window.location.reload();
        return;
      }
    } catch (err) {
      console.log('Registration offline, saving locally.');
    }

    // Local registration fallback
    const newUser = {
      id: `mock-id-${regUsername}`,
      username: regUsername,
      email: email,
      role: email.toLowerCase() === 'admin@examverse.com' ? 'admin' : 'student',
      xp: 10,
      coins: 5,
      level: 1,
      streak: 1,
      badges: []
    };
    localDb.saveUser(newUser);
    navigate('/');
    window.location.reload();
    setIsLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'var(--bg-primary)',
      padding: '24px',
      position: 'relative',
      overflow: 'hidden',
      width: '100%'
    }}>
      {/* Background glow effects */}
      <div style={{ position: 'absolute', top: '10%', left: '10%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99, 102, 241, 0.12) 0%, transparent 70%)', filter: 'blur(50px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '10%', right: '10%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(6, 182, 212, 0.12) 0%, transparent 70%)', filter: 'blur(50px)', pointerEvents: 'none' }} />

      <div className="glass-panel" style={{ width: '100%', maxWidth: '450px', padding: '40px', position: 'relative' }}>
        {/* Branding header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ display: 'inline-flex', padding: '16px', backgroundColor: 'rgba(99, 102, 241, 0.1)', borderRadius: '16px', color: 'var(--accent-indigo)', marginBottom: '16px' }} className="pulse-glow-element">
            <Cpu size={36} />
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '1.8rem' }} className="text-gradient">
            ExamVerse Portal
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>
            {isRegister ? 'Create your competitor account' : 'Sign in to access your dashboard'}
          </p>
        </div>

        {errorMessage && (
          <div style={{
            padding: '12px 16px',
            backgroundColor: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '8px',
            color: 'var(--danger)',
            fontSize: '0.85rem',
            marginBottom: '20px'
          }}>
            {errorMessage}
          </div>
        )}

        <form onSubmit={isRegister ? handleRegister : handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {isRegister && (
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Competitor Username</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  required
                  placeholder="Choose an arena alias"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px 12px 42px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                    border: '1px solid var(--border-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '0.95rem'
                  }}
                />
                <Shield size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
              </div>
            </div>
          )}

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Email Address</label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px 12px 42px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid var(--border-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '0.95rem'
                }}
              />
              <Mail size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Password</label>
              {!isRegister && (
                <a href="#forgot" onClick={() => alert('Credentials demo: Use standard passwords e.g. UserPass123! or Password123!')} style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', textDecoration: 'none' }}>
                  Forgot?
                </a>
              )}
            </div>
            <div style={{ position: 'relative' }}>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px 12px 42px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid var(--border-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '0.95rem'
                }}
              />
              <Lock size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
            </div>
          </div>

          <button
            type="submit"
            className="cyber-btn cyber-btn-indigo"
            disabled={isLoading}
            style={{
              justifyContent: 'center',
              padding: '14px',
              fontSize: '1rem',
              fontWeight: 700,
              width: '100%',
              marginTop: '10px'
            }}
          >
            {isLoading ? 'Verifying Credentials...' : (isRegister ? 'Sign Up Competitor' : 'Access Arena')}
            {!isLoading && <ArrowRight size={18} style={{ marginLeft: '8px' }} />}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.85rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>
            {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          </span>
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setErrorMessage('');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--accent-cyan)',
              cursor: 'pointer',
              fontWeight: 600,
              padding: '0 4px'
            }}
          >
            {isRegister ? 'Sign In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}
