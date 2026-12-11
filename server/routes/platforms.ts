import { Router } from 'express';
import { db } from '../db.ts';
import { requireAuth } from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import type { CertificateRecord, PlatformSummary } from '../types.ts';

const router = Router();
router.use(requireAuth);

router.get('/', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const platforms = db
    .prepare(`
      SELECT
        p.platform_id,
        p.platform_name,
        COUNT(c.certificate_id) AS total_certificates,
        SUM(CASE WHEN c.difficulty_level = 'Beginner' THEN 1 ELSE 0 END) AS beginner_count,
        SUM(CASE WHEN c.difficulty_level = 'Intermediate' THEN 1 ELSE 0 END) AS intermediate_count,
        SUM(CASE WHEN c.difficulty_level = 'Advanced' THEN 1 ELSE 0 END) AS advanced_count,
        SUM(CASE WHEN c.difficulty_level = 'Unclassified' THEN 1 ELSE 0 END) AS unclassified_count
      FROM platforms p
      JOIN certificates c ON c.platform_id = p.platform_id
      WHERE p.user_id = ?
      GROUP BY p.platform_id, p.platform_name
      ORDER BY total_certificates DESC, p.platform_name ASC
    `)
    .all(userId) as PlatformSummary[];

  res.json({ platforms });
});

router.get('/:id', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const platformId = Number(req.params.id);
  if (!Number.isInteger(platformId) || platformId <= 0) {
    res.status(400).json({ error: 'Invalid platform ID.' });
    return;
  }

  const platform = db
    .prepare('SELECT platform_id, platform_name FROM platforms WHERE platform_id = ? AND user_id = ?')
    .get(platformId, userId) as { platform_id: number; platform_name: string } | undefined;

  if (!platform) {
    res.status(404).json({ error: 'Platform not found.' });
    return;
  }

  const certificates = db
    .prepare(`
      SELECT c.*, p.platform_name
      FROM certificates c
      JOIN platforms p ON p.platform_id = c.platform_id
      WHERE c.user_id = ? AND c.platform_id = ?
      ORDER BY
        CASE WHEN c.platform_rank IS NULL THEN 1 ELSE 0 END ASC,
        c.platform_rank ASC,
        c.earning_date DESC,
        c.certificate_name ASC
    `)
    .all(userId, platformId) as CertificateRecord[];

  res.json({ platform, certificates });
});

export default router;
