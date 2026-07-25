import React, { useState } from 'react';
import { CreditCard, Check, ShieldCheck, Ticket, Download } from 'lucide-react';
import { localDb } from '../lib/supabase';

export const Subscriptions: React.FC = () => {
  const [sub, setSub] = useState(localDb.getSubscription());
  const [coupon, setCoupon] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [discount, setDiscount] = useState(0);

  const plans = [
    {
      name: 'Free Plan',
      price: 0,
      features: [
        '10 AI questions / day limits',
        'Standard voice command support',
        'Basic multiplayer quiz lobbies',
        'Standard charts & stats',
      ],
      cycle: 'free',
    },
    {
      name: 'Premium Plan',
      price: 19,
      features: [
        'Uncapped AI question generation',
        'Full PDF/Notes summary generators',
        'Advanced adaptive quiz scaling',
        'Real-time voice controls + TTS/STT',
        'Stripe invoices + verified badges',
        'Full predictive admin dashboard',
      ],
      cycle: 'monthly',
    },
    {
      name: 'Institution Plan',
      price: 79,
      features: [
        'Up to 150 student seats',
        'Complete faculty delegation roles',
        'Quiz assignment automation matrix',
        'OCR PDF scanned imports panel',
        'Predictive risk diagnostics charts',
        'PWA support + offline caching',
      ],
      cycle: 'monthly',
    },
  ];

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (coupon.toLowerCase() === 'save20') {
      setDiscount(20);
      setCouponApplied(true);
      alert('Coupon "SAVE20" applied! 20% discount will be applied during Stripe checkout.');
    } else {
      alert('Invalid coupon code!');
    }
  };

  const handleCheckout = (planName: string, price: number) => {
    if (planName === 'Free Plan') {
      const freeSub = {
        plan: 'Free Plan',
        price: 0,
        features: ['10 AI questions/day', 'Standard multiplayer', 'Basic analytics'],
        billingCycle: 'free',
        status: 'active',
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };
      setSub(freeSub);
      localDb.saveSubscription(freeSub);
      alert('Downgraded to Free Plan.');
      return;
    }

    const calculatedPrice = price - (price * discount) / 100;
    
    // Simulate Stripe Checkout Overlay
    const confirmPayment = window.confirm(
      `Stripe checkout dialog simulator:\n---------------------------------\nCharge: $${calculatedPrice.toFixed(2)}\nPlan: ${planName}\n\nConfirm credit card payment?`
    );

    if (confirmPayment) {
      const activeSub = {
        plan: planName,
        price: calculatedPrice,
        features: planName === 'Premium Plan' ? plans[1]?.features : plans[2]?.features,
        billingCycle: 'monthly',
        status: 'active',
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };

      setSub(activeSub);
      localDb.saveSubscription(activeSub);

      // Reward points
      const user = localDb.getUser();
      user.xp += 100;
      user.coins += 50;
      localDb.saveUser(user);

      alert(`Subscription successful! Welcome to ${planName}.\nYour invoice has been updated.\nXP rewarded: +100!`);
    }
  };

  return (
    <div className="page-container">
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <CreditCard size={32} className="text-gradient" /> Subscription Plans & Payments
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Upgrade to unlock unlimited AI quiz generation, custom OCR uploads, proctoring controls, and student risk predicting metrics.
        </p>
      </div>

      {/* Subscription Pricing Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
        {plans.map((p) => {
          const isActive = sub.plan === p.name;
          const cycleLabel = p.cycle === 'free' ? '' : '/ month';
          const displayedPrice = p.price - (p.price * discount) / 100;

          return (
            <div
              key={p.name}
              className="glass-panel"
              style={{
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: isActive ? '1px solid var(--accent-indigo)' : '1px solid var(--border-primary)',
                boxShadow: isActive ? '0 0 15px var(--accent-indigo-glow)' : 'none',
                position: 'relative',
              }}
            >
              {isActive && (
                <span
                  style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    fontSize: '0.65rem',
                    padding: '2px 8px',
                    backgroundColor: 'var(--accent-indigo)',
                    borderRadius: '12px',
                    fontWeight: 700,
                  }}
                >
                  ACTIVE PLAN
                </span>
              )}

              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginBottom: '8px' }}>{p.name}</h3>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '20px' }}>
                  <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                    ${displayedPrice.toFixed(0)}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{cycleLabel}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '14px 0' }}>
                  {p.features.map((f, index) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Check size={14} style={{ color: 'var(--accent-cyan)' }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                className="cyber-btn"
                onClick={() => handleCheckout(p.name, p.price)}
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  marginTop: '20px',
                  backgroundColor: isActive ? 'transparent' : 'var(--accent-indigo)',
                  borderColor: isActive ? 'var(--border-primary)' : 'var(--accent-indigo)',
                }}
              >
                <span>{isActive ? 'Current Plan' : 'Select Plan'}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Coupon code box & invoice downloads */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Coupon code verification */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Ticket size={20} style={{ color: 'var(--warning)' }} /> Coupon & Referral Codes
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Have a promotional code or affiliate referral link? Apply it below to reduce billing prices.
          </p>

          <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              placeholder="e.g. SAVE20"
              value={coupon}
              onChange={(e) => setCoupon(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="cyber-btn" style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }}>
              Verify Code
            </button>
          </form>
          {couponApplied && (
            <p style={{ fontSize: '0.8rem', color: 'var(--success)', marginTop: '8px' }}>
              ✓ Code SAVE20 verified: 20% discount applied to pricing columns above!
            </p>
          )}
        </div>

        {/* Invoice list */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={20} style={{ color: 'var(--success)' }} /> Payments & Invoices
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '12px',
                backgroundColor: 'rgba(255,255,255,0.02)',
                borderRadius: '8px',
                border: '1px solid var(--border-muted)',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Stripe Invoice #INV-8739</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Status: Succeeded | Date: Today</div>
              </div>
              <button
                className="cyber-btn"
                onClick={() => alert('Downloading PDF Invoice #INV-8739... Done.')}
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                <Download size={12} /> Invoices PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
