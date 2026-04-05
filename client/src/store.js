import { create } from 'zustand';

function toUserMap(usersArray) {
  const users = new Map();
  usersArray.forEach((user) => {
    users.set(user.userId, user);
  });
  return users;
}

export const useCosmosStore = create((set) => ({
  self: null,
  users: new Map(),
  activeConnections: new Map(),
  openChat: null,
  messages: new Map(),
  typingUsers: new Map(),
  isConnected: false,

  reset: () =>
    set({
      self: null,
      users: new Map(),
      activeConnections: new Map(),
      openChat: null,
      messages: new Map(),
      typingUsers: new Map(),
      isConnected: false,
    }),

  setSelf: (self) => set({ self }),

  setUsers: (usersArray) =>
    set((state) => ({
      users: toUserMap(usersArray),
      self: state.self
        ? usersArray.find((user) => user.userId === state.self.userId) || state.self
        : state.self,
    })),

  upsertUser: (user) =>
    set((state) => {
      const users = new Map(state.users);
      const previous = users.get(user.userId) || {};
      users.set(user.userId, { ...previous, ...user });

      return {
        users,
        self:
          state.self?.userId === user.userId ? { ...state.self, ...user } : state.self,
      };
    }),

  removeUser: (userId) =>
    set((state) => {
      const users = new Map(state.users);
      users.delete(userId);

      const activeConnections = new Map(state.activeConnections);
      const removedConnection = activeConnections.get(userId);
      activeConnections.delete(userId);

      let openChat = state.openChat;
      if (openChat?.withUserId === userId) {
        openChat = activeConnections.values().next().value || null;
      }

      const typingUsers = new Map(state.typingUsers);
      if (removedConnection?.roomId) {
        typingUsers.delete(removedConnection.roomId);
      }

      return { users, activeConnections, openChat, typingUsers };
    }),

  updateUserPosition: (userId, position) =>
    set((state) => {
      const users = new Map(state.users);
      const user = users.get(userId);
      if (!user) {
        return {};
      }

      users.set(userId, { ...user, position });

      return {
        users,
        self:
          state.self?.userId === userId ? { ...state.self, position } : state.self,
      };
    }),

  setUserConnections: (userId, activeConnectionIds) =>
    set((state) => {
      const users = new Map(state.users);
      const user = users.get(userId);
      if (!user) {
        return {};
      }

      users.set(userId, {
        ...user,
        activeConnections: activeConnectionIds,
      });

      return {
        users,
        self:
          state.self?.userId === userId
            ? { ...state.self, activeConnections: activeConnectionIds }
            : state.self,
      };
    }),

  addConnection: (userId, info) =>
    set((state) => {
      const activeConnections = new Map(state.activeConnections);
      activeConnections.set(userId, info);

      return {
        activeConnections,
        openChat:
          state.openChat && activeConnections.has(state.openChat.withUserId)
            ? state.openChat
            : info,
      };
    }),

  removeConnection: (userId) =>
    set((state) => {
      const activeConnections = new Map(state.activeConnections);
      const removedConnection = activeConnections.get(userId);
      activeConnections.delete(userId);

      const typingUsers = new Map(state.typingUsers);
      if (removedConnection?.roomId) {
        typingUsers.delete(removedConnection.roomId);
      }

      let openChat = state.openChat;
      if (openChat?.withUserId === userId) {
        openChat = activeConnections.values().next().value || null;
      }

      return { activeConnections, openChat, typingUsers };
    }),

  setOpenChat: (chat) =>
    set((state) => ({
      openChat:
        chat && state.activeConnections.has(chat.withUserId)
          ? state.activeConnections.get(chat.withUserId)
          : null,
    })),

  addMessage: (roomId, message) =>
    set((state) => {
      const messages = new Map(state.messages);
      const existing = messages.get(roomId) || [];
      messages.set(roomId, [...existing, message]);
      return { messages };
    }),

  setMessages: (roomId, roomMessages) =>
    set((state) => {
      const messages = new Map(state.messages);
      messages.set(roomId, roomMessages);
      return { messages };
    }),

  setTyping: (roomId, username, isTyping) =>
    set((state) => {
      const typingUsers = new Map(state.typingUsers);
      const roomTyping = new Set(typingUsers.get(roomId) || []);

      if (isTyping) {
        roomTyping.add(username);
      } else {
        roomTyping.delete(username);
      }

      if (roomTyping.size === 0) {
        typingUsers.delete(roomId);
      } else {
        typingUsers.set(roomId, roomTyping);
      }

      return { typingUsers };
    }),

  setConnected: (isConnected) => set({ isConnected }),
}));
