import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createUserService } from '../src/services/userService.js';
import { AppError } from '../src/middlewares/errorHandler.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function createMockRepository() {
  const users = [];
  const logs = [];

  return {
    users,
    logs,

    async createUser({ name, phoneNumber, email, passwordHash }) {
      const now = new Date().toISOString();
      const user = {
        id: randomUUID(),
        name,
        phone_number: phoneNumber,
        email,
        password_hash: passwordHash,
        dt_created: now,
        dt_updated: now,
      };
      users.push(user);
      const { password_hash: _hash, ...safeUser } = user;
      return safeUser;
    },

    async findUserByEmail(email) {
      return (
        users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null
      );
    },

    async findUserById(id) {
      const user = users.find((u) => u.id === id);
      if (!user) return null;
      const { password_hash: _hash, ...safeUser } = user;
      return safeUser;
    },

    async updateUser(id, { name, phoneNumber, email }) {
      const user = users.find((u) => u.id === id);
      if (!user) return null;
      user.name = name;
      user.phone_number = phoneNumber;
      user.email = email;
      user.dt_updated = new Date().toISOString();
      const { password_hash: _hash, ...safeUser } = user;
      return safeUser;
    },

    async insertLog(userId, action) {
      const entry = {
        id: randomUUID(),
        user_id: userId,
        action,
        created_dt: new Date().toISOString(),
      };
      logs.push(entry);
      return entry;
    },

    async findLogsByUserId(userId, limit = 20) {
      return logs
        .filter((l) => l.user_id === userId)
        .reverse()
        .slice(0, limit);
    },
  };
}

describe('userService', () => {
  let repo;
  let service;

  beforeEach(() => {
    repo = createMockRepository();
    service = createUserService(repo);
  });

  it('registers a new user, hashes password with salt, and logs create action', async () => {
    const user = await service.register({
      name: 'Ada Lovelace',
      phoneNumber: '+1 555 0199',
      email: 'Ada@Example.com',
      password: 'secret123',
    });

    assert.match(user.id, UUID_REGEX);
    assert.equal(user.name, 'Ada Lovelace');
    assert.equal(user.email, 'ada@example.com');
    assert.equal(user.password_hash, undefined);

    assert.equal(repo.users.length, 1);
    assert.match(repo.users[0].password_hash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);

    assert.equal(repo.logs.length, 1);
    assert.equal(repo.logs[0].user_id, user.id);
    assert.equal(repo.logs[0].action, 'create');
  });

  it('rejects duplicate email registration with 409 AppError', async () => {
    await service.register({
      name: 'Ada',
      phoneNumber: '123456',
      email: 'ada@example.com',
      password: 'secret123',
    });

    await assert.rejects(
      () =>
        service.register({
          name: 'Ada 2',
          phoneNumber: '654321',
          email: 'ADA@example.com',
          password: 'secret123',
        }),
      (err) => err instanceof AppError && err.statusCode === 409
    );
  });

  it('logs in with valid credentials and records login action', async () => {
    await service.register({
      name: 'Grace Hopper',
      phoneNumber: '555-0100',
      email: 'grace@example.com',
      password: 'password123',
    });

    const user = await service.login({
      email: 'grace@example.com',
      password: 'password123',
    });

    assert.equal(user.email, 'grace@example.com');
    assert.equal(user.password_hash, undefined);
    assert.equal(repo.logs.length, 2);
    assert.equal(repo.logs[1].action, 'login');
  });

  it('rejects invalid password on login with 401 AppError', async () => {
    await service.register({
      name: 'Grace Hopper',
      phoneNumber: '555-0100',
      email: 'grace@example.com',
      password: 'password123',
    });

    await assert.rejects(
      () =>
        service.login({
          email: 'grace@example.com',
          password: 'wrong-password',
        }),
      (err) => err instanceof AppError && err.statusCode === 401
    );

    assert.equal(repo.logs.length, 1);
  });

  it('logs out an existing user and records logout action', async () => {
    const created = await service.register({
      name: 'Linus Torvalds',
      phoneNumber: '555-0111',
      email: 'linus@example.com',
      password: 'password123',
    });

    const result = await service.logout(created.id);
    assert.equal(result.message, 'Logged out successfully.');
    assert.equal(repo.logs.at(-1).action, 'logout');
  });

  it('updates user profile, records update log, and prevents email collision', async () => {
    const u1 = await service.register({
      name: 'User One',
      phoneNumber: '111-1111',
      email: 'one@example.com',
      password: 'password123',
    });

    await service.register({
      name: 'User Two',
      phoneNumber: '222-2222',
      email: 'two@example.com',
      password: 'password123',
    });

    await assert.rejects(
      () =>
        service.updateProfile(u1.id, {
          name: 'User One',
          phoneNumber: '111-1111',
          email: 'two@example.com',
        }),
      (err) => err instanceof AppError && err.statusCode === 409
    );

    const updated = await service.updateProfile(u1.id, {
      name: 'User One Updated',
      phoneNumber: '999-9999',
      email: 'one@example.com',
    });

    assert.equal(updated.user.name, 'User One Updated');
    assert.equal(updated.user.phone_number, '999-9999');
    assert.equal(updated.logs[0].action, 'update');
    assert.equal(updated.logs[1].action, 'create');
  });
});
