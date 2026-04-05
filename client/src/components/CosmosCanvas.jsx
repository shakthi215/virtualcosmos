import { useRef, useEffect, useCallback } from 'react';
import { useCosmosStore } from '../store';
import { usePixiCosmos } from '../hooks/usePixiCosmos';
import { useMovement } from '../hooks/useMovement';
import { addToast } from './toastBus';

export default function CosmosCanvas({ sendPosition, selfData, theme }) {
  const containerRef = useRef(null);
  const previousConnectionsRef = useRef(new Set());
  const previousUserIdsRef = useRef(new Set());
  const { users, activeConnections } = useCosmosStore();

  const { upsertUserSprite, removeUserSprite } = usePixiCosmos({
    containerRef,
    theme,
  });

  const handlePositionChange = useCallback(
    (position) => {
      const { self } = useCosmosStore.getState();
      if (!self) {
        return;
      }

      useCosmosStore.setState((state) => ({
        self: { ...state.self, position },
      }));

      sendPosition(position);
    },
    [sendPosition]
  );

  const { setPosition } = useMovement({
    onPositionChange: handlePositionChange,
    initialPosition: selfData?.position || { x: 400, y: 300 },
    enabled: Boolean(selfData),
  });

  useEffect(() => {
    if (selfData?.position) {
      setPosition(selfData.position);
    }
  }, [selfData?.position, setPosition]);

  useEffect(() => {
    if (!selfData) {
      return;
    }

    upsertUserSprite(selfData.userId, selfData, true);
  }, [selfData, upsertUserSprite]);

  useEffect(() => {
    const currentUserIds = new Set();

    users.forEach((user, userId) => {
      currentUserIds.add(userId);
      if (selfData && userId === selfData.userId) {
        return;
      }

      upsertUserSprite(userId, user, false);
    });

    previousUserIdsRef.current.forEach((userId) => {
      if (!currentUserIds.has(userId)) {
        removeUserSprite(userId);
      }
    });

    previousUserIdsRef.current = currentUserIds;
  }, [removeUserSprite, selfData, upsertUserSprite, users]);

  useEffect(() => {
    const currentIds = new Set(activeConnections.keys());

    currentIds.forEach((userId) => {
      if (!previousConnectionsRef.current.has(userId)) {
        const info = activeConnections.get(userId);
        if (info) {
          addToast({
            message: `${info.withAvatar} ${info.withUsername} entered your range`,
            icon: 'LINK',
            color: info.withColor,
            duration: 3000,
          });
        }
      }
    });

    previousConnectionsRef.current.forEach((userId) => {
      if (!currentIds.has(userId)) {
        addToast({
          message: 'Connection lost. User moved out of range.',
          icon: 'OUT',
          color: '#f472b6',
          duration: 2500,
        });
      }
    });

    previousConnectionsRef.current = currentIds;
  }, [activeConnections]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100vw', height: '100vh', cursor: 'crosshair' }}
      tabIndex={0}
    />
  );
}
