import Message from '../models/Message.js';
import User from '../models/User.js';
import { Op } from 'sequelize';

// SEND MESSAGE
export const sendMessage = async (req, res) => {
  try {
    const { receiverId, message } = req.body;

    const senderId = req.user.id;

    if (!receiverId || !message?.trim()) {
      return res.status(400).json({
        message: 'Receiver and message are required',
      });
    }

    if (!Number.isInteger(Number(receiverId))) {
      return res.status(400).json({
        message: 'Invalid receiver ID',
      });
    }

    if (Number(receiverId) === Number(senderId)) {
      return res.status(400).json({
        message: 'You cannot send a message to yourself',
      });
    }

    // Check whether receiver exists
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

    res.status(201).json({
      message: 'Message sent successfully',
      data: newMessage,
    });
  } catch (error) {
    console.log('Send message error:', error);

    res.status(500).json({
      message: 'Failed to send message',
    });
  }
};

// GET CHAT HISTORY
export const getMessages = async (req, res) => {
  try {
    const senderId = req.user.id;
    const receiverId = Number(req.params.userId);

    if (!Number.isInteger(receiverId) || receiverId <= 0) {
      return res.status(400).json({
        message: 'Invalid user ID',
      });
    }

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

    res.status(200).json({
      message: 'Messages fetched successfully',
      messages,
    });
  } catch (error) {
    console.log('Get messages error:', error);

    res.status(500).json({
      message: 'Failed to fetch messages',
    });
  }
};
