import { useCallback, useEffect, useRef } from 'react';
import * as PIXI from 'pixi.js';
import { useCosmosStore } from '../store';

const WORLD_W = 2400;
const WORLD_H = 1600;
const PROXIMITY_RADIUS = 150;
const DEFAULT_AVATAR = '\u{1F30C}';

const STAR_LAYERS = [
  { count: 300, alpha: 0.3, size: 0.8 },
  { count: 150, alpha: 0.5, size: 1.2 },
  { count: 60, alpha: 0.8, size: 1.8 },
];

function hexToNum(hex) {
  return parseInt(hex.replace('#', ''), 16);
}

function lerpColor(a, b, t) {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;

  return (
    (Math.round(ar + (br - ar) * t) << 16) |
    (Math.round(ag + (bg - ag) * t) << 8) |
    Math.round(ab + (bb - ab) * t)
  );
}

const THEME_TOKENS = {
  light: {
    background: 0xf5f7ff,
    grid: 0xb8c6e0,
    border: 0x8aa4d4,
    nebulas: [0xdce7ff, 0xe7ddff, 0xdff5ff, 0xf3eed9],
  },
  dark: {
    background: 0x020408,
    grid: 0x0a1a30,
    border: 0x1e3a5f,
    nebulas: [0x1a0a3a, 0x0a1a2a, 0x0a2a1a, 0x1a1a0a],
  },
};

export function usePixiCosmos({ containerRef, theme = 'light' }) {
  const appRef = useRef(null);
  const appReadyRef = useRef(false);
  const userSpritesRef = useRef(new Map());
  const connectionLinesRef = useRef(new Map());
  const worldRef = useRef(null);
  const cameraRef = useRef({ x: 0, y: 0 });
  const starsRef = useRef([]);
  const themeTokens = THEME_TOKENS[theme] || THEME_TOKENS.light;
  const selfLabelColor = theme === 'light' ? 0x10203f : 0xffffff;
  const shadowColor = theme === 'light' ? 0xeff4ff : 0x000000;

  const createStars = useCallback((world) => {
    const starContainer = new PIXI.Container();
    world.addChild(starContainer);

    STAR_LAYERS.forEach((layer) => {
      for (let idx = 0; idx < layer.count; idx += 1) {
        const star = new PIXI.Graphics();
        star.circle(0, 0, layer.size).fill({ color: 0xffffff, alpha: layer.alpha });
        star.position.set(Math.random() * WORLD_W, Math.random() * WORLD_H);
        starContainer.addChild(star);
        starsRef.current.push({
          graphic: star,
          twinkleOffset: Math.random() * Math.PI * 2,
          baseAlpha: layer.alpha,
        });
      }
    });

    for (let idx = 0; idx < 6; idx += 1) {
      const nebula = new PIXI.Graphics();
      const color = themeTokens.nebulas[Math.floor(Math.random() * themeTokens.nebulas.length)];

      nebula
        .ellipse(0, 0, 200 + Math.random() * 300, 120 + Math.random() * 200)
        .fill({ color, alpha: 0.3 });
      nebula.position.set(
        200 + Math.random() * (WORLD_W - 400),
        200 + Math.random() * (WORLD_H - 400)
      );
      world.addChild(nebula);
    }
  }, [themeTokens.nebulas]);

  const upsertUserSprite = useCallback((userId, userData, isSelf) => {
    const world = worldRef.current;
    if (!world) {
      return;
    }

    let entry = userSpritesRef.current.get(userId);

    if (!entry) {
      const container = new PIXI.Container();
      const proximityRing = new PIXI.Graphics();
      const orb = new PIXI.Graphics();
      const avatarText = new PIXI.Text({
        text: userData.avatar || DEFAULT_AVATAR,
        style: { fontSize: isSelf ? 20 : 16 },
      });
      const label = new PIXI.Text({
        text: userData.username,
        style: {
          fontFamily: 'Space Mono, monospace',
          fontSize: 11,
          fill: isSelf ? selfLabelColor : hexToNum(userData.color || '#60a5fa'),
          fontWeight: isSelf ? '700' : '400',
          dropShadow: {
            color: shadowColor,
            blur: 6,
            distance: 0,
            alpha: theme === 'light' ? 0.25 : 0.8,
          },
        },
      });

      avatarText.anchor.set(0.5);
      label.anchor.set(0.5);
      label.position.set(0, 30);

      container.addChild(proximityRing);
      container.addChild(orb);
      container.addChild(avatarText);
      container.addChild(label);

      if (isSelf) {
        const badge = new PIXI.Text({
          text: 'YOU',
          style: {
            fontFamily: 'Orbitron, monospace',
            fontSize: 8,
            fill: 0x60a5fa,
            letterSpacing: 2,
          },
        });
        badge.anchor.set(0.5);
        badge.position.set(0, -32);
        container.addChild(badge);
      }

      entry = { container, proximityRing, orb, avatarText, label, pulseT: 0 };
      userSpritesRef.current.set(userId, entry);
      world.addChild(container);
    }

    const color = hexToNum(userData.color || '#60a5fa');
    const size = isSelf ? 18 : 14;

    entry.proximityRing.clear();
    entry.proximityRing.circle(0, 0, PROXIMITY_RADIUS).stroke({ color, alpha: 0.07, width: 1.5 });
    entry.proximityRing.circle(0, 0, PROXIMITY_RADIUS).fill({ color, alpha: 0.02 });

    entry.orb.clear();
    for (let radius = size + 12; radius >= size; radius -= 2) {
      const alpha = 0.08 * ((size + 12 - radius) / 12);
      entry.orb.circle(0, 0, radius).fill({ color, alpha });
    }
    entry.orb.circle(0, 0, size).fill({ color, alpha: 0.9 });
    entry.orb.circle(-size * 0.25, -size * 0.25, size * 0.3).fill({ color: 0xffffff, alpha: 0.25 });

    entry.avatarText.text = userData.avatar || DEFAULT_AVATAR;
    entry.label.text = userData.username;

    if (userData.position) {
      entry.container.position.set(userData.position.x, userData.position.y);
    }
  }, [selfLabelColor, shadowColor, theme]);

  const removeUserSprite = useCallback((userId) => {
    const entry = userSpritesRef.current.get(userId);
    if (!entry || !worldRef.current) {
      return;
    }

    worldRef.current.removeChild(entry.container);
    entry.container.destroy({ children: true });
    userSpritesRef.current.delete(userId);
  }, []);

  const updateConnectionLines = useCallback((selfData, allUsers, connections) => {
    const world = worldRef.current;
    if (!world || !selfData?.position) {
      return;
    }

    const activeRoomIds = new Set();

    connections.forEach((info, userId) => {
      const otherUser = allUsers.get(userId);
      if (!otherUser?.position) {
        return;
      }

      activeRoomIds.add(info.roomId);

      let line = connectionLinesRef.current.get(info.roomId);
      if (!line) {
        line = new PIXI.Graphics();
        world.addChildAt(line, 1);
        connectionLinesRef.current.set(info.roomId, line);
      }

      const selfColor = hexToNum(selfData.color || '#60a5fa');
      const otherColor = hexToNum(otherUser.color || '#a78bfa');
      const midColor = lerpColor(selfColor, otherColor, 0.5);
      const dx = otherUser.position.x - selfData.position.x;
      const dy = otherUser.position.y - selfData.position.y;
      const distance = Math.hypot(dx, dy);
      const segments = Math.max(1, Math.floor(distance / 12));

      line.clear();

      for (let idx = 0; idx < segments; idx += 1) {
        if (idx % 2 !== 0) {
          continue;
        }

        const t0 = idx / segments;
        const t1 = Math.min(1, (idx + 0.5) / segments);
        const x0 = selfData.position.x + dx * t0;
        const y0 = selfData.position.y + dy * t0;
        const x1 = selfData.position.x + dx * t1;
        const y1 = selfData.position.y + dy * t1;

        line.moveTo(x0, y0).lineTo(x1, y1).stroke({
          color: midColor,
          alpha: 0.5,
          width: 1.5,
        });
      }

      line.circle(selfData.position.x, selfData.position.y, 3).fill({ color: selfColor, alpha: 0.8 });
      line.circle(otherUser.position.x, otherUser.position.y, 3).fill({ color: otherColor, alpha: 0.8 });
    });

    connectionLinesRef.current.forEach((line, roomId) => {
      if (activeRoomIds.has(roomId)) {
        return;
      }

      world.removeChild(line);
      line.destroy();
      connectionLinesRef.current.delete(roomId);
    });
  }, []);

  const updateCamera = useCallback((selfPosition, screenW, screenH) => {
    const world = worldRef.current;
    if (!world) {
      return;
    }

    const targetX = screenW / 2 - selfPosition.x;
    const targetY = screenH / 2 - selfPosition.y;
    const minX = Math.min(0, screenW - WORLD_W);
    const minY = Math.min(0, screenH - WORLD_H);
    const clampedX = Math.max(minX, Math.min(0, targetX));
    const clampedY = Math.max(minY, Math.min(0, targetY));

    cameraRef.current.x += (clampedX - cameraRef.current.x) * 0.08;
    cameraRef.current.y += (clampedY - cameraRef.current.y) * 0.08;
    world.position.set(cameraRef.current.x, cameraRef.current.y);
  }, []);

  useEffect(() => {
    let mounted = true;
    const userSprites = userSpritesRef.current;
    const connectionLines = connectionLinesRef.current;

    const init = async () => {
      const app = new PIXI.Application();
      appRef.current = app;
      appReadyRef.current = false;

      await app.init({
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: themeTokens.background,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });

      appReadyRef.current = true;

      if (!mounted) {
        appRef.current = null;
        appReadyRef.current = false;
        return;
      }

      if (containerRef.current) {
        containerRef.current.appendChild(app.canvas);
      }

      const world = new PIXI.Container();
      worldRef.current = world;
      app.stage.addChild(world);

      const background = new PIXI.Graphics();
      background.rect(0, 0, WORLD_W, WORLD_H).fill({ color: themeTokens.background });
      world.addChild(background);

      const grid = new PIXI.Graphics();
      for (let x = 0; x <= WORLD_W; x += 80) {
        grid.moveTo(x, 0).lineTo(x, WORLD_H).stroke({
          color: themeTokens.grid,
          alpha: theme === 'light' ? 0.55 : 0.4,
          width: 0.5,
        });
      }
      for (let y = 0; y <= WORLD_H; y += 80) {
        grid.moveTo(0, y).lineTo(WORLD_W, y).stroke({
          color: themeTokens.grid,
          alpha: theme === 'light' ? 0.55 : 0.4,
          width: 0.5,
        });
      }
      world.addChild(grid);

      const border = new PIXI.Graphics();
      border
        .rect(2, 2, WORLD_W - 4, WORLD_H - 4)
        .stroke({ color: themeTokens.border, alpha: 0.6, width: 2 });
      world.addChild(border);

      createStars(world);

      // Re-seed the fresh Pixi scene with the current store state so avatars
      // stay visible immediately after theme-driven canvas reinitialization.
      const currentState = useCosmosStore.getState();
      if (currentState.self) {
        upsertUserSprite(currentState.self.userId, currentState.self, true);
      }
      currentState.users.forEach((user, userId) => {
        if (currentState.self?.userId === userId) {
          return;
        }

        upsertUserSprite(userId, user, false);
      });

      const handleResize = () => {
        app.renderer.resize(window.innerWidth, window.innerHeight);
      };

      window.addEventListener('resize', handleResize);

      let elapsed = 0;
      app.ticker.add(() => {
        elapsed += 0.016;

        starsRef.current.forEach(({ graphic, twinkleOffset, baseAlpha }) => {
          graphic.alpha = baseAlpha * (0.7 + 0.3 * Math.sin(elapsed * 1.5 + twinkleOffset));
        });

        const state = useCosmosStore.getState();
        const selfData = state.self;

        userSpritesRef.current.forEach((entry, userId) => {
          entry.pulseT += 0.02;
          entry.proximityRing.scale.set(1 + 0.02 * Math.sin(entry.pulseT * 0.5));

          if (selfData?.userId === userId) {
            const bob = Math.sin(elapsed * 1.5) * 2;
            entry.orb.y = bob;
            entry.avatarText.y = bob;
          } else {
            entry.orb.y = 0;
            entry.avatarText.y = 0;
          }
        });

        if (selfData?.position) {
          updateCamera(selfData.position, app.renderer.width, app.renderer.height);
          const selfEntry = userSpritesRef.current.get(selfData.userId);
          if (selfEntry) {
            selfEntry.container.position.set(selfData.position.x, selfData.position.y);
          }
          updateConnectionLines(selfData, state.users, state.activeConnections);
        }

        state.users.forEach((user, userId) => {
          if (selfData?.userId === userId) {
            return;
          }

          const entry = userSpritesRef.current.get(userId);
          if (!entry || !user.position) {
            return;
          }

          entry.container.position.x += (user.position.x - entry.container.position.x) * 0.15;
          entry.container.position.y += (user.position.y - entry.container.position.y) * 0.15;
        });
      });

      return () => {
        window.removeEventListener('resize', handleResize);
      };
    };

    let cleanupResize;
    init().then((cleanup) => {
      cleanupResize = cleanup;
    });

    return () => {
      mounted = false;
      cleanupResize?.();

      if (appRef.current && appReadyRef.current) {
        appRef.current.ticker?.stop();
        appRef.current.destroy(true, { children: true });
      }

      appRef.current = null;
      appReadyRef.current = false;
      worldRef.current = null;
      starsRef.current = [];
      userSprites.clear();
      connectionLines.clear();
    };
  }, [containerRef, createStars, theme, themeTokens.background, themeTokens.border, themeTokens.grid, updateCamera, updateConnectionLines, upsertUserSprite]);

  return { upsertUserSprite, removeUserSprite };
}
