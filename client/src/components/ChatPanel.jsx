import { useCallback, useEffect, useRef, useState } from 'react';
import { useCosmosStore } from '../store';
import { useViewport } from '../hooks/useViewport';

const STATUS_DOT = '\u25C9';
const MIDDLE_DOT = '\u00B7';
const CLOSE_ICON = '\u2715';
const SEND_ICON = '\u2197';

export default function ChatPanel({ onSendMessage, onTyping }) {
  const { openChat, messages, typingUsers, self, activeConnections, setOpenChat } = useCosmosStore();
  const { width, height } = useViewport();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);
  const inputRef = useRef(null);

  const roomMessages = openChat ? messages.get(openChat.roomId) || [] : [];
  const typingSet = openChat ? typingUsers.get(openChat.roomId) || new Set() : new Set();
  const typingList = Array.from(typingSet).filter((name) => name !== self?.username);
  const connections = Array.from(activeConnections.entries());
  const isMobile = width < 768;
  const panelWidth = isMobile ? Math.min(width - 24, 420) : 340;
  const panelHeight = isMobile ? Math.min(360, height * 0.48) : 380;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages.length]);

  useEffect(() => {
    if (!openChat) {
      return;
    }

    const timeoutId = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(timeoutId);
  }, [openChat]);

  useEffect(() => {
    return () => {
      clearTimeout(typingTimerRef.current);
      if (openChat?.roomId && isTypingRef.current) {
        onTyping(openChat.roomId, false);
      }
    };
  }, [onTyping, openChat]);

  const stopTyping = useCallback(
    (roomId) => {
      if (!roomId || !isTypingRef.current) {
        return;
      }

      clearTimeout(typingTimerRef.current);
      isTypingRef.current = false;
      onTyping(roomId, false);
    },
    [onTyping]
  );

  const handleOpenChat = useCallback(
    (info) => {
      stopTyping(openChat?.roomId);
      setOpenChat(info);
    },
    [openChat, setOpenChat, stopTyping]
  );

  const handleCloseChat = useCallback(() => {
    stopTyping(openChat?.roomId);
    setOpenChat(null);
  }, [openChat, setOpenChat, stopTyping]);

  const handleSend = useCallback(() => {
    if (!input.trim() || !openChat) {
      return;
    }

    onSendMessage(openChat.roomId, input.trim());
    setInput('');
    stopTyping(openChat.roomId);
  }, [input, onSendMessage, openChat, stopTyping]);

  const handleInputChange = useCallback(
    (event) => {
      setInput(event.target.value);
      if (!openChat) {
        return;
      }

      if (!isTypingRef.current) {
        isTypingRef.current = true;
        onTyping(openChat.roomId, true);
      }

      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        isTypingRef.current = false;
        onTyping(openChat.roomId, false);
      }, 1500);
    },
    [onTyping, openChat]
  );

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  if (connections.length === 0) {
    return null;
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: isMobile ? 12 : 24,
        right: isMobile ? 12 : 24,
        left: isMobile ? 12 : 'auto',
        width: panelWidth,
        maxWidth: 'calc(100vw - 24px)',
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
        animation: 'fadeInUp 0.35s ease',
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: 4,
          padding: '0 4px',
          overflowX: 'auto',
        }}
      >
        {connections.map(([userId, info]) => (
          <button
            key={userId}
            onClick={() => handleOpenChat(info)}
            style={{
              padding: '6px 12px',
              borderRadius: '8px 8px 0 0',
              border: '1px solid',
              borderColor:
                openChat?.withUserId === userId
                  ? `${info.withColor}80`
                  : 'var(--cosmos-border)',
              background:
                openChat?.withUserId === userId
                  ? `linear-gradient(180deg, ${info.withColor}15, ${info.withColor}08)`
                  : 'var(--tab-bg)',
              color:
                openChat?.withUserId === userId
                  ? info.withColor
                  : 'var(--text-secondary)',
              fontSize: 11,
              fontFamily: 'Space Mono',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
              transition: 'all 0.2s',
              borderBottom:
                openChat?.withUserId === userId ? '1px solid transparent' : undefined,
            }}
          >
            <span style={{ fontSize: 14 }}>{info.withAvatar}</span>
            <span>{info.withUsername}</span>
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: info.withColor,
                boxShadow: `0 0 6px ${info.withColor}`,
                animation: 'pulse-ring 1.5s ease-out infinite',
                display: 'inline-block',
              }}
            />
          </button>
        ))}
      </div>

      {openChat && (
        <div
          className="holo-panel"
          style={{
            borderRadius: '0 8px 8px 8px',
          display: 'flex',
          flexDirection: 'column',
          height: panelHeight,
          overflow: 'hidden',
          borderTop: `1px solid ${openChat.withColor}40`,
          }}
        >
          <div
            style={{
              padding: isMobile ? '10px 12px' : '12px 16px',
              borderBottom: '1px solid var(--cosmos-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: `linear-gradient(90deg, ${openChat.withColor}10, transparent)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: `radial-gradient(circle at 35% 35%, ${openChat.withColor}cc, ${openChat.withColor}55)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 16,
                  boxShadow: `0 0 12px ${openChat.withColor}60`,
                }}
              >
                {openChat.withAvatar}
              </div>
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: openChat.withColor,
                    fontFamily: 'Orbitron',
                  }}
                >
                  {openChat.withUsername}
                </div>
                <div
                  style={{
                    fontSize: 9,
                    color: 'var(--text-secondary)',
                    letterSpacing: '0.1em',
                  }}
                >
                  {`${STATUS_DOT} IN RANGE ${MIDDLE_DOT} CONNECTED`}
                </div>
              </div>
            </div>
            <button
              onClick={handleCloseChat}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: 16,
                padding: 4,
                transition: 'color 0.2s',
              }}
              onMouseEnter={(event) => {
                event.target.style.color = '#f472b6';
              }}
              onMouseLeave={(event) => {
                event.target.style.color = 'var(--text-secondary)';
              }}
            >
              {CLOSE_ICON}
            </button>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: isMobile ? '10px 12px' : '12px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {roomMessages.length === 0 && (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  color: 'var(--text-secondary)',
                }}
              >
                <div style={{ fontSize: 28 }}>{'\u{1F4AC}'}</div>
                <p style={{ fontSize: 11, fontFamily: 'Orbitron', letterSpacing: '0.1em' }}>
                  CHANNEL OPEN
                </p>
                <p style={{ fontSize: 10, textAlign: 'center' }}>
                  Proximity link established.
                  <br />
                  Send a transmission.
                </p>
              </div>
            )}

            {roomMessages.map((message, index) => {
              const isSelfMessage = message.senderId === self?.userId;

              return (
                <div
                  key={message._id || index}
                  style={{
                    display: 'flex',
                    flexDirection: isSelfMessage ? 'row-reverse' : 'row',
                    alignItems: 'flex-end',
                    gap: 8,
                    animation: 'fadeInUp 0.2s ease',
                  }}
                >
                  {!isSelfMessage && (
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        flexShrink: 0,
                        background: `radial-gradient(circle at 35% 35%, ${message.senderColor}cc, ${message.senderColor}44)`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 12,
                        boxShadow: `0 0 8px ${message.senderColor}50`,
                      }}
                    >
                      {openChat.withAvatar}
                    </div>
                  )}
                  <div style={{ maxWidth: '75%' }}>
                    {!isSelfMessage && (
                      <div
                        style={{
                          fontSize: 9,
                          color: message.senderColor,
                          marginBottom: 3,
                          letterSpacing: '0.05em',
                          fontFamily: 'Orbitron',
                        }}
                      >
                        {message.senderName}
                      </div>
                    )}
                    <div
                      style={{
                        padding: '8px 12px',
                        borderRadius: isSelfMessage ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                        background: isSelfMessage
                          ? `linear-gradient(135deg, ${self?.color || '#60a5fa'}30, ${self?.color || '#60a5fa'}15)`
                          : 'var(--message-bg)',
                        border: `1px solid ${
                          isSelfMessage
                            ? `${self?.color || '#60a5fa'}40`
                            : 'var(--message-border)'
                        }`,
                        fontSize: 12,
                        lineHeight: 1.5,
                        color: isSelfMessage ? 'var(--text-primary)' : 'var(--text-primary)',
                        wordBreak: 'break-word',
                      }}
                    >
                      {message.content}
                    </div>
                    <div
                      style={{
                        fontSize: 9,
                        color: 'var(--text-secondary)',
                        marginTop: 3,
                        textAlign: isSelfMessage ? 'right' : 'left',
                      }}
                    >
                      {new Date(message.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              );
            })}

            {typingList.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: `radial-gradient(circle, ${openChat.withColor}44, transparent)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                  }}
                >
                  {openChat.withAvatar}
                </div>
                <div
                  style={{
                    padding: '8px 12px',
                    borderRadius: '12px 12px 12px 2px',
                    background: 'var(--message-bg)',
                    border: '1px solid var(--message-border)',
                    display: 'flex',
                    gap: 4,
                    alignItems: 'center',
                  }}
                >
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: '50%',
                        background: openChat.withColor,
                        animation: `typing-dot 1.2s ease-in-out ${idx * 0.2}s infinite`,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div
            style={{
              padding: isMobile ? '10px 12px' : '12px 16px',
              borderTop: '1px solid var(--cosmos-border)',
              display: 'flex',
              gap: 8,
            }}
          >
            <input
              ref={inputRef}
              className="input-cosmos"
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Transmit a message..."
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: 8,
                fontSize: 12,
              }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                border: `1px solid ${openChat.withColor}60`,
                background: input.trim()
                  ? `linear-gradient(135deg, ${openChat.withColor}25, ${openChat.withColor}10)`
                  : 'var(--button-muted-bg)',
                color: input.trim() ? openChat.withColor : 'var(--text-secondary)',
                cursor: input.trim() ? 'pointer' : 'default',
                fontSize: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
                flexShrink: 0,
              }}
            >
              {SEND_ICON}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
