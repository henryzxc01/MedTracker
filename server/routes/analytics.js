const express = require('express');
const { run, all } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// Post a dose log (TAKEN, SKIPPED, MISSED)
router.post('/logs', async (req, res) => {
  try {
    const { medicationId, scheduledTime, status } = req.body;
    if (!medicationId || !scheduledTime || !status) {
      return res.status(400).json({ error: 'medicationId, scheduledTime, and status required' });
    }

    const actionTime = new Date().toISOString();

    const result = await run(
      'INSERT INTO medication_logs (user_id, medication_id, scheduled_time, status, action_time) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, medicationId, scheduledTime, status, actionTime]
    );

    res.json({ success: true, logId: result.lastID });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete all logs for current user
router.delete('/logs', async (req, res) => {
  try {
    await run('DELETE FROM medication_logs WHERE user_id = ?', [req.user.id]);
    res.json({ success: true, message: 'All logs deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete today's log (Undo action)
router.delete('/logs/today/:medicationId', async (req, res) => {
  try {
    const { medicationId } = req.params;
    await run(
      `DELETE FROM medication_logs 
       WHERE user_id = ? AND medication_id = ? 
       AND date(action_time, 'localtime') = date('now', 'localtime')`,
      [req.user.id, medicationId]
    );
    res.json({ success: true, message: 'Today log removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get today's dose logs for current user
router.get('/logs/today', async (req, res) => {
  try {
    const todayLogs = await all(
      `SELECT * FROM medication_logs 
       WHERE user_id = ? AND date(action_time, 'localtime') = date('now', 'localtime')
       ORDER BY action_time DESC`,
      [req.user.id]
    );
    res.json(todayLogs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get overall adherence stats
router.get('/adherence', async (req, res) => {
  try {
    const logs = await all('SELECT * FROM medication_logs WHERE user_id = ?', [req.user.id]);
    const total = logs.length;
    const takenCount = logs.filter(l => l.status === 'TAKEN').length;
    const skippedCount = logs.filter(l => l.status === 'SKIPPED').length;
    const missedCount = logs.filter(l => l.status === 'MISSED').length;

    const adherenceRate = total > 0 ? Math.round((takenCount / total) * 100) : 100;

    res.json({
      totalLogs: total,
      adherenceRate,
      takenCount,
      skippedCount,
      missedCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
