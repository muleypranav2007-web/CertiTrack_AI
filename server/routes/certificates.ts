import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import {
  cleanupUnusedPlatforms,
  db,
  getOrCreatePlatform,
  getUserCertificateById,
  insertSampleCertificatesForUser,
  listUserCertificates,
  recalculateUserRankings,
} from '../db.ts';
import { requireAuth } from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { analyzeCertificateText } from '../nlp/classifier.ts';
import { detectDuplicates } from '../nlp/duplicateDetector.ts';
import { extractTextFromUploadedFile } from '../services/extractor.ts';
import { CERTIFICATE_TYPES, DIFFICULTY_LEVELS, difficultyToScore } from '../types.ts';
import type { CertificateType, DifficultyLevel } from '../types.ts';

const router = Router();
const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_ROOT, { recursive: true });

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);
const ALLOWED_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per file
    files: 12,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIMES.has(file.mimetype)) {
      cb(new Error(`Unsupported file "${file.originalname}". Only PDF, JPG, JPEG, and PNG files are allowed.`));
      return;
    }
    cb(null, true);
  },
});

function getUserUploadDir(userId: number): string {
  const dir = path.resolve(UPLOADS_ROOT, `user_${userId}`);
  if (!dir.startsWith(UPLOADS_ROOT + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function validateCertificateType(val: unknown): CertificateType {
  if (typeof val === 'string' && (CERTIFICATE_TYPES as readonly string[]).includes(val)) {
    return val as CertificateType;
  }
  return 'Other';
}

function validateDifficultyLevel(val: unknown): DifficultyLevel {
  if (typeof val === 'string' && (DIFFICULTY_LEVELS as readonly string[]).includes(val)) {
    return val as DifficultyLevel;
  }
  return 'Unclassified';
}

router.use(requireAuth);

router.post('/extract', (req: AuthenticatedRequest, res) => {
  upload.array('files', 12)(req, res, async (uploadErr) => {
    if (uploadErr) {
      res.status(400).json({ error: uploadErr.message || 'File upload failed.' });
      return;
    }

    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Please select at least one PDF, JPG, JPEG, or PNG certificate file.' });
      return;
    }

    const userId = req.user!.user_id;
    const userDir = getUserUploadDir(userId);
    const existingCerts = listUserCertificates(userId);

    const stagedItems = [];

    for (const file of files) {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeStoredName = `${uuidv4()}${ext}`;
      const resolvedDest = path.resolve(userDir, safeStoredName);
      if (!resolvedDest.startsWith(userDir + path.sep)) {
        continue;
      }

      fs.writeFileSync(resolvedDest, file.buffer);

      const extraction = await extractTextFromUploadedFile(file.buffer, file.mimetype, file.originalname);
      const analyzed = analyzeCertificateText(extraction.text, file.originalname);

      const duplicates = detectDuplicates(
        {
          certificate_name: analyzed.certificate_name,
          platform_name: analyzed.platform_name,
          earning_date: analyzed.earning_date,
          skills: analyzed.skills,
          raw_text: analyzed.raw_text,
        },
        existingCerts
      );

      stagedItems.push({
        temp_id: uuidv4(),
        stored_file_name: safeStoredName,
        original_file_name: file.originalname,
        file_mime: file.mimetype,
        extraction_method: extraction.method,
        extraction_warning: extraction.warning ?? null,
        extracted: analyzed,
        duplicates,
      });
    }

    res.json({ items: stagedItems });
  });
});

router.post('/check-duplicates', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const { certificate_name, platform_name, earning_date, skills, raw_text, exclude_certificate_id } = req.body ?? {};
  const existingCerts = listUserCertificates(userId);

  const matches = detectDuplicates(
    {
      certificate_name: String(certificate_name ?? 'Not Available'),
      platform_name: String(platform_name ?? 'Not Available'),
      earning_date: String(earning_date ?? 'Not Available'),
      skills: String(skills ?? 'Not Available'),
      raw_text: String(raw_text ?? ''),
    },
    existingCerts,
    typeof exclude_certificate_id === 'number' ? exclude_certificate_id : undefined
  );

  res.json({ duplicates: matches });
});

router.post('/confirm', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const userDir = getUserUploadDir(userId);
  const { items } = req.body ?? {};

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'No certificate items provided for confirmation.' });
    return;
  }

  const insertStmt = db.prepare(`
    INSERT INTO certificates (
      user_id, platform_id, certificate_name, badge_name, earning_date,
      certificate_type, difficulty_level, level_score, skills,
      confidence_score, difficulty_reason, raw_text,
      file_path, file_name, file_mime, is_sample
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);

  const createdIds: number[] = [];

  const tx = db.transaction(() => {
    for (const item of items) {
      const platformName = String(item.platform_name ?? '').trim() || 'Not Available';
      const certName = String(item.certificate_name ?? '').trim() || 'Not Available';
      const badgeName = String(item.badge_name ?? '').trim() || 'Not Available';
      const earningDate = String(item.earning_date ?? '').trim() || 'Not Available';
      const certType = validateCertificateType(item.certificate_type);
      const diffLevel = validateDifficultyLevel(item.difficulty_level);
      const levelScore = difficultyToScore(diffLevel);
      const skills = String(item.skills ?? '').trim() || 'Not Available';
      const confidence = Math.max(0, Math.min(100, Number(item.confidence_score ?? 50)));
      const diffReason = String(item.difficulty_reason ?? '').trim();
      const rawText = String(item.raw_text ?? '');

      let verifiedFilePath = '';
      const storedName = typeof item.stored_file_name === 'string' ? path.basename(item.stored_file_name) : '';
      if (storedName) {
        const candidatePath = path.resolve(userDir, storedName);
        if (candidatePath.startsWith(userDir + path.sep) && fs.existsSync(candidatePath)) {
          verifiedFilePath = candidatePath;
        }
      }

      const originalFileName = String(item.original_file_name ?? storedName ?? 'certificate');
      const fileMime = String(item.file_mime ?? 'application/pdf');

      const platform = getOrCreatePlatform(userId, platformName);
      const info = insertStmt.run(
        userId,
        platform.platform_id,
        certName,
        badgeName,
        earningDate,
        certType,
        diffLevel,
        levelScore,
        skills,
        confidence,
        diffReason,
        rawText,
        verifiedFilePath,
        originalFileName,
        fileMime
      );
      createdIds.push(Number(info.lastInsertRowid));
    }
  });

  tx();
  recalculateUserRankings(userId);

  const saved = createdIds
    .map((id) => getUserCertificateById(userId, id))
    .filter(Boolean);

  res.status(201).json({ saved_count: saved.length, certificates: saved });
});

router.post('/load-sample', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const existingSampleCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM certificates WHERE user_id = ? AND is_sample = 1')
    .get(userId) as { cnt: number };

  if (existingSampleCount.cnt > 0) {
    res.json({ added: 0, message: 'Sample certificates are already loaded in your workspace.' });
    return;
  }

  const added = insertSampleCertificatesForUser(userId);
  res.status(201).json({ added, message: `Loaded ${added} sample certificates for exploration.` });
});

router.delete('/clear-samples', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const info = db
    .prepare('DELETE FROM certificates WHERE user_id = ? AND is_sample = 1')
    .run(userId);
  cleanupUnusedPlatforms(userId);
  recalculateUserRankings(userId);
  res.json({ removed: info.changes });
});

router.get('/', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  let records = listUserCertificates(userId);

  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const platform = typeof req.query.platform === 'string' ? req.query.platform.trim() : '';
  const certType = typeof req.query.certificate_type === 'string' ? req.query.certificate_type.trim() : '';
  const diffLevel = typeof req.query.difficulty_level === 'string' ? req.query.difficulty_level.trim() : '';
  const sortBy = typeof req.query.sort_by === 'string' ? req.query.sort_by : 'rank';

  if (search) {
    records = records.filter(
      (c) =>
        c.certificate_name.toLowerCase().includes(search) ||
        c.platform_name.toLowerCase().includes(search) ||
        c.skills.toLowerCase().includes(search) ||
        c.badge_name.toLowerCase().includes(search)
    );
  }
  if (platform && platform !== 'All') {
    records = records.filter((c) => c.platform_name.toLowerCase() === platform.toLowerCase());
  }
  if (certType && certType !== 'All') {
    records = records.filter((c) => c.certificate_type === certType);
  }
  if (diffLevel && diffLevel !== 'All') {
    records = records.filter((c) => c.difficulty_level === diffLevel);
  }

  if (sortBy === 'earning_date_desc') {
    records.sort((a, b) => {
      const da = a.earning_date === 'Not Available' ? '' : a.earning_date;
      const dbStr = b.earning_date === 'Not Available' ? '' : b.earning_date;
      return dbStr.localeCompare(da);
    });
  } else if (sortBy === 'earning_date_asc') {
    records.sort((a, b) => {
      const da = a.earning_date === 'Not Available' ? '9999-99-99' : a.earning_date;
      const dbStr = b.earning_date === 'Not Available' ? '9999-99-99' : b.earning_date;
      return da.localeCompare(dbStr);
    });
  } else if (sortBy === 'upload_date_desc') {
    records.sort((a, b) => b.upload_date.localeCompare(a.upload_date));
  }

  res.json({ certificates: records });
});

router.get('/:id', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const certId = Number(req.params.id);
  if (!Number.isInteger(certId) || certId <= 0) {
    res.status(400).json({ error: 'Invalid certificate ID.' });
    return;
  }

  const cert = getUserCertificateById(userId, certId);
  if (!cert) {
    res.status(404).json({ error: 'Certificate not found.' });
    return;
  }

  const allUserCerts = listUserCertificates(userId);
  const duplicates = detectDuplicates(
    {
      certificate_name: cert.certificate_name,
      platform_name: cert.platform_name,
      earning_date: cert.earning_date,
      skills: cert.skills,
      raw_text: cert.raw_text,
    },
    allUserCerts,
    cert.certificate_id
  );

  res.json({ certificate: cert, duplicates });
});

router.get('/:id/file', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const certId = Number(req.params.id);
  if (!Number.isInteger(certId) || certId <= 0) {
    res.status(400).json({ error: 'Invalid certificate ID.' });
    return;
  }

  const cert = getUserCertificateById(userId, certId);
  if (!cert || !cert.file_path) {
    res.status(404).json({ error: 'Certificate file preview not available.' });
    return;
  }

  const userDir = getUserUploadDir(userId);
  const resolved = path.resolve(cert.file_path);
  if (!resolved.startsWith(userDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Certificate file not found on storage.' });
    return;
  }

  res.setHeader('Content-Type', cert.file_mime || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${path.basename(cert.file_name || 'certificate')}"`);
  res.sendFile(resolved);
});

router.put('/:id', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const certId = Number(req.params.id);
  if (!Number.isInteger(certId) || certId <= 0) {
    res.status(400).json({ error: 'Invalid certificate ID.' });
    return;
  }

  const existing = getUserCertificateById(userId, certId);
  if (!existing) {
    res.status(404).json({ error: 'Certificate not found.' });
    return;
  }

  const body = req.body ?? {};
  const platformName = String(body.platform_name ?? existing.platform_name).trim() || 'Not Available';
  const certName = String(body.certificate_name ?? existing.certificate_name).trim() || 'Not Available';
  const badgeName = String(body.badge_name ?? existing.badge_name).trim() || 'Not Available';
  const earningDate = String(body.earning_date ?? existing.earning_date).trim() || 'Not Available';
  const certType = validateCertificateType(body.certificate_type ?? existing.certificate_type);
  const diffLevel = validateDifficultyLevel(body.difficulty_level ?? existing.difficulty_level);
  const levelScore = difficultyToScore(diffLevel);
  const skills = String(body.skills ?? existing.skills).trim() || 'Not Available';
  const diffReason =
    typeof body.difficulty_reason === 'string' && body.difficulty_reason.trim()
      ? body.difficulty_reason.trim()
      : existing.difficulty_reason;

  const platform = getOrCreatePlatform(userId, platformName);

  db.prepare(`
    UPDATE certificates
    SET platform_id = ?,
        certificate_name = ?,
        badge_name = ?,
        earning_date = ?,
        certificate_type = ?,
        difficulty_level = ?,
        level_score = ?,
        skills = ?,
        difficulty_reason = ?
    WHERE certificate_id = ? AND user_id = ?
  `).run(
    platform.platform_id,
    certName,
    badgeName,
    earningDate,
    certType,
    diffLevel,
    levelScore,
    skills,
    diffReason,
    certId,
    userId
  );

  cleanupUnusedPlatforms(userId);
  recalculateUserRankings(userId);

  const updated = getUserCertificateById(userId, certId);
  res.json({ certificate: updated });
});

router.delete('/:id', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const certId = Number(req.params.id);
  if (!Number.isInteger(certId) || certId <= 0) {
    res.status(400).json({ error: 'Invalid certificate ID.' });
    return;
  }

  const existing = getUserCertificateById(userId, certId);
  if (!existing) {
    res.status(404).json({ error: 'Certificate not found.' });
    return;
  }

  if (existing.file_path) {
    const userDir = getUserUploadDir(userId);
    const resolved = path.resolve(existing.file_path);
    if (resolved.startsWith(userDir + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  }

  db.prepare('DELETE FROM certificates WHERE certificate_id = ? AND user_id = ?').run(certId, userId);
  cleanupUnusedPlatforms(userId);
  recalculateUserRankings(userId);

  res.json({ deleted: true, certificate_id: certId });
});

export default router;
