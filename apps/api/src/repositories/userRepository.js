import { query } from '../config/db.js';

// SQL-only layer. Business rules and validation live in userService.js.
export const userRepository = {
  async createUser({ name, phoneNumber, email, passwordHash }) {
    const sql = `
      INSERT INTO users (name, phone_number, email, password_hash)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, phone_number, email, dt_created, dt_updated
    `;
    const { rows } = await query(sql, [name, phoneNumber, email, passwordHash]);
    return rows[0];
  },

  async findUserByEmail(email) {
    const sql = `
      SELECT id, name, phone_number, email, password_hash, dt_created, dt_updated
      FROM users
      WHERE LOWER(email) = LOWER($1)
      LIMIT 1
    `;
    const { rows } = await query(sql, [email]);
    return rows[0] || null;
  },

  async findUserById(id) {
    const sql = `
      SELECT id, name, phone_number, email, dt_created, dt_updated
      FROM users
      WHERE id = $1
      LIMIT 1
    `;
    const { rows } = await query(sql, [id]);
    return rows[0] || null;
  },

  async updateUser(id, { name, phoneNumber, email }) {
    const sql = `
      UPDATE users
      SET name = $1,
          phone_number = $2,
          email = $3,
          dt_updated = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING id, name, phone_number, email, dt_created, dt_updated
    `;
    const { rows } = await query(sql, [name, phoneNumber, email, id]);
    return rows[0] || null;
  },

  async insertLog(userId, action) {
    const sql = `
      INSERT INTO logs (user_id, action)
      VALUES ($1, $2)
      RETURNING id, user_id, action, created_dt
    `;
    const { rows } = await query(sql, [userId, action]);
    return rows[0];
  },

  async findLogsByUserId(userId, limit = 20, sortOrder = 'ASC') {
    const sql = `
      SELECT id, user_id, action, created_dt
      FROM logs
      WHERE user_id = $1
      ORDER BY created_dt ${sortOrder === 'ASC' ? 'ASC' : 'DESC'}, id DESC
      LIMIT $2
    `;
    const { rows } = await query(sql, [userId, limit]);
    return rows;
  },
};
