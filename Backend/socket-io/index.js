import { Server } from 'socket.io';
import socketAuth from './middleware.js';
import chatHandler from './handlers/chat.js';
import personalChat from './handlers/personalChat.js';

const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: ['http://127.0.0.1:5500', 'http://localhost:5500'],
      methods: ['GET', 'POST'],
    },
  });

  // Authentication middleware
  io.use(socketAuth);

  // Handle client connections
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Register chat events
    chatHandler(io, socket);
    personalChat(io, socket);
  });

  return io;
};

export default initializeSocket;
