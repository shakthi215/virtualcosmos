import { useEffect, useRef } from 'react';

const SPEED = 4;
const WORLD_WIDTH = 2400;
const WORLD_HEIGHT = 1600;

export function useMovement({ onPositionChange, initialPosition, enabled }) {
  const posRef = useRef(initialPosition || { x: 400, y: 300 });
  const keysRef = useRef(new Set());
  const rafRef = useRef(null);
  const lastEmitRef = useRef(0);
  const enabledRef = useRef(enabled);
  const onPositionChangeRef = useRef(onPositionChange);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    onPositionChangeRef.current = onPositionChange;
  }, [onPositionChange]);

  useEffect(() => {
    const isTypingTarget = (target) => {
      if (!target || !(target instanceof HTMLElement)) {
        return false;
      }

      const tagName = target.tagName;
      return (
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        target.isContentEditable
      );
    };

    const tick = () => {
      if (enabledRef.current) {
        const keys = keysRef.current;
        let { x, y } = posRef.current;
        let moved = false;

        if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) {
          y = Math.max(30, y - SPEED);
          moved = true;
        }
        if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) {
          y = Math.min(WORLD_HEIGHT - 30, y + SPEED);
          moved = true;
        }
        if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) {
          x = Math.max(30, x - SPEED);
          moved = true;
        }
        if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) {
          x = Math.min(WORLD_WIDTH - 30, x + SPEED);
          moved = true;
        }

        if (moved) {
          posRef.current = { x, y };
          const now = Date.now();
          if (now - lastEmitRef.current > 50) {
            onPositionChangeRef.current({ x, y });
            lastEmitRef.current = now;
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    const handleKeyDown = (e) => {
      if (isTypingTarget(e.target)) {
        return;
      }

      keysRef.current.add(e.key);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
    };
    const handleKeyUp = (e) => {
      if (isTypingTarget(e.target)) {
        return;
      }

      keysRef.current.delete(e.key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const setPosition = (pos) => {
    posRef.current = pos;
  };

  return { posRef, setPosition };
}
