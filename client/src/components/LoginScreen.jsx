import { useEffect, useRef, useState } from 'react';
import { useViewport } from '../hooks/useViewport';

const TAGLINE_WORDS = ['Connect.', 'Explore.', 'Communicate.'];
const COSMOS_ICON = '\u{1F30C}';
const DIAMOND = '\u25C8';
const ARROW_KEYS = '\u2191\u2193\u2190\u2192';

export default function LoginScreen({ onJoin, theme, onToggleTheme }) {
  const [username, setUsername] = useState('');
  const [wordIdx, setWordIdx] = useState(0);
  const [glitchActive, setGlitchActive] = useState(false);
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const { width, height } = useViewport();
  const backgroundColor = theme === 'light' ? '#f4f7ff' : '#020408';
  const starTint = theme === 'light' ? 'rgba(78, 106, 162, ' : 'rgba(148, 163, 184, ';
  const isCompact = width < 640;
  const isShort = height < 760;

  useEffect(() => {
    const intervalId = setInterval(() => {
      setGlitchActive(true);
      setTimeout(() => {
        setWordIdx((idx) => (idx + 1) % TAGLINE_WORDS.length);
        setGlitchActive(false);
      }, 300);
    }, 2200);

    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const points = Array.from({ length: 200 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      alpha: Math.random(),
      dAlpha: (Math.random() - 0.5) * 0.008,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      points.forEach((point) => {
        point.x += point.vx;
        point.y += point.vy;
        point.alpha += point.dAlpha;

        if (point.alpha <= 0 || point.alpha >= 1) {
          point.dAlpha *= -1;
        }
        if (point.x < 0) point.x = width;
        if (point.x > width) point.x = 0;
        if (point.y < 0) point.y = height;
        if (point.y > height) point.y = 0;

        ctx.beginPath();
        ctx.arc(point.x, point.y, point.r, 0, Math.PI * 2);
        ctx.fillStyle = `${starTint}${Math.max(0, Math.min(1, point.alpha))})`;
        ctx.fill();
      });

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', onResize);
    };
  }, [backgroundColor, starTint]);

  const handleJoin = (event) => {
    event?.preventDefault();
    const fallback = `Star_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    onJoin(username.trim() || fallback);
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100vw',
        height: '100vh',
        overflowX: 'hidden',
        overflowY: 'auto',
        background: 'var(--cosmos-bg)',
      }}
    >
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, zIndex: 0 }} />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          background: 'var(--hero-glow)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          height: '1px',
          zIndex: 2,
          background: 'var(--scanline)',
          animation: 'scanline 6s linear infinite',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: isCompact ? '72px 16px 24px' : '32px 20px',
        }}
      >
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          style={{
            position: 'absolute',
            top: isCompact ? 12 : 16,
            right: isCompact ? 12 : 16,
          }}
        >
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>

        <div
          className="holo-panel animate-fadeInUp"
          style={{
            width: '100%',
            maxWidth: 440,
            margin: '0 auto',
            borderRadius: 16,
            padding: isCompact ? '28px 20px 24px' : isShort ? '36px 32px' : '48px 40px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((position) => (
            <div
              key={position}
              style={{
                position: 'absolute',
                top: position.includes('top') ? 0 : 'auto',
                bottom: position.includes('bottom') ? 0 : 'auto',
                left: position.includes('left') ? 0 : 'auto',
                right: position.includes('right') ? 0 : 'auto',
                width: 20,
                height: 20,
                borderTop: position.includes('top')
                  ? '2px solid var(--cosmos-border)'
                  : 'none',
                borderBottom: position.includes('bottom')
                  ? '2px solid var(--cosmos-border)'
                  : 'none',
                borderLeft: position.includes('left')
                  ? '2px solid var(--cosmos-border)'
                  : 'none',
                borderRight: position.includes('right')
                  ? '2px solid var(--cosmos-border)'
                  : 'none',
              }}
            />
          ))}

          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div
              style={{
                fontSize: isCompact ? 38 : 48,
                marginBottom: 8,
                filter: 'drop-shadow(0 0 20px rgba(96,165,250,0.6))',
                animation: 'float 3s ease-in-out infinite',
                display: 'inline-block',
              }}
            >
              {COSMOS_ICON}
            </div>

            <h1
              className="font-orbitron holo-text"
              style={{
                fontSize: isCompact ? 28 : 36,
                fontWeight: 900,
                letterSpacing: '0.1em',
                marginBottom: 4,
              }}
            >
              NEBULA
            </h1>

            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: isCompact ? 10 : 11,
                letterSpacing: isCompact ? '0.2em' : '0.3em',
                fontFamily: 'Orbitron',
              }}
            >
              VIRTUAL COSMOS v1.0
            </p>
          </div>

          <div
            style={{
              textAlign: 'center',
              marginBottom: 32,
              height: isCompact ? 24 : 28,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                fontFamily: 'Orbitron',
                fontSize: isCompact ? 12 : 14,
                color: '#60a5fa',
                letterSpacing: '0.15em',
                opacity: glitchActive ? 0.2 : 1,
                transition: 'opacity 0.15s',
                textShadow: glitchActive
                  ? '2px 0 #f472b6, -2px 0 #34d399'
                  : '0 0 20px rgba(96,165,250,0.5)',
              }}
            >
              {TAGLINE_WORDS[wordIdx]}
            </span>
          </div>

          <div onKeyDown={(event) => event.key === 'Enter' && handleJoin()}>
            <div style={{ marginBottom: 12 }}>
              <label
                style={{
                  display: 'block',
                  fontSize: 10,
                  letterSpacing: '0.2em',
                  color: 'var(--text-secondary)',
                  fontFamily: 'Orbitron',
                  marginBottom: 8,
                }}
              >
                CALL SIGN
              </label>
              <input
                className="input-cosmos"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter your identity..."
                maxLength={20}
                style={{
                  width: '100%',
                  padding: isCompact ? '11px 14px' : '12px 16px',
                  borderRadius: 8,
                  fontSize: isCompact ? 13 : 14,
                }}
                autoFocus
              />
            </div>

            <button
              className="btn-cosmos"
              onClick={handleJoin}
              style={{
                width: '100%',
                padding: isCompact ? '12px' : '14px',
                borderRadius: 8,
                fontSize: isCompact ? 11 : 12,
                fontWeight: 700,
                cursor: 'pointer',
                letterSpacing: '0.2em',
                marginTop: 8,
              }}
            >
              {`${DIAMOND} ENTER THE COSMOS`}
            </button>
          </div>

          <div
            style={{
              marginTop: isCompact ? 20 : 28,
              padding: isCompact ? '14px' : '16px',
              background: 'var(--panel-overlay)',
              borderRadius: 8,
              border: '1px solid var(--line-soft)',
            }}
          >
            <p
              style={{
                fontSize: 10,
                color: 'var(--text-secondary)',
                letterSpacing: '0.15em',
                marginBottom: isCompact ? 8 : 10,
                fontFamily: 'Orbitron',
              }}
            >
              NAVIGATION PROTOCOL
            </p>
            {[
              [`WASD / ${ARROW_KEYS}`, 'Move your orb'],
              ['Proximity', 'Auto-connect chat'],
              ['Distance', 'Auto-disconnect'],
            ].map(([key, value]) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  marginBottom: 6,
                  flexWrap: isCompact ? 'wrap' : 'nowrap',
                }}
              >
                <span style={{ fontSize: 11, color: '#60a5fa', fontFamily: 'Orbitron' }}>
                  {key}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
