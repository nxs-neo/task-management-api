const { pool } = require('../config/postgres');
const { v4: uuidv4 } = require('uuid');

const User = {
  findOne: async (email) => {
    const res = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return res.rows[0];
  },
  findById: async (id) => {
    const res = await pool.query('SELECT id, email, created_at as "createdAt" FROM users WHERE id = $1', [id]);
    return res.rows[0];
  },
  create: async (email, password) => {
    const id = uuidv4();
    const res = await pool.query(
      'INSERT INTO users (id, email, password) VALUES ($1, $2, $3) RETURNING id, email',
      [id, email, password]
    );
    return res.rows[0];
  }
};

module.exports = User;
