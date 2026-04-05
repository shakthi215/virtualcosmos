import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  socketId: { type: String, required: true, unique: true },
  userId: { type: String, required: true, unique: true },
  username: { type: String, required: true },
  color: { type: String, required: true },
  avatar: { type: String, default: '\u{1F31F}' },
  position: {
    x: { type: Number, default: 400 },
    y: { type: Number, default: 300 },
  },
  activeConnections: [{ type: String }],
  isOnline: { type: Boolean, default: true },
  joinedAt: { type: Date, default: Date.now },
  lastSeen: { type: Date, default: Date.now },
});

export default mongoose.model('User', userSchema);
