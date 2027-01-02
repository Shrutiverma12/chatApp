import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

import sequelize from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import userRoutes from './routes/userRoutes.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: ['http://127.0.0.1:5500', 'http://localhost:5500'],
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(
  cors({
    origin: ['http://127.0.0.1:5500', 'http://localhost:5500'],
  }),
);

app.use(express.json());

// Make Socket.IO accessible inside controllers
app.set('io', io);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/users', userRoutes);

// Test route
app.get('/', (req, res) => {
  res.send('Chat App Backend Running');
});

// Socket.IO authentication
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    socket.userId = decoded.id;

    next();
  } catch (error) {
    console.error('Socket authentication error:', error.message);
    next(new Error('Invalid token'));
  }
});

// Socket.IO connection
io.on('connection', (socket) => {
  console.log('User connected:', socket.userId);

  // Each user joins their own private room
  socket.join(`user:${socket.userId}`);

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.userId);
  });
});

// Server startup
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('MySQL connected successfully');

    await sequelize.sync();
    console.log('Database tables synchronized');

    // Start HTTP server with Socket.IO
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Database connection error:', error);
  }
};

startServer();
