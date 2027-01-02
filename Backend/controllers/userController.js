import User from '../models/User.js';
import { Op } from 'sequelize';

// GET ALL USERS EXCEPT LOGGED-IN USER
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      where: {
        id: {
          [Op.ne]: req.user.id,
        },
      },
      attributes: ['id', 'name', 'email', 'avatar', 'isOnline'],
      order: [['name', 'ASC']],
    });
    res.status(200).json({
      message: 'Users fetched successfully',
      users,
    });
  } catch (error) {
    console.error('Get users error:', error);

    res.status(500).json({
      message: 'Failed to fetch users',
    });
  }
};
