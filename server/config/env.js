import dotenv from 'dotenv';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Procura o .env na raiz do projeto e, depois, em /server
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const isProd = process.env.NODE_ENV === 'production';

if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('Defina JWT_SECRET com pelo menos 32 caracteres em produção.');
}

// Sem JWT_SECRET, cria um segredo só desta máquina. Um segredo fixo no código deixaria
// qualquer pessoa que leu o GitHub criar um acesso de administrador.
const SEGREDOS_PUBLICOS = ['troque-este-segredo-por-um-valor-longo-e-aleatorio', 'dev-secret-troque-em-producao-0123456789abcdef'];
function segredoJwt() {
  const definido = process.env.JWT_SECRET;
  if (definido && !SEGREDOS_PUBLICOS.includes(definido)) return definido;
  if (isProd) throw new Error('Troque JWT_SECRET: o valor de exemplo é público.');
  const arquivo = path.resolve(__dirname, '../data/.jwt-secret');
  if (fs.existsSync(arquivo)) return fs.readFileSync(arquivo, 'utf8').trim();
  const segredo = crypto.randomBytes(48).toString('hex');
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, segredo, { mode: 0o600 });
  return segredo;
}

export const env = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/restaurante',
  // Banco local embutido: grava em server/data, sem instalar nem conectar nada externo.
  // Só é desligado explicitamente com USE_LOCAL_DB=false (aí usa MONGODB_URI).
  useLocalDb: process.env.USE_LOCAL_DB !== 'false',
  localDbPath: process.env.LOCAL_DB_PATH ? path.resolve(process.env.LOCAL_DB_PATH) : path.resolve(__dirname, '../data/mongo'),
  jwtSecret: segredoJwt(),
  jwtExpires: process.env.JWT_EXPIRES_IN || '8h',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  whatsapp: (process.env.WHATSAPP_NUMBER || '').replace(/\D/g, ''),
  adminEmail: process.env.ADMIN_EMAIL || 'admin@restaurante.local',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  uploadsDir: path.resolve(__dirname, '../uploads'),
};
