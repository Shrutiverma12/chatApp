import Message from '../../models/Message.js';
import User from '../../models/User.js';

const personalChat = (io, socket) => {
  // JOIN PERSONAL ROOM
  socket.on('join_room', async (data) => {
    try {
      const { roomId, receiverId } = data;
      if (!roomId || !receiverId) return;

      const senderId = Number(socket.userId);
      const targetId = Number(receiverId);

      // Verify receiver exists
      const receiver = await User.findByPk(targetId);

      if (!receiver || targetId === senderId) return;

      // Verify room ID belongs to these two users
      const expectedRoomId = [senderId, targetId]
        .sort((a, b) => a - b)
        .join('_');

      if (roomId !== expectedRoomId) return;

      socket.join(roomId);

      console.log(`User ${senderId} joined room ${roomId}`);
    } catch (error) {
      console.error('Join room error:', error);
    }
  });

  // SEND AND SAVE MESSAGE
  socket.on('new_message', async (data) => {
    try {
      const { roomId, receiverId, message } = data;

      const senderId = Number(socket.userId);
      const targetId = Number(receiverId);

      if (!message?.trim() || !targetId) return;

      const expectedRoomId = [senderId, targetId]
        .sort((a, b) => a - b)
        .join('_');

      if (roomId !== expectedRoomId) return;

      // Verify receiver
      const receiver = await User.findByPk(targetId);

      if (!receiver || targetId === senderId) return;

      // Ensure sender has joined the room
      if (!socket.rooms.has(roomId)) return;

      // Save message in MySQL
      const savedMessage = await Message.create({
        senderId,
        receiverId: targetId,
        message: message.trim(),
      });

      const messageData = savedMessage.toJSON();

      // Broadcast saved message to both users
      io.to(roomId).emit('new_message', {
        ...messageData,
        roomId,
      });
    } catch (error) {
      console.error('Send message error:', error);
    }
  });
};

export default personalChat;
