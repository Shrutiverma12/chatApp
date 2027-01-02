const chatHandler = (io, socket) => {
  // Join user's personal room
  socket.join(`user:${socket.userId}`);

  console.log(`User connected: ${socket.userId}`);

  // Handle new message event
  socket.on('sendMessage', (data) => {
    const { receiverId, message } = data;

    io.to(`user:${receiverId}`).emit('newMessage', {
      senderId: socket.userId,
      message,
    });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.userId}`);
  });
};

export default chatHandler;
