import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from './error.js';

fs.mkdirSync(env.uploadsDir, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

// Confere os primeiros bytes: um arquivo renomeado para .jpg não passa como foto.
const ASSINATURAS = {
  '.jpg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  '.png': (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
  '.gif': (b) => b.toString('latin1', 0, 4) === 'GIF8',
  '.webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
};

function ehImagem(file) {
  const inicio = Buffer.alloc(16);
  const fd = fs.openSync(file.path, 'r');
  try {
    fs.readSync(fd, inicio, 0, 16, 0);
  } finally {
    fs.closeSync(fd);
  }
  return ASSINATURAS[path.extname(file.path)]?.(inicio) ?? false;
}

const storage = multer.diskStorage({
  destination: env.uploadsDir,
  // nome aleatório: ignora o nome original enviado pelo cliente
  filename: (_req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + EXT[file.mimetype]),
});

const receber = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!EXT[file.mimetype] || !['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new AppError('Envie uma imagem JPG, PNG, WEBP ou GIF.', 400));
    }
    cb(null, true);
  },
}).single('imagem');

export function uploadImagem(req, res, next) {
  receber(req, res, (err) => {
    if (err || !req.file || ehImagem(req.file)) return next(err);
    fs.rmSync(req.file.path, { force: true });
    next(new AppError('O arquivo enviado não é uma imagem válida.', 400));
  });
}
