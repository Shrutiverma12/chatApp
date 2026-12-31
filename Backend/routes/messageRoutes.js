import express from 'express';

import { sendMessage, getMessages } from '../controllers/messageController.js';

import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// Send message
router.post('/', authMiddleware, sendMessage);

// Get conversation messages
router.get('/:userId', authMiddleware, getMessages);

export default router;
