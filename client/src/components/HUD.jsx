import { useMemo } from 'react';
import { useCosmosStore } from '../store';
import { useViewport } from '../hooks/useViewport';

const WORLD_W = 2400;
const WORLD_H = 1600;
const MINI_W = 160;
const MINI_H = 107;
const COSMOS_ICON = '\u{1F30C}';
const USERS_ICON = '\u{1F465}';
const LINKS_ICON = '\u{1F517}';
const ARROW_KEYS = '\u2191\u2193\u2190\u2192';
const RIGHT_ARROW = '\u2192';
const SUN_ICON = '\u263C';
const MOON_ICON = '\u263E';

export default function HUD({ isConnected, theme, onToggleTheme }) {
  const { self, users, activeConnections } = useCosmosStore();
  const { width, height } = useViewport();
  const onlineCount = users.size;
  const connectionCount = activeConnections.size;
  const isTablet = width < 1024;
  const isMobile = width < 768;
  const isShort = height < 720;

  const miniMapDots = useMemo(() => {
    const dots = [];

    users.forEach((user) => {
      if (!user.position) {
        return;
      }

      const isSelf = self && user.userId === self.userId;
      dots.push({
        key: user.userId,
        x: (user.position.x / WORLD_W) * MINI_W,
        y: (user.position.y / WORLD_H) * MINI_H,
        color: user.color || '#60a5fa',
        isSelf,
        size: isSelf ? 4 : 3,
      });
    });

    if (self?.position && !users.has(self.userId)) {
      dots.push({
        key: 'self',
        x: (self.position.x / WORLD_W) * MINI_W,
        y: (self.position.y / WORLD_H) * MINI_H,
        color: self.color || '#60a5fa',
        isSelf: true,
        size: 4,
      });
    }

    return dots;
  }, [users, self]);

  return (
    <>
      <div
        style={{
          position: 'fixed',
          top: isMobile ? 12 : 20,
          left: isMobile ? 12 : 20,
          zIndex: 50,
          display: 'flex',
          flexDirection: 'column',
          gap: isMobile ? 6 : 8,
          maxWidth: isMobile ? 'calc(100vw - 24px)' : 240,
        }}
      >
        <div
          className="holo-panel"
          style={{
            padding: isMobile ? '8px 12px' : '10px 16px',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span style={{ fontSize: 20 }}>{COSMOS_ICON}</span>
          <div>
            <div
              className="font-orbitron holo-text"
              style={{ fontSize: 14, fontWeight: 900, letterSpacing: '0.1em' }}
            >
              NEBULA
            </div>
            <div
              style={{
                fontSize: 9,
                color: 'var(--text-secondary)',
                letterSpacing: '0.2em',
                fontFamily: 'Orbitron',
              }}
            >
              VIRTUAL COSMOS
            </div>
          </div>
        </div>

        <div className="holo-panel" style={{ padding: '8px 14px', borderRadius: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: isConnected ? '#34d399' : '#f87171',
                boxShadow: isConnected ? '0 0 8px #34d399' : '0 0 8px #f87171',
              }}
            />
            <span
              style={{
                fontSize: 10,
                fontFamily: 'Orbitron',
                letterSpacing: '0.15em',
                color: isConnected ? '#34d399' : '#f87171',
              }}
            >
              {isConnected ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>
        </div>

        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          style={{
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <span>{theme === 'light' ? MOON_ICON : SUN_ICON}</span>
          <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>

        <div className="holo-panel" style={{ padding: '12px 16px', borderRadius: 10 }}>
          {[
            { label: 'EXPLORERS', value: onlineCount, icon: USERS_ICON, color: '#60a5fa' },
            { label: 'LINKS', value: connectionCount, icon: LINKS_ICON, color: '#a78bfa' },
          ].map(({ label, value, icon, color }) => (
            <div
              key={label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
                paddingBottom: 8,
                borderBottom: label !== 'LINKS' ? '1px solid var(--line-softer)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 13 }}>{icon}</span>
                <span
                  style={{
                    fontSize: 9,
                    fontFamily: 'Orbitron',
                    letterSpacing: '0.15em',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {label}
                </span>
              </div>
              <span style={{ fontSize: 18, fontFamily: 'Orbitron', fontWeight: 700, color }}>
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {self && (
        <div
          className="holo-panel animate-fadeInUp"
          style={{
            position: 'fixed',
            top: isMobile ? 12 : 20,
            right: isMobile ? 12 : 20,
            zIndex: 50,
            padding: isMobile ? '10px 12px' : '12px 16px',
            borderRadius: 10,
            borderColor: `${self.color}40`,
            minWidth: isMobile ? 0 : 180,
            width: isMobile ? 'calc(100vw - 24px)' : isTablet ? 220 : 'auto',
            maxWidth: isMobile ? 260 : 280,
          }}
        >
          <div
            style={{
              fontSize: 9,
              fontFamily: 'Orbitron',
              letterSpacing: '0.2em',
              color: 'var(--text-tertiary)',
              marginBottom: 8,
            }}
          >
            YOUR IDENTITY
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: `radial-gradient(circle at 35% 35%, ${self.color}cc, ${self.color}44)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                boxShadow: `0 0 16px ${self.color}60`,
              }}
            >
              {self.avatar}
            </div>
            <div>
              <div
                style={{ fontFamily: 'Orbitron', fontWeight: 700, fontSize: 13, color: self.color }}
              >
                {self.username}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 2 }}>
                {Math.round(self.position?.x || 0)}, {Math.round(self.position?.y || 0)}
              </div>
            </div>
          </div>

          {connectionCount > 0 && (
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: '1px solid var(--line-soft)',
              }}
            >
              <div
                style={{
                  fontSize: 9,
                  fontFamily: 'Orbitron',
                  letterSpacing: '0.15em',
                  color: 'var(--text-tertiary)',
                  marginBottom: 6,
                }}
              >
                ACTIVE LINKS
              </div>
              {Array.from(activeConnections.values()).map((info) => (
                <div
                  key={info.withUserId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 4,
                  }}
                >
                  <div
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: info.withColor,
                      boxShadow: `0 0 6px ${info.withColor}`,
                    }}
                  />
                  <span style={{ fontSize: 11, color: info.withColor }}>{info.withAvatar}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-primary)' }}>
                    {info.withUsername}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!isMobile && (
        <div
          className="holo-panel"
          style={{
            position: 'fixed',
            bottom: isShort ? 16 : 24,
            left: isTablet ? 16 : 20,
            zIndex: 50,
            padding: 12,
            borderRadius: 10,
            transform: isTablet ? 'scale(0.92)' : 'none',
            transformOrigin: 'bottom left',
          }}
        >
        <div
          style={{
            fontSize: 9,
            fontFamily: 'Orbitron',
            letterSpacing: '0.2em',
            color: 'var(--text-tertiary)',
            marginBottom: 8,
          }}
        >
          COSMOS MAP
        </div>
        <div
          style={{
            width: MINI_W,
            height: MINI_H,
            background: 'var(--minimap-bg)',
            border: '1px solid var(--cosmos-border)',
            borderRadius: 6,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {[1, 2, 3].map((idx) => (
            <div
              key={`h${idx}`}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${(idx / 4) * 100}%`,
                height: 1,
                background: 'var(--line-softer)',
              }}
            />
          ))}
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={`v${idx}`}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${(idx / 6) * 100}%`,
                width: 1,
                background: 'var(--line-softer)',
              }}
            />
          ))}

          {miniMapDots.map((dot) => (
            <div
              key={dot.key}
              style={{
                position: 'absolute',
                left: dot.x - dot.size / 2,
                top: dot.y - dot.size / 2,
                width: dot.size,
                height: dot.size,
                borderRadius: '50%',
                background: dot.color,
                boxShadow: dot.isSelf
                  ? `0 0 6px ${dot.color}`
                  : `0 0 3px ${dot.color}80`,
                zIndex: dot.isSelf ? 2 : 1,
              }}
            />
          ))}
        </div>
        </div>
      )}

      <div
        style={{
          position: 'fixed',
          bottom: isMobile ? 12 : 24,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 50,
          width: isMobile ? 'calc(100vw - 24px)' : 'auto',
          maxWidth: isMobile ? 360 : 'none',
        }}
      >
        <div
          className="holo-panel"
          style={{
            padding: isMobile ? '8px 12px' : '8px 20px',
            borderRadius: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isMobile ? 10 : 16,
            flexWrap: 'wrap',
          }}
        >
          {[
            [`WASD / ${ARROW_KEYS}`, 'Move'],
            ['Proximity', 'Chat opens'],
          ].map(([key, value]) => (
            <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span style={{ fontSize: 10, fontFamily: 'Orbitron', color: '#60a5fa' }}>
                {key}
              </span>
              <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>
                {RIGHT_ARROW} {value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
