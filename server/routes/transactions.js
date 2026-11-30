const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

router.use(auth);

// GET /api/transactions
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, amount::float, category, created_at FROM transactions WHERE user_id = $1 ORDER BY created_at DESC',
      [req.userId]
    );
    return res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/transactions
router.post('/', async (req, res) => {
  const { date, amount, category = 'General' } = req.body;
  const numericAmount = Number(amount);
  const validDate = typeof date === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(Date.parse(`${date}T00:00:00.000Z`))
    && new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) === date;

  if (Number.isNaN(numericAmount) || numericAmount === 0) {
    return res.status(400).json({ success: false, error: 'Provide a non-zero number.' });
  }
  if (date != null && date !== '' && !validDate) {
    return res.status(400).json({ success: false, error: 'Provide a valid transaction date.' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO transactions (user_id, amount, category, created_at) VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_TIMESTAMP)) RETURNING id, amount::float, category, created_at',
      [req.userId, numericAmount, category, date || null]
    );
    return res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// DELETE /api/transactions/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    return res.status(200).json({ success: true, data: { id: result.rows[0].id } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;