import ExcelJS from 'exceljs';
import type { CertificateRecord } from '../types.ts';

export const EXPORT_HEADERS = [
  'Sr. No.',
  'Platform Name',
  'Certificate Name',
  'Badge Name',
  'Earning Date',
  'Certificate Type',
  'Difficulty Level',
  'Level Score',
  'Skills',
  'Overall Rank',
  'Platform Rank',
] as const;

function mapRowValues(cert: CertificateRecord, index: number): Array<string | number> {
  return [
    index + 1,
    cert.platform_name || 'Not Available',
    cert.certificate_name || 'Not Available',
    cert.badge_name || 'Not Available',
    cert.earning_date || 'Not Available',
    cert.certificate_type || 'Other',
    cert.difficulty_level || 'Unclassified',
    cert.level_score ?? 0,
    cert.skills || 'Not Available',
    cert.overall_rank !== null && cert.overall_rank !== undefined ? cert.overall_rank : 'Unranked',
    cert.platform_rank !== null && cert.platform_rank !== undefined ? cert.platform_rank : 'Unranked',
  ];
}

export async function generateExcelBuffer(
  records: CertificateRecord[],
  sheetTitle = 'All Certificates'
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CertiTrack AI';
  workbook.created = new Date();

  const safeSheetName = sheetTitle.replace(/[\\/*?:[\]]/g, '').slice(0, 31) || 'Certificates';
  const sheet = workbook.addWorksheet(safeSheetName);

  const headerRow = sheet.addRow([...EXPORT_HEADERS]);
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFF8FAFC' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0B1F3A' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = {
      bottom: { style: 'medium', color: { argb: 'FF06B6D4' } },
    };
  });

  records.forEach((cert, idx) => {
    const row = sheet.addRow(mapRowValues(cert, idx));
    row.height = 22;
    row.eachCell((cell, colNumber) => {
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 1 || colNumber === 8 || colNumber === 10 || colNumber === 11 ? 'center' : 'left',
      };
      if (idx % 2 === 1) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF1F5F9' },
        };
      }
    });
  });

  // Enable Excel auto-filter and freeze top header
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, records.length + 1), column: EXPORT_HEADERS.length },
  };
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  // Compute readable column widths
  const minWidths = [9, 24, 40, 28, 15, 28, 17, 13, 38, 14, 15];
  sheet.columns.forEach((col, i) => {
    let maxLen = minWidths[i] ?? 16;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const len = String(cell.value ?? '').length + 4;
      if (len > maxLen) maxLen = Math.min(len, 58);
    });
    col.width = maxLen;
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

function escapeCsvField(val: string | number): string {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvString(records: CertificateRecord[]): string {
  const lines: string[] = [EXPORT_HEADERS.map(escapeCsvField).join(',')];
  records.forEach((cert, idx) => {
    lines.push(mapRowValues(cert, idx).map(escapeCsvField).join(','));
  });
  return lines.join('\r\n');
}
