# Nebula - Virtual Cosmos

A proximity-based multiplayer cosmos built for the Virtual Cosmos assignment. Users move around a shared 2D world, connect automatically when they come within range, and lose chat access when they drift apart.

## Features

- Real-time multiplayer movement with Socket.IO
- PixiJS-rendered 2D starfield world
- Proximity-based chat connect and disconnect
- Automatic chat panel activation only for nearby users
- Message history, typing indicators, minimap, and toast notifications

## Stack

- Frontend: React, Vite, PixiJS, Zustand
- Backend: Node.js, Express, Socket.IO
- Persistence: MongoDB via Mongoose

## Project Structure

```text
nebula/
|-- client/
|   `-- src/
|-- server/
|   |-- index.js
|   `-- models/
`-- README.md
```

## Setup

### Prerequisites

- Node.js 18+
- MongoDB connection string if you want persistence

### Install

```bash
npm run install:all
```

### Server Environment

Create `server/.env` from `server/.env.example`:

```env
PORT=3001
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/nebula?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
PROXIMITY_RADIUS=150
```

### Client Environment

Create `client/.env` from `client/.env.example`:

```env
VITE_SERVER_URL=http://localhost:3001
```

### Run

Terminal 1:

```bash
cd server
npm run dev
```

Terminal 2:

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in two or more tabs to test multiplayer behavior.

## Controls

- `WASD` or arrow keys: move
- Enter proximity radius: connect and unlock chat
- Leave proximity radius: disconnect and hide chat
- `Enter`: send message

## Core Events

Client to server:

- `join_cosmos`
- `position_update`
- `chat_message`
- `typing`

Server to client:

- `self_joined`
- `users_snapshot`
- `user_joined`
- `user_moved`
- `user_left`
- `proximity_connect`
- `proximity_disconnect`
- `chat_message`
- `user_typing`

## REST API

- `GET /health`
- `GET /api/users/online`
- `GET /api/messages/:roomId`

## Room Model

Each 1:1 proximity chat uses a deterministic room id:

```text
[userIdA, userIdB].sort().join('::')
```

That guarantees both users reference the same thread.

## Bonus Features

- Restores recent message history when users reconnect
- Shows typing indicators
- Supports multiple active nearby chats
- Interpolates remote movement for smoother visuals
- Syncs online state to MongoDB when available

## License

MIT
