import Message from '../models/Message.js';
import User from '../models/User.js';
import { Op } from 'sequelize';

// SEND MESSAGE
export const sendMessage = async (req, res) => {
  try {
    const { receiverId, message } = req.body;
    const senderId = req.user.id;

    // Validate input
    if (!receiverId || !message?.trim()) {
      return res.status(400).json({
        message: 'Receiver and message are required',
      });
    }

    // Check receiver
    const receiver = await User.findByPk(receiverId);

    if (!receiver) {
      return res.status(404).json({
        message: 'Receiver not found',
      });
    }

    // Save message in database
    const newMessage = await Message.create({
      senderId,
      receiverId,
      message: message.trim(),
    });

    const savedMessage = newMessage.toJSON();

    // Get Socket.IO instance
    const io = req.app.get('io');

    // Emit real-time message to both users
    if (io) {
      io.to(`user:${senderId}`)
        .to(`user:${receiverId}`)
        .emit('newMessage', savedMessage);
    } else {
      console.error('Socket.IO instance not found');
    }

    return res.status(201).json({
      message: 'Message sent successfully',
      data: savedMessage,
    });
  } catch (error) {
    console.error('Send message error:', error);

    return res.status(500).json({
      message: 'Failed to send message',
    });
  }
};

// GET CHAT HISTORY
export const getMessages = async (req, res) => {
  try {
    const senderId = req.user.id;
    const receiverId = Number(req.params.userId);

    // Validate receiver ID
    if (!Number.isInteger(receiverId) || receiverId <= 0) {
      return res.status(400).json({
        message: 'Invalid user ID',
      });
    }

    // Fetch messages in both directions
    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
      attributes: ['id', 'senderId', 'receiverId', 'message', 'createdAt'],
      order: [['createdAt', 'ASC']],
    });

    return res.status(200).json({
      message: 'Messages fetched successfully',
      messages,
    });
  } catch (error) {
    console.error('Get messages error:', error);

    return res.status(500).json({
      message: 'Failed to fetch messages',
    });
  }
};
