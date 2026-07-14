import db from '../repositories/db.js';
import config from '../config/index.js';

export async function health(req, res) {
  let dbStatus = 'ok';
  try {
    db.prepare('SELECT 1').get();
  } catch {
    dbStatus = 'error';
  }

  res.status(200).json({
    status: 'ok',
    database: dbStatus,
    aiConfigured: Boolean(config.openaiApiKey),
    timestamp: new Date().toISOString(),
  });
}

export default { health };
