import { Router } from 'express';
import { listUserCertificates } from '../db.ts';
import { requireAuth } from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { generateCsvString, generateExcelBuffer } from '../services/exporter.ts';
import type { CertificateRecord } from '../types.ts';

const router = Router();
router.use(requireAuth);

function filterRecordsForReport(
  records: CertificateRecord[],
  reportType: string,
  filterValue: string
): { filtered: CertificateRecord[]; title: string; fileSlug: string } {
  if (reportType === 'overall_ranking') {
    const ranked = records
      .filter((c) => c.overall_rank !== null)
      .sort((a, b) => (a.overall_rank ?? 9999) - (b.overall_rank ?? 9999));
    return {
      filtered: ranked,
      title: 'Overall Ranking',
      fileSlug: 'certitrack_overall_ranking',
    };
  }

  if (reportType === 'platform' && filterValue && filterValue !== 'All') {
    const matching = records
      .filter((c) => c.platform_name.toLowerCase() === filterValue.toLowerCase())
      .sort((a, b) => (a.platform_rank ?? 9999) - (b.platform_rank ?? 9999));
    return {
      filtered: matching,
      title: `Platform - ${filterValue}`,
      fileSlug: `certitrack_platform_${filterValue.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    };
  }

  if (reportType === 'platform_ranking') {
    const sorted = [...records].sort((a, b) => {
      const pCmp = a.platform_name.localeCompare(b.platform_name);
      if (pCmp !== 0) return pCmp;
      return (a.platform_rank ?? 9999) - (b.platform_rank ?? 9999);
    });
    return {
      filtered: sorted,
      title: 'Platform-Wise Ranking',
      fileSlug: 'certitrack_platform_ranking',
    };
  }

  if (reportType === 'certificate_type' && filterValue && filterValue !== 'All') {
    const matching = records.filter((c) => c.certificate_type === filterValue);
    return {
      filtered: matching,
      title: `Type - ${filterValue}`,
      fileSlug: `certitrack_type_${filterValue.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    };
  }

  if (reportType === 'difficulty' && filterValue && filterValue !== 'All') {
    const matching = records.filter((c) => c.difficulty_level === filterValue);
    return {
      filtered: matching,
      title: `Difficulty - ${filterValue}`,
      fileSlug: `certitrack_difficulty_${filterValue.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    };
  }

  return {
    filtered: records,
    title: 'All Certificates',
    fileSlug: 'certitrack_all_certificates',
  };
}

router.get('/excel', async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const reportType = typeof req.query.report_type === 'string' ? req.query.report_type : 'all';
  const filterValue = typeof req.query.filter_value === 'string' ? req.query.filter_value : '';

  const records = listUserCertificates(userId);
  const { filtered, title, fileSlug } = filterRecordsForReport(records, reportType, filterValue);

  const buffer = await generateExcelBuffer(filtered, title);
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${fileSlug}.xlsx"`);
  res.send(buffer);
});

router.get('/csv', (req: AuthenticatedRequest, res) => {
  const userId = req.user!.user_id;
  const reportType = typeof req.query.report_type === 'string' ? req.query.report_type : 'all';
  const filterValue = typeof req.query.filter_value === 'string' ? req.query.filter_value : '';

  const records = listUserCertificates(userId);
  const { filtered, fileSlug } = filterRecordsForReport(records, reportType, filterValue);

  const csv = generateCsvString(filtered);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${fileSlug}.csv"`);
  res.send(csv);
});

export default router;
