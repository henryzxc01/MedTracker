const express = require('express');
const { all } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

router.get('/export-csv', async (req, res) => {
  try {
    const logs = await all(`
      SELECT l.id, m.name as medication_name, m.dosage, m.unit, l.scheduled_time, l.status, l.action_time
      FROM medication_logs l
      JOIN medications m ON l.medication_id = m.id
      WHERE l.user_id = ?
      ORDER BY l.action_time DESC
    `, [req.user.id]);

    let csvContent = 'Log ID,Medication Name,Dosage,Scheduled Time,Status,Action Time\n';
    for (let log of logs) {
      csvContent += `${log.id},"${log.medication_name}",${log.dosage} ${log.unit},"${log.scheduled_time}",${log.status},"${log.action_time}"\n`;
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="medication_report.csv"');
    res.send('\uFEFF' + csvContent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
