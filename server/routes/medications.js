const express = require('express');
const { run, all, get } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const meds = await all('SELECT * FROM medications WHERE user_id = ? ORDER BY id DESC', [req.user.id]);
    for (let med of meds) {
      med.schedules = await all('SELECT * FROM schedules WHERE medication_id = ?', [med.id]);
    }
    res.json(meds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, dosage, unit, notes, times } = req.body;
    if (!name || !dosage || !unit) {
      return res.status(400).json({ error: 'Name, dosage, and unit are required' });
    }

    const medResult = await run(
      'INSERT INTO medications (user_id, name, dosage, unit, notes) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, name, dosage, unit, notes || '']
    );

    const medId = medResult.lastID;
    const timeList = Array.isArray(times) && times.length > 0 ? times : ['08:00'];

    for (let t of timeList) {
      await run('INSERT INTO schedules (medication_id, time) VALUES (?, ?)', [medId, t]);
    }

    const newMed = await get('SELECT * FROM medications WHERE id = ?', [medId]);
    newMed.schedules = await all('SELECT * FROM schedules WHERE medication_id = ?', [medId]);

    res.status(201).json(newMed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const medId = req.params.id;
    await run('DELETE FROM schedules WHERE medication_id = ?', [medId]);
    await run('DELETE FROM medications WHERE id = ? AND user_id = ?', [medId, req.user.id]);
    res.json({ message: 'Medication deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
