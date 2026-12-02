import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { AppError } from '../middlewares/errorHandler.js';
import { userRepository as defaultUserRepository } from '../repositories/userRepository.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Format: "salt:hash" so each password gets its own random salt
function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

// Use timingSafeEqual to avoid timing attacks when comparing hashes
function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) {
    return false;
  }
  const [salt, keyHex] = storedHash.split(':');
  const expectedBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = scryptSync(password, salt, 64);

  if (expectedBuffer.length !== derivedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, derivedBuffer);
}

function sanitizeUser(user) {
  const { password_hash: _removed, ...safeUser } = user;
  return safeUser;
}

function parseUserId(rawId) {
  const id = String(rawId || '').trim();
  if (!UUID_REGEX.test(id)) {
    throw new AppError('Invalid user ID.', 400);
  }
  return id;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function validateProfileFields({ name, phoneNumber, email }) {
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phoneNumber || '').trim();
  const cleanEmail = normalizeEmail(email);

  if (!cleanName) {
    throw new AppError('Name is required.', 400);
  }
  if (!cleanPhone) {
    throw new AppError('Phone number is required.', 400);
  }
  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    throw new AppError('A valid email address is required.', 400);
  }

  return {
    name: cleanName,
    phoneNumber: cleanPhone,
    email: cleanEmail,
  };
}

/**
 * Factory so we can inject a mock repository in unit tests without touching Postgres.
 */
export function createUserService(repo = defaultUserRepository) {
  return {
    async register({ name, phoneNumber, email, password }) {
      const profile = validateProfileFields({ name, phoneNumber, email });
      const rawPassword = String(password || '');

      if (rawPassword.length < 6) {
        throw new AppError('Password must be at least 6 characters long.', 400);
      }

      const existing = await repo.findUserByEmail(profile.email);
      if (existing) {
        throw new AppError('Email is already registered.', 409);
      }

      const passwordHash = hashPassword(rawPassword);
      const createdUser = await repo.createUser({
        ...profile,
        passwordHash,
      });

      await repo.insertLog(createdUser.id, 'create');

      return sanitizeUser(createdUser);
    },

    async login({ email, password }) {
      const cleanEmail = normalizeEmail(email);
      const rawPassword = String(password || '');

      if (!cleanEmail || !rawPassword) {
        throw new AppError('Email and password are required.', 400);
      }

      const user = await repo.findUserByEmail(cleanEmail);
      if (!user || !verifyPassword(rawPassword, user.password_hash)) {
        throw new AppError('Invalid email or password.', 401);
      }

      await repo.insertLog(user.id, 'login');

      return sanitizeUser(user);
    },

    async logout(rawUserId) {
      const userId = parseUserId(rawUserId);
      const user = await repo.findUserById(userId);
      if (!user) {
        throw new AppError('User not found.', 404);
      }

      await repo.insertLog(user.id, 'logout');

      return { message: 'Logged out successfully.' };
    },

    async getProfile(rawUserId, limit = 20, sortOrder = 'ASC') {
      const userId = parseUserId(rawUserId);
      const user = await repo.findUserById(userId);
      if (!user) {
        throw new AppError('User not found.', 404);
      }

      const logs = await repo.findLogsByUserId(userId, limit, sortOrder);

      return {
        user: sanitizeUser(user),
        logs,
      };
    },

    async updateProfile(rawUserId, { name, phoneNumber, email }) {
      const userId = parseUserId(rawUserId);
      const profile = validateProfileFields({ name, phoneNumber, email });

      const existingUser = await repo.findUserById(userId);
      if (!existingUser) {
        throw new AppError('User not found.', 404);
      }

      const emailOwner = await repo.findUserByEmail(profile.email);
      if (emailOwner && emailOwner.id !== userId) {
        throw new AppError('Email is already in use by another account.', 409);
      }

      const updatedUser = await repo.updateUser(userId, profile);
      await repo.insertLog(updatedUser.id, 'update');
      const logs = await repo.findLogsByUserId(userId, 20, 'ASC');

      return {
        user: sanitizeUser(updatedUser),
        logs,
      };
    },
  };
}

export const userService = createUserService();
