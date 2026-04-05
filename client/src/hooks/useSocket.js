import { useEffect, useCallback } from 'react';
import socket from '../socket';
import { useCosmosStore } from '../store';

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || '';

export function useSocket() {
  const {
    setSelf,
    setUsers,
    upsertUser,
    removeUser,
    updateUserPosition,
    setUserConnections,
    addConnection,
    removeConnection,
    addMessage,
    setMessages,
    setTyping,
    setConnected,
    reset,
  } = useCosmosStore();

  useEffect(() => {
    socket.connect();

    const handleConnect = () => {
      setConnected(true);
    };

    const handleDisconnect = () => {
      reset();
    };

    const handleSelfJoined = (userData) => {
      setSelf(userData);
      upsertUser(userData);
    };

    const handleUsersSnapshot = (usersArray) => {
      setUsers(usersArray);
    };

    const handleUserJoined = (user) => {
      upsertUser(user);
    };

    const handleUserMoved = ({ userId, position }) => {
      updateUserPosition(userId, position);
    };

    const handleUserLeft = ({ userId }) => {
      removeUser(userId);
    };

    const handleConnectionState = ({ userId, activeConnections }) => {
      setUserConnections(userId, activeConnections);
    };

    const handleProximityConnect = async ({
      withUserId,
      withUsername,
      withColor,
      withAvatar,
      roomId,
    }) => {
      addConnection(withUserId, {
        withUserId,
        withUsername,
        withColor,
        withAvatar,
        roomId,
      });

      try {
        const response = await fetch(`${API_BASE_URL}/api/messages/${roomId}`);
        if (!response.ok) {
          return;
        }

        const roomMessages = await response.json();
        setMessages(roomId, roomMessages);
      } catch {
        setMessages(roomId, []);
      }
    };

    const handleProximityDisconnect = ({ withUserId }) => {
      removeConnection(withUserId);
    };

    const handleChatMessage = (message) => {
      addMessage(message.roomId, message);
    };

    const handleUserTyping = ({ username, isTyping, roomId }) => {
      setTyping(roomId, username, isTyping);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('self_joined', handleSelfJoined);
    socket.on('users_snapshot', handleUsersSnapshot);
    socket.on('user_joined', handleUserJoined);
    socket.on('user_moved', handleUserMoved);
    socket.on('user_left', handleUserLeft);
    socket.on('user_connection_state', handleConnectionState);
    socket.on('proximity_connect', handleProximityConnect);
    socket.on('proximity_disconnect', handleProximityDisconnect);
    socket.on('chat_message', handleChatMessage);
    socket.on('user_typing', handleUserTyping);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('self_joined', handleSelfJoined);
      socket.off('users_snapshot', handleUsersSnapshot);
      socket.off('user_joined', handleUserJoined);
      socket.off('user_moved', handleUserMoved);
      socket.off('user_left', handleUserLeft);
      socket.off('user_connection_state', handleConnectionState);
      socket.off('proximity_connect', handleProximityConnect);
      socket.off('proximity_disconnect', handleProximityDisconnect);
      socket.off('chat_message', handleChatMessage);
      socket.off('user_typing', handleUserTyping);
      socket.disconnect();
    };
  }, [
    addConnection,
    addMessage,
    removeConnection,
    removeUser,
    reset,
    setConnected,
    setMessages,
    setSelf,
    setTyping,
    setUserConnections,
    setUsers,
    updateUserPosition,
    upsertUser,
  ]);

  const sendPosition = useCallback((position) => {
    socket.emit('position_update', { position });
  }, []);

  const sendMessage = useCallback((roomId, content) => {
    socket.emit('chat_message', { roomId, content });
  }, []);

  const sendTyping = useCallback((roomId, isTyping) => {
    socket.emit('typing', { roomId, isTyping });
  }, []);

  const joinCosmos = useCallback((username) => {
    socket.emit('join_cosmos', { username });
  }, []);

  return { sendPosition, sendMessage, sendTyping, joinCosmos };
}
