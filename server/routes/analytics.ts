import { Router } from 'express';
import { db, listUserCertificates } from '../db.ts';
import { requireAuth } from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { CERTIFICATE_TYPES, DIFFICULTY_LEVELS } from '../types.ts';

const router = Router();
router.use(requireAuth);

router.get('/dashboard', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const certs = listUserCertificates(userId);

  const platformRows = db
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
    .all(userId);

  const typeCounts = new Map<string, number>();
  for (const t of CERTIFICATE_TYPES) typeCounts.set(t, 0);
  const diffCounts = new Map<string, number>();
  for (const d of DIFFICULTY_LEVELS) diffCounts.set(d, 0);

  for (const c of certs) {
    typeCounts.set(c.certificate_type, (typeCounts.get(c.certificate_type) ?? 0) + 1);
    diffCounts.set(c.difficulty_level, (diffCounts.get(c.difficulty_level) ?? 0) + 1);
  }

  const recentCertificates = [...certs]
    .sort((a, b) => b.upload_date.localeCompare(a.upload_date) || b.certificate_id - a.certificate_id)
    .slice(0, 5);

  const topRanked = certs
    .filter((c) => c.overall_rank !== null)
    .sort((a, b) => (a.overall_rank ?? 9999) - (b.overall_rank ?? 9999))
    .slice(0, 5);

  res.json({
    metrics: {
      total_certificates: certs.length,
      total_platforms: platformRows.length,
      participation_certificates: typeCounts.get('Participation Certificate') ?? 0,
      completion_certificates: typeCounts.get('Course Completion Certificate') ?? 0,
      professional_certifications: typeCounts.get('Professional Certification') ?? 0,
      skill_badges: typeCounts.get('Skill Badge') ?? 0,
      beginner_certificates: diffCounts.get('Beginner') ?? 0,
      intermediate_certificates: diffCounts.get('Intermediate') ?? 0,
      advanced_certificates: diffCounts.get('Advanced') ?? 0,
      unclassified_certificates: diffCounts.get('Unclassified') ?? 0,
      sample_count: certs.filter((c) => c.is_sample === 1).length,
    },
    type_distribution: CERTIFICATE_TYPES.map((name) => ({
      name,
      count: typeCounts.get(name) ?? 0,
    })),
    difficulty_distribution: DIFFICULTY_LEVELS.map((name) => ({
      name,
      count: diffCounts.get(name) ?? 0,
    })),
    platform_stats: platformRows,
    recent_certificates: recentCertificates,
    top_ranked_certificates: topRanked,
  });
});

router.get('/rankings', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const certs = listUserCertificates(userId);

  const overallRanked = certs
    .filter((c) => c.overall_rank !== null)
    .sort((a, b) => {
      if ((a.overall_rank ?? 9999) !== (b.overall_rank ?? 9999)) {
        return (a.overall_rank ?? 9999) - (b.overall_rank ?? 9999);
      }
      const da = a.earning_date === 'Not Available' ? '' : a.earning_date;
      const dbStr = b.earning_date === 'Not Available' ? '' : b.earning_date;
      if (da !== dbStr) return dbStr.localeCompare(da);
      return a.certificate_name.localeCompare(b.certificate_name);
    });

  const unclassified = certs.filter((c) => c.overall_rank === null);

  const platformGroupsMap = new Map<number, {
    platform_id: number;
    platform_name: string;
    ranked: typeof certs;
    unclassified: typeof certs;
  }>();

  for (const cert of certs) {
    if (!platformGroupsMap.has(cert.platform_id)) {
      platformGroupsMap.set(cert.platform_id, {
        platform_id: cert.platform_id,
        platform_name: cert.platform_name,
        ranked: [],
        unclassified: [],
      });
    }
    const group = platformGroupsMap.get(cert.platform_id)!;
    if (cert.platform_rank !== null) {
      group.ranked.push(cert);
    } else {
      group.unclassified.push(cert);
    }
  }

  for (const group of platformGroupsMap.values()) {
    group.ranked.sort((a, b) => {
      if ((a.platform_rank ?? 9999) !== (b.platform_rank ?? 9999)) {
        return (a.platform_rank ?? 9999) - (b.platform_rank ?? 9999);
      }
      const da = a.earning_date === 'Not Available' ? '' : a.earning_date;
      const dbStr = b.earning_date === 'Not Available' ? '' : b.earning_date;
      if (da !== dbStr) return dbStr.localeCompare(da);
      return a.certificate_name.localeCompare(b.certificate_name);
    });
  }

  const platformWise = Array.from(platformGroupsMap.values()).sort(
    (a, b) => (b.ranked.length + b.unclassified.length) - (a.ranked.length + a.unclassified.length)
  );

  res.json({
    overall_ranked: overallRanked,
    unclassified,
    platform_wise: platformWise,
  });
});

export default router;
