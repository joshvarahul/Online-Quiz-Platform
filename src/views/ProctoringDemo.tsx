import React, { useState, useEffect, useRef } from 'react';
import { Eye, ShieldAlert, Monitor, Smartphone, Users } from 'lucide-react';
import { proctoringService } from '../services/proctoringService';
import type { ProctoringViolation } from '../types';

export const ProctoringDemo: React.FC = () => {
  const [violations, setViolations] = useState<ProctoringViolation[]>([]);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [isLive, setIsLive] = useState(false);
  const [proctorStatus, setProctorStatus] = useState<'safe' | 'warning' | 'submitted'>('safe');
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasInterval = useRef<any>(null);

  // Monitor proctoring alerts
  useEffect(() => {
    proctoringService.startMonitoring((logs) => {
      setViolations(logs);
      setTabSwitches(proctoringService.getTabSwitchCount());

      // If warnings reach 3, auto-submit quiz
      if (logs.length >= 3) {
        setProctorStatus('submitted');
        proctoringService.stopMonitoring();
      } else if (logs.length > 0) {
        setProctorStatus('warning');
      }
    });

    return () => {
      proctoringService.stopMonitoring();
      clearInterval(canvasInterval.current);
    };
  }, []);

  const handleStartProctoring = () => {
    setIsLive(true);
    setProctorStatus('safe');
    proctoringService.startMonitoring();
    startCanvasSimulation();
  };

  const handleStopProctoring = () => {
    setIsLive(false);
    clearInterval(canvasInterval.current);
    proctoringService.stopMonitoring();
  };

  const startCanvasSimulation = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;
    canvasInterval.current = setInterval(() => {
      tick++;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw grid scan background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = 'rgba(6, 182, 212, 0.1)';
      ctx.lineWidth = 1;
      for (let i = 0; i < canvas.width; i += 20) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
      }
      for (let i = 0; i < canvas.height; i += 20) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
      }

      // Draw scanner lines
      const scanY = (tick * 4) % canvas.height;
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, scanY);
      ctx.lineTo(canvas.width, scanY);
      ctx.stroke();

      // Draw silhouette face mockup
      ctx.strokeStyle = 'var(--accent-cyan)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2 - 20, 50, 0, Math.PI * 2);
      ctx.stroke();

      // Draw shoulders
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2 - 80, canvas.height - 40);
      ctx.lineTo(canvas.width / 2 + 80, canvas.height - 40);
      ctx.lineTo(canvas.width / 2 + 50, canvas.height / 2 + 50);
      ctx.lineTo(canvas.width / 2 - 50, canvas.height / 2 + 50);
      ctx.closePath();
      ctx.stroke();

      // Draw tracking boxes around eyes
      ctx.strokeStyle = 'var(--accent-purple)';
      ctx.strokeRect(canvas.width / 2 - 30, canvas.height / 2 - 30, 16, 16);
      ctx.strokeRect(canvas.width / 2 + 10, canvas.height / 2 - 30, 16, 16);

      // Render text parameters
      ctx.fillStyle = '#06b6d4';
      ctx.font = '12px monospace';
      ctx.fillText('STATUS: MONITORING LIVE FEED', 20, 30);
      ctx.fillText('PEOPLE COUNT: 1', 20, 50);
      ctx.fillText('EYE TRACK: CALIBRATED', 20, 70);
    }, 100);
  };

  // Simulated violation triggers
  const triggerSimulation = (type: ProctoringViolation['type'], desc: string) => {
    if (!isLive) return alert('Please turn proctoring ON first.');
    proctoringService.addViolation(type, desc);
  };

  return (
    <div className="page-container">
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Eye size={32} className="text-gradient" /> AI Proctoring Architecture
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Review our proctoring engine configuration. Test camera analytics, tab focus checkers, and automatic submission rules.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
        {/* Left column: Webcam simulator and triggers */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Monitor size={18} /> Webcam Frame Tracker
            </h3>
            <span
              style={{
                fontSize: '0.75rem',
                padding: '2px 8px',
                borderRadius: '12px',
                backgroundColor:
                  proctorStatus === 'safe'
                    ? 'rgba(16,185,129,0.15)'
                    : proctorStatus === 'warning'
                    ? 'rgba(245,158,11,0.15)'
                    : 'rgba(239, 68, 68, 0.15)',
                color:
                  proctorStatus === 'safe'
                    ? 'var(--success)'
                    : proctorStatus === 'warning'
                    ? 'var(--warning)'
                    : 'var(--danger)',
                fontWeight: 700,
              }}
            >
              STATUS: {proctorStatus.toUpperCase()}
            </span>
          </div>

          <div
            style={{
              width: '100%',
              aspectRatio: '4/3',
              borderRadius: '12px',
              overflow: 'hidden',
              backgroundColor: '#000',
              position: 'relative',
              border: '1px solid var(--border-primary)',
            }}
          >
            {isLive ? (
              <canvas ref={canvasRef} width={400} height={300} style={{ width: '100%', height: '100%', display: 'block' }} />
            ) : (
              <div className="flex-center" style={{ height: '100%', flexDirection: 'column', color: 'var(--text-muted)' }}>
                <Eye size={48} style={{ marginBottom: '10px' }} />
                <p>AI Proctoring camera feed is offline.</p>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            {isLive ? (
              <button className="cyber-btn" onClick={handleStopProctoring} style={{ width: '100%', justifyContent: 'center' }}>
                Stop Monitoring
              </button>
            ) : (
              <button className="cyber-btn cyber-btn-cyan" onClick={handleStartProctoring} style={{ width: '100%', justifyContent: 'center' }}>
                Initialize Proctoring Feed
              </button>
            )}
          </div>
        </div>

        {/* Right column: Incident controls and violation logs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Simulator Triggers */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h4 style={{ fontFamily: 'var(--font-display)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldAlert size={16} style={{ color: 'var(--warning)' }} /> Incident Simulation Triggers
            </h4>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                className="cyber-btn"
                onClick={() => triggerSimulation('phone_detected', 'Mobile phone detected in webcam view.')}
                style={{ fontSize: '0.8rem', padding: '10px' }}
              >
                <Smartphone size={14} /> Phone Detected
              </button>
              <button
                className="cyber-btn"
                onClick={() => triggerSimulation('multiple_persons', 'Multiple faces detected in camera frame.')}
                style={{ fontSize: '0.8rem', padding: '10px' }}
              >
                <Users size={14} /> Second Person
              </button>
              <button
                className="cyber-btn"
                onClick={() => triggerSimulation('gaze_away', 'Candidate gaze shifted away from screen > 5 seconds.')}
                style={{ fontSize: '0.8rem', padding: '10px' }}
              >
                <Eye size={14} /> Gaze Away
              </button>
              <button
                className="cyber-btn"
                onClick={() => alert('Demo tab trigger: Switch to another tab on your browser window to log a visibility infraction.')}
                style={{ fontSize: '0.8rem', padding: '10px' }}
              >
                <Monitor size={14} /> Tab Switching
              </button>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '12px' }}>
              ⚠️ Rule: Accumulating 3 warnings will trigger an automatic quiz submission and lock candidate workspace.
            </p>
          </div>

          {/* Incident Log Tracker */}
          <div className="glass-panel" style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} /> Incident Log Sheet (Tab switches: {tabSwitches})
            </h3>

            <div
              style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.2)',
                borderRadius: '8px',
                padding: '16px',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.825rem',
                border: '1px solid var(--border-muted)',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              {violations.length > 0 ? (
                violations.map((v, index) => (
                  <div key={index} style={{ color: 'var(--danger)' }}>
                    [{v.timestamp}] ⚠️ {v.type.toUpperCase()}: {v.description}
                  </div>
                ))
              ) : (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px 0' }}>
                  No infractions recorded. Space is secure.
                </div>
              )}
            </div>

            {proctorStatus === 'submitted' && (
              <div style={{ padding: '12px', backgroundColor: 'rgba(239,68,68,0.15)', border: '1px solid var(--danger)', borderRadius: '8px', color: 'var(--danger)', marginTop: '14px', textAlign: 'center', fontWeight: 700 }}>
                🚨 Auto-Submit triggered. Workspace is locked.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
