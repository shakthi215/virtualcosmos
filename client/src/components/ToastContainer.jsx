import { useState, useEffect, useCallback } from 'react';
import {
  nextToastId,
  registerToastHandler,
  unregisterToastHandler,
} from './toastBus';
import { useViewport } from '../hooks/useViewport';

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);
  const { width } = useViewport();
  const isMobile = width < 640;

  const addToastInternal = useCallback((toast) => {
    const id = nextToastId();
    setToasts(prev => [...prev.slice(-4), { ...toast, id }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, toast.duration || 3500);
  }, []);

  useEffect(() => {
    registerToastHandler(addToastInternal);
    return () => {
      unregisterToastHandler();
    };
  }, [addToastInternal]);

  return (
    <div style={{
      position: 'fixed', top: isMobile ? 64 : 80, left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 200,
      display: 'flex', flexDirection: 'column', gap: 8,
      pointerEvents: 'none',
      alignItems: 'center',
      width: isMobile ? 'calc(100vw - 24px)' : 'auto',
      maxWidth: '100%',
    }}>
      {toasts.map(toast => (
        <div key={toast.id} className="holo-panel animate-fadeInUp" style={{
          padding: isMobile ? '10px 14px' : '10px 20px',
          borderRadius: isMobile ? 18 : 40,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          borderColor: toast.color ? toast.color + '50' : 'var(--cosmos-border)',
          background: toast.color
            ? `linear-gradient(135deg, ${toast.color}18, var(--cosmos-surface))`
            : undefined,
          boxShadow: toast.color ? `0 0 20px ${toast.color}20` : undefined,
          fontSize: 12,
          whiteSpace: isMobile ? 'normal' : 'nowrap',
          width: isMobile ? '100%' : 'auto',
          justifyContent: 'center',
        }}>
          {toast.icon && <span style={{ fontSize: 16 }}>{toast.icon}</span>}
          <span style={{ color: toast.color || 'var(--text-primary)', fontFamily: 'Orbitron', letterSpacing: '0.05em', fontSize: 11 }}>
            {toast.message}
          </span>
        </div>
      ))}
    </div>
  );
}
