import { userService } from '../services/userService.js';

// Thin HTTP handlers: parse request data, call userService, and pass errors to Express
export const userController = {
  health(_req, res) {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  },

  async register(req, res, next) {
    try {
      const { name, phoneNumber, phone_number, email, password } = req.body || {};
      const user = await userService.register({
        name,
        phoneNumber: phoneNumber ?? phone_number,
        email,
        password,
      });
      res.status(201).json({ user });
    } catch (err) {
      next(err);
    }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.body || {};
      const user = await userService.login({ email, password });
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  },

  async logout(req, res, next) {
    try {
      const { userId, user_id } = req.body || {};
      const result = await userService.logout(userId ?? user_id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getUser(req, res, next) {
    try {
      const profile = await userService.getProfile(req.params.id, req.query.limit, req.query.sortOrder);
      res.status(200).json(profile);
    } catch (err) {
      next(err);
    }
  },

  async updateUser(req, res, next) {
    try {
      const { name, phoneNumber, phone_number, email } = req.body || {};
      const profile = await userService.updateProfile(req.params.id, {
        name,
        phoneNumber: phoneNumber ?? phone_number,
        email,
      });
      res.status(200).json(profile);
    } catch (err) {
      next(err);
    }
  },
};
