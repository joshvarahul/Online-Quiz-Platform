import React, { useState, useRef } from 'react';
import { Upload, Eye, CheckCircle } from 'lucide-react';
import { aiService } from '../services/aiService';
import type { OcrImportResult, OcrZone } from '../services/aiService';
import { localDb } from '../lib/supabase';

export const OCRImport: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrResult, setOcrResult] = useState<OcrImportResult | null>(null);
  const [selectedZone, setSelectedZone] = useState<OcrZone | null>(null);
  const [hoveredZoneId] = useState<string | null>(null);
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      triggerOCR(e.target.files[0]);
    }
  };

  const triggerOCR = async (fileToProcess: File) => {
    setIsProcessing(true);
    setOcrResult(null);

    const result = await aiService.processOCR(fileToProcess);
    setOcrResult(result);
    setIsProcessing(false);
    
    // Draw on canvas after a short delay to ensure DOM is updated
    setTimeout(() => {
      drawOcrCanvas(result.zones);
    }, 100);
  };

  const drawOcrCanvas = (zones: OcrZone[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear and set sizes
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw dummy paper background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw dummy text lines
    ctx.fillStyle = '#cbd5e1';
    for (let i = 40; i < canvas.height; i += 30) {
      if (i > 100 && i < 280) continue; // save space for equation and question drawing
      ctx.fillRect(40, i, canvas.width - 80, 8);
    }

    // Draw mock mathematical formula on canvas
    ctx.fillStyle = '#0f172a';
    ctx.font = 'italic 16px "JetBrains Mono", Courier';
    ctx.fillText('T(n) = 2 T( n / 2 ) + n', 80, 160);

    // Draw mock handwritten question lines
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Q1. Solve the recurrence relation T(n) = 2T(n/2) + n using Master Theorem.', 40, 80);

    // Draw Options text
    ctx.font = '14px sans-serif';
    ctx.fillText('(A) O(n)       (B) O(n log n)       (C) O(n^2)       (D) O(2^n)', 40, 230);

    // Draw bounding boxes
    zones.forEach((zone) => {
      // Coordinate conversions
      const rx = (zone.x / 100) * canvas.width;
      const ry = (zone.y / 100) * canvas.height;
      const rw = (zone.width / 100) * canvas.width;
      const rh = (zone.height / 100) * canvas.height;

      // Select color based on type
      let strokeColor = 'rgba(99, 102, 241, 0.6)'; // default indigo
      let fillColor = 'rgba(99, 102, 241, 0.05)';
      
      if (zone.type === 'question') {
        strokeColor = 'rgba(16, 185, 129, 0.7)'; // emerald
        fillColor = 'rgba(16, 185, 129, 0.03)';
      } else if (zone.type === 'equation') {
        strokeColor = 'rgba(139, 92, 246, 0.7)'; // purple
        fillColor = 'rgba(139, 92, 246, 0.03)';
      } else if (zone.type === 'option') {
        strokeColor = 'rgba(6, 182, 212, 0.7)'; // cyan
        fillColor = 'rgba(6, 182, 212, 0.03)';
      }

      // If active or hovered, increase weights
      const isActive = selectedZone?.id === zone.id;
      const isHovered = hoveredZoneId === zone.id;
      
      ctx.lineWidth = isActive || isHovered ? 3 : 1.5;
      ctx.strokeStyle = isActive || isHovered ? strokeColor.replace('0.7', '1.0').replace('0.6', '1.0') : strokeColor;
      ctx.fillStyle = isActive ? fillColor.replace('0.03', '0.1').replace('0.05', '0.1') : fillColor;

      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);

      // Label indicator tag
      ctx.fillStyle = strokeColor.replace('0.7', '0.9').replace('0.6', '0.9');
      ctx.font = '10px monospace';
      ctx.fillRect(rx, ry - 18, zone.type.length * 7 + 10, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(zone.type.toUpperCase(), rx + 5, ry - 5);
    });
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !ocrResult) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    // Find clicked zone
    const clicked = ocrResult.zones.find(
      (z) =>
        clickX >= z.x &&
        clickX <= z.x + z.width &&
        clickY >= z.y &&
        clickY <= z.y + z.height
    );

    if (clicked) {
      setSelectedZone(clicked);
    }
  };

  const handleSaveQuestions = () => {
    if (!ocrResult) return;

    // Save parsed questions to custom DB
    ocrResult.parsedQuestions.forEach((q) => {
      localDb.saveCustomQuiz({
        title: `OCR Import: ${file?.name || 'Untitled document'}`,
        questions: [q],
      });
    });

    // Reward XP
    const user = localDb.getUser();
    user.xp += 15;
    localDb.saveUser(user);

    alert(`Successfully imported ${ocrResult.parsedQuestions.length} questions from OCR into your Question Bank.\nXP rewarded: +15!`);
    setOcrResult(null);
    setFile(null);
  };

  return (
    <div className="page-container">
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem' }}>
          OCR Scan & PDF Question Importer
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Scan worksheets, textbook photos, handwritten equations, and exam papers directly into clean digital files.
        </p>
      </div>

      {!ocrResult && !isProcessing ? (
        // FILE DROPZONE
        <div className="glass-panel flex-center" style={{ padding: '60px', flexDirection: 'column' }}>
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              backgroundColor: 'rgba(99, 102, 241, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-indigo)',
              marginBottom: '20px',
              border: '1px solid var(--border-primary)',
            }}
          >
            <Upload size={32} />
          </div>

          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Upload Scanned Document or PDF</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px', maxWidth: '400px', textAlign: 'center' }}>
            Our OCR engine automatically separates questions, detects LaTeX equations, extracts options, and matches answers.
          </p>

          <label
            className="cyber-btn"
            style={{
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: 'var(--accent-indigo)',
              boxShadow: '0 0 15px var(--accent-indigo-glow)',
            }}
          >
            <Upload size={16} /> Choose File / Take Photo
            <input type="file" accept="image/*,application/pdf" onChange={handleFileUpload} style={{ display: 'none' }} />
          </label>
        </div>
      ) : isProcessing ? (
        // LOADER SCREEN
        <div className="glass-panel flex-center" style={{ padding: '60px', flexDirection: 'column', gap: '20px' }}>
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
          <h3 style={{ fontFamily: 'var(--font-display)' }}>Running OCR Engine Analysis...</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Preserving structures, parsing mathematical formatting, and mapping options block indexes.
          </p>
        </div>
      ) : (
        // SPLIT-SCREEN OCR EDITING ENGINE
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px' }}>
          {/* Left panel: Interactive Bounding Box Canvas */}
          <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>OCR Scanning Coordinates</h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
                Zones Located: {ocrResult?.zones.length}
              </span>
            </div>

            <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '8px', border: '1px solid var(--border-primary)', backgroundColor: '#f8fafc' }}>
              <canvas
                ref={canvasRef}
                width={500}
                height={600}
                onClick={handleCanvasClick}
                style={{
                  display: 'block',
                  width: '100%',
                  height: 'auto',
                  cursor: 'crosshair',
                }}
              />
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
              💡 Click on any highlighted bounding box inside the scanned sheet to inspect extracted characters.
            </p>
          </div>

          {/* Right panel: Parsed Result and editing tables */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Selected Zone inspector */}
            <div className="glass-panel" style={{ padding: '20px', borderLeft: '3px solid var(--accent-cyan)' }}>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Eye size={16} /> Zone Character Inspector
              </h4>
              {selectedZone ? (
                <div>
                  <div style={{ display: 'flex', gap: '10px', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.7rem', padding: '2px 6px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '4px', textTransform: 'uppercase' }}>
                      Type: <b>{selectedZone.type}</b>
                    </span>
                  </div>
                  <textarea
                    value={selectedZone.text}
                    onChange={(e) => {
                      const text = e.target.value;
                      setSelectedZone({ ...selectedZone, text });
                      if (ocrResult) {
                        const updatedZones = ocrResult.zones.map((z) => (z.id === selectedZone.id ? { ...z, text } : z));
                        setOcrResult({ ...ocrResult, zones: updatedZones });
                      }
                    }}
                    style={{ minHeight: '80px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}
                  />
                </div>
              ) : (
                <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                  No zone selected. Click on the document view to edit individual OCR boundaries.
                </p>
              )}
            </div>

            {/* Parsed question editor list */}
            <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontFamily: 'var(--font-display)' }}>Extracted Quiz Questions</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="cyber-btn" onClick={() => setOcrResult(null)}>
                    Cancel
                  </button>
                  <button className="cyber-btn cyber-btn-cyan" onClick={handleSaveQuestions}>
                    <CheckCircle size={16} /> Import into Bank
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {ocrResult?.parsedQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    style={{
                      padding: '16px',
                      backgroundColor: 'rgba(255,255,255,0.01)',
                      border: '1px solid var(--border-primary)',
                      borderRadius: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-indigo)', fontWeight: 700 }}>
                        QUESTION #{idx + 1} ({q.type.toUpperCase()})
                      </span>
                    </div>

                    <p style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '10px' }}>{q.questionText}</p>
                    
                    {q.options && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx} style={{ fontSize: '0.85rem', padding: '6px 10px', backgroundColor: 'var(--bg-secondary)', borderRadius: '4px', border: '1px solid var(--border-muted)' }}>
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <div>Answer: <span style={{ color: 'var(--success)' }}>{String(q.correctAnswer)}</span></div>
                      <div style={{ marginTop: '4px', fontStyle: 'italic', fontSize: '0.75rem' }}>
                        📚 Explanation: {q.explanation.steps[2]}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
