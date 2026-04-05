import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import User from './models/User.js';
import Message from './models/Message.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const PORT = Number(process.env.PORT || 3001);
const PROXIMITY_RADIUS = Number(process.env.PROXIMITY_RADIUS || 150);
const WORLD_WIDTH = 2400;
const WORLD_HEIGHT = 1600;
const DB_SYNC_INTERVAL_MS = 5000;

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json());

const onlineUsers = new Map();
let mongoReady = false;

const COSMIC_AVATARS = [
  '\u{1F31F}',
  '\u2B50',
  '\u{1F319}',
  '\u2604\uFE0F',
  '\u{1FA90}',
  '\u{1F30C}',
  '\u{1F4AB}',
  '\u{1F320}',
  '\u{1F52E}',
  '\u{1F300}',
];
const COSMIC_COLORS = [
  '#60a5fa',
  '#a78bfa',
  '#34d399',
  '#f472b6',
  '#fb923c',
  '#38bdf8',
  '#4ade80',
  '#c084fc',
  '#f9a8d4',
  '#67e8f9',
];

function getRoomId(userIdA, userIdB) {
  return [userIdA, userIdB].sort().join('::');
}

function getDistance(posA, posB) {
  return Math.hypot(posA.x - posB.x, posA.y - posB.y);
}

function getOnlineUsersArray() {
  return Array.from(onlineUsers.values()).map((user) => ({
    userId: user.userId,
    username: user.username,
    color: user.color,
    avatar: user.avatar,
    position: user.position,
    activeConnections: [...user.activeConnections],
  }));
}

function findUserByUserId(userId) {
  for (const user of onlineUsers.values()) {
    if (user.userId === userId) {
      return user;
    }
  }
  return null;
}

function buildConnectionPayload(sourceUser, targetUser) {
  return {
    withUserId: targetUser.userId,
    withUsername: targetUser.username,
    withColor: targetUser.color,
    withAvatar: targetUser.avatar,
    roomId: getRoomId(sourceUser.userId, targetUser.userId),
  };
}

function broadcastConnectionState(user) {
  io.emit('user_connection_state', {
    userId: user.userId,
    activeConnections: [...user.activeConnections],
  });
}

function connectUsers(userA, userB) {
  const roomId = getRoomId(userA.userId, userB.userId);
  const alreadyConnected =
    userA.activeConnections.has(userB.userId) && userB.activeConnections.has(userA.userId);

  if (alreadyConnected) {
    return roomId;
  }

  userA.activeConnections.add(userB.userId);
  userB.activeConnections.add(userA.userId);

  io.to(userA.socketId).emit('proximity_connect', buildConnectionPayload(userA, userB));
  io.to(userB.socketId).emit('proximity_connect', buildConnectionPayload(userB, userA));
  broadcastConnectionState(userA);
  broadcastConnectionState(userB);

  console.log(`LINK ${userA.username} <-> ${userB.username}`);
  return roomId;
}

function disconnectUsers(userA, userB) {
  const roomId = getRoomId(userA.userId, userB.userId);
  const hadConnection =
    userA.activeConnections.has(userB.userId) || userB.activeConnections.has(userA.userId);

  if (!hadConnection) {
    return roomId;
  }

  userA.activeConnections.delete(userB.userId);
  userB.activeConnections.delete(userA.userId);

  io.to(userA.socketId).emit('proximity_disconnect', {
    withUserId: userB.userId,
    roomId,
  });
  io.to(userB.socketId).emit('proximity_disconnect', {
    withUserId: userA.userId,
    roomId,
  });
  broadcastConnectionState(userA);
  broadcastConnectionState(userB);

  console.log(`UNLINK ${userA.username} <-> ${userB.username}`);
  return roomId;
}

function reconcileProximityForUser(user) {
  for (const otherUser of onlineUsers.values()) {
    if (otherUser.socketId === user.socketId) {
      continue;
    }

    const inRange = getDistance(user.position, otherUser.position) < PROXIMITY_RADIUS;
    if (inRange) {
      connectUsers(user, otherUser);
    } else {
      disconnectUsers(user, otherUser);
    }
  }
}

async function connectDB() {
  if (!process.env.MONGODB_URI) {
    console.warn('MongoDB URI not provided. Running with in-memory presence and chat history only.');
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    mongoReady = true;
    await User.updateMany({ isOnline: true }, { isOnline: false, activeConnections: [] });
    console.log('MongoDB connected');
  } catch (error) {
    console.warn(`MongoDB unavailable, continuing without persistence: ${error.message}`);
  }
}

async function saveUser(user) {
  if (!mongoReady) {
    return;
  }

  await User.findOneAndUpdate(
    { userId: user.userId },
    {
      socketId: user.socketId,
      userId: user.userId,
      username: user.username,
      color: user.color,
      avatar: user.avatar,
      position: user.position,
      activeConnections: [...user.activeConnections],
      isOnline: true,
      joinedAt: user.joinedAt,
      lastSeen: new Date(),
    },
    { upsert: true, new: true }
  );
}

async function markUserOffline(user) {
  if (!mongoReady) {
    return;
  }

  await User.findOneAndUpdate(
    { userId: user.userId },
    { isOnline: false, activeConnections: [], lastSeen: new Date() }
  );
}

async function saveMessage(message) {
  if (!mongoReady) {
    return message;
  }

  const saved = await Message.create(message);
  return { ...message, _id: saved._id };
}

app.get('/health', (_, res) => {
  res.json({
    status: 'ok',
    realtime: 'online',
    persistence: mongoReady ? 'mongodb' : 'memory',
    proximityRadius: PROXIMITY_RADIUS,
  });
});

app.get('/api/messages/:roomId', async (req, res) => {
  if (!mongoReady) {
    res.json([]);
    return;
  }

  try {
    const messages = await Message.find({ roomId: req.params.roomId })
      .sort({ timestamp: -1 })
      .limit(50)
      .lean();

    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/users/online', (_, res) => {
  res.json(getOnlineUsersArray());
});

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join_cosmos', async ({ username }) => {
    const user = {
      socketId: socket.id,
      userId: uuidv4(),
      username: (username || '').trim() || `Star_${socket.id.slice(0, 4)}`,
      color: COSMIC_COLORS[Math.floor(Math.random() * COSMIC_COLORS.length)],
      avatar: COSMIC_AVATARS[Math.floor(Math.random() * COSMIC_AVATARS.length)],
      position: {
        x: 200 + Math.random() * (WORLD_WIDTH - 400),
        y: 150 + Math.random() * (WORLD_HEIGHT - 300),
      },
      activeConnections: new Set(),
      joinedAt: new Date(),
    };

    onlineUsers.set(socket.id, user);

    try {
      await saveUser(user);
    } catch (error) {
      console.warn(`Unable to persist user ${user.username}: ${error.message}`);
    }

    socket.emit('self_joined', {
      userId: user.userId,
      username: user.username,
      color: user.color,
      avatar: user.avatar,
      position: user.position,
      activeConnections: [],
    });

    socket.emit('users_snapshot', getOnlineUsersArray());
    socket.broadcast.emit('user_joined', {
      userId: user.userId,
      username: user.username,
      color: user.color,
      avatar: user.avatar,
      position: user.position,
      activeConnections: [],
    });

    reconcileProximityForUser(user);
    console.log(`${user.username} joined the cosmos`);
  });

  socket.on('position_update', ({ position }) => {
    const user = onlineUsers.get(socket.id);
    if (!user || !position) {
      return;
    }

    const nextPosition = {
      x: Math.max(30, Math.min(WORLD_WIDTH - 30, Number(position.x) || 0)),
      y: Math.max(30, Math.min(WORLD_HEIGHT - 30, Number(position.y) || 0)),
    };

    user.position = nextPosition;

    socket.broadcast.emit('user_moved', {
      userId: user.userId,
      position: nextPosition,
    });

    reconcileProximityForUser(user);
  });

  socket.on('chat_message', async ({ roomId, content }) => {
    const user = onlineUsers.get(socket.id);
    const trimmedContent = typeof content === 'string' ? content.trim() : '';

    if (!user || !roomId || !trimmedContent) {
      return;
    }

    const [userA, userB] = roomId.split('::');
    const otherUserId = user.userId === userA ? userB : userA;

    if (!otherUserId || !user.activeConnections.has(otherUserId)) {
      return;
    }

    const otherUser = findUserByUserId(otherUserId);
    if (!otherUser) {
      return;
    }

    const message = {
      roomId,
      senderId: user.userId,
      senderName: user.username,
      senderColor: user.color,
      content: trimmedContent,
      timestamp: new Date(),
    };

    let persistedMessage = message;
    try {
      persistedMessage = await saveMessage(message);
    } catch (error) {
      console.warn(`Unable to persist message: ${error.message}`);
    }

    io.to(user.socketId).emit('chat_message', persistedMessage);
    io.to(otherUser.socketId).emit('chat_message', persistedMessage);
  });

  socket.on('typing', ({ roomId, isTyping }) => {
    const user = onlineUsers.get(socket.id);
    if (!user || !roomId) {
      return;
    }

    const [userA, userB] = roomId.split('::');
    const otherUserId = user.userId === userA ? userB : userA;

    if (!otherUserId || !user.activeConnections.has(otherUserId)) {
      return;
    }

    const otherUser = findUserByUserId(otherUserId);
    if (!otherUser) {
      return;
    }

    io.to(otherUser.socketId).emit('user_typing', {
      userId: user.userId,
      username: user.username,
      isTyping: Boolean(isTyping),
      roomId,
    });
  });

  socket.on('disconnect', async () => {
    const user = onlineUsers.get(socket.id);
    if (!user) {
      return;
    }

    for (const otherUserId of [...user.activeConnections]) {
      const otherUser = findUserByUserId(otherUserId);
      if (otherUser) {
        disconnectUsers(user, otherUser);
      }
    }

    onlineUsers.delete(socket.id);
    socket.broadcast.emit('user_left', { userId: user.userId });

    try {
      await markUserOffline(user);
    } catch (error) {
      console.warn(`Unable to mark ${user.username} offline: ${error.message}`);
    }

    console.log(`${user.username} left the cosmos`);
  });
});

setInterval(async () => {
  if (!mongoReady || onlineUsers.size === 0) {
    return;
  }

  try {
    await Promise.all(
      Array.from(onlineUsers.values()).map((user) =>
        User.findOneAndUpdate(
          { userId: user.userId },
          {
            position: user.position,
            activeConnections: [...user.activeConnections],
            lastSeen: new Date(),
          }
        )
      )
    );
  } catch (error) {
    console.warn(`Periodic sync skipped: ${error.message}`);
  }
}, DB_SYNC_INTERVAL_MS);

httpServer.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Stop the existing process or change PORT in server/.env.`
    );
    return;
  }

  console.error('Server failed to start:', error);
});

connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`Nebula server running on port ${PORT}`);
  });
});
