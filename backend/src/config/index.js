import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Önce çalışma dizinindeki .env dosyasını (varsa) yükle, ardından eksik kalan
// değişkenleri proje kök dizinindeki .env dosyasından tamamla. Böylece backend
// gerek "backend/" içinden, gerek proje kökünden (npm workspaces) çalıştırılabilir.
dotenv.config();
dotenv.config({ path: path.join(__dirname, '..', '..', '..', '.env') });

const RISK_LEVELS = ['Low', 'Medium', 'High', 'Critical'];
const ACTION_PRIORITIES = ['Immediate', 'Short-term', 'Monitoring'];

const config = {
  port: Number(process.env.PORT) || 3000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  maxInputLength: Number(process.env.MAX_INPUT_LENGTH) || 8000,
  jsonBodyLimit: '256kb',
  maxHistoryRecords: 20,
  openaiTimeoutMs: 30000,
  dbPath: path.join(__dirname, '..', '..', 'data', 'incidents.db'),
  RISK_LEVELS,
  ACTION_PRIORITIES,
};

export default config;
