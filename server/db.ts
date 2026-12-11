import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { computeAllRankings } from './nlp/ranking.ts';
import { difficultyToScore } from './types.ts';
import type { CertificateRecord, CertificateType, DifficultyLevel } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'certitrack.db');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS platforms (
      platform_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      platform_name TEXT NOT NULL,
      UNIQUE(user_id, platform_name COLLATE NOCASE),
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS certificates (
      certificate_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      platform_id INTEGER NOT NULL,
      certificate_name TEXT NOT NULL,
      badge_name TEXT NOT NULL DEFAULT 'Not Available',
      earning_date TEXT NOT NULL DEFAULT 'Not Available',
      certificate_type TEXT NOT NULL,
      difficulty_level TEXT NOT NULL,
      level_score INTEGER NOT NULL DEFAULT 0,
      skills TEXT NOT NULL DEFAULT 'Not Available',
      overall_rank INTEGER,
      platform_rank INTEGER,
      confidence_score INTEGER NOT NULL DEFAULT 0,
      difficulty_reason TEXT NOT NULL DEFAULT '',
      raw_text TEXT NOT NULL DEFAULT '',
      file_path TEXT NOT NULL DEFAULT '',
      file_name TEXT NOT NULL DEFAULT '',
      file_mime TEXT NOT NULL DEFAULT '',
      is_sample INTEGER NOT NULL DEFAULT 0,
      upload_date TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
      FOREIGN KEY (platform_id) REFERENCES platforms(platform_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON certificates(user_id);
    CREATE INDEX IF NOT EXISTS idx_certificates_platform_id ON certificates(platform_id);
    CREATE INDEX IF NOT EXISTS idx_platforms_user_id ON platforms(user_id);
  `);

  seedDemoAccount();
}

export function getOrCreatePlatform(userId: number, rawPlatformName: string): { platform_id: number; platform_name: string } {
  const normalized = (rawPlatformName || '').trim() || 'Not Available';

  const existing = db
    .prepare('SELECT platform_id, platform_name FROM platforms WHERE user_id = ? AND platform_name = ? COLLATE NOCASE')
    .get(userId, normalized) as { platform_id: number; platform_name: string } | undefined;

  if (existing) {
    return existing;
  }

  const info = db
    .prepare('INSERT INTO platforms (user_id, platform_name) VALUES (?, ?)')
    .run(userId, normalized);

  return {
    platform_id: Number(info.lastInsertRowid),
    platform_name: normalized,
  };
}

export function cleanupUnusedPlatforms(userId: number): void {
  db.prepare(`
    DELETE FROM platforms
    WHERE user_id = ?
      AND platform_id NOT IN (SELECT DISTINCT platform_id FROM certificates WHERE user_id = ?)
  `).run(userId, userId);
}

export function recalculateUserRankings(userId: number): void {
  const rows = db
    .prepare(`
      SELECT c.certificate_id, c.platform_id, p.platform_name, c.certificate_name, c.earning_date, c.level_score
      FROM certificates c
      JOIN platforms p ON p.platform_id = c.platform_id
      WHERE c.user_id = ?
    `)
    .all(userId) as Array<{
      certificate_id: number;
      platform_id: number;
      platform_name: string;
      certificate_name: string;
      earning_date: string;
      level_score: number;
    }>;

  const assignments = computeAllRankings(rows);
  const updateStmt = db.prepare(
    'UPDATE certificates SET overall_rank = ?, platform_rank = ? WHERE certificate_id = ? AND user_id = ?'
  );

  const tx = db.transaction(() => {
    for (const item of assignments) {
      updateStmt.run(item.overall_rank, item.platform_rank, item.certificate_id, userId);
    }
  });
  tx();
}

export function listUserCertificates(userId: number): CertificateRecord[] {
  return db
    .prepare(`
      SELECT c.*, p.platform_name
      FROM certificates c
      JOIN platforms p ON p.platform_id = c.platform_id
      WHERE c.user_id = ?
      ORDER BY
        CASE WHEN c.overall_rank IS NULL THEN 1 ELSE 0 END ASC,
        c.overall_rank ASC,
        c.upload_date DESC,
        c.certificate_id DESC
    `)
    .all(userId) as CertificateRecord[];
}

export function getUserCertificateById(userId: number, certificateId: number): CertificateRecord | undefined {
  return db
    .prepare(`
      SELECT c.*, p.platform_name
      FROM certificates c
      JOIN platforms p ON p.platform_id = c.platform_id
      WHERE c.user_id = ? AND c.certificate_id = ?
    `)
    .get(userId, certificateId) as CertificateRecord | undefined;
}

export interface SampleSeedSpec {
  platform_name: string;
  certificate_name: string;
  badge_name: string;
  earning_date: string;
  certificate_type: CertificateType;
  difficulty_level: DifficultyLevel;
  skills: string;
  confidence_score: number;
  difficulty_reason: string;
  raw_text: string;
}

export const SAMPLE_CERTIFICATES: SampleSeedSpec[] = [
  {
    platform_name: 'AWS',
    certificate_name: 'AWS Certified Solutions Architect – Professional',
    badge_name: 'AWS Solutions Architect Professional Credential',
    earning_date: '2026-09-14',
    certificate_type: 'Professional Certification',
    difficulty_level: 'Advanced',
    skills: 'AWS, Cloud Architecture, Kubernetes, DevOps, Network Security',
    confidence_score: 95,
    difficulty_reason: 'Classified as Advanced (Level 3) due to proctored certification examination, multi-region fault-tolerant architecture design, and prerequisite associate experience.',
    raw_text: 'Amazon Web Services AWS Certified Solutions Architect Professional proctored exam multi-tier distributed architecture high availability fault tolerance',
  },
  {
    platform_name: 'Coursera',
    certificate_name: 'Deep Learning Specialization (5-Course Sequence)',
    badge_name: 'DeepLearning.AI Specialization',
    earning_date: '2026-07-22',
    certificate_type: 'Course Completion Certificate',
    difficulty_level: 'Advanced',
    skills: 'Deep Learning, Python, TensorFlow, Computer Vision, Natural Language Processing',
    confidence_score: 92,
    difficulty_reason: 'Classified as Advanced (Level 3) based on neural network backpropagation implementations, sequence transformer models, and graded programming capstones.',
    raw_text: 'Coursera Deep Learning Specialization neural networks CNN transformer TensorFlow Python graded capstone programming assignments prerequisites',
  },
  {
    platform_name: 'NPTEL',
    certificate_name: 'Compiler Design & Program Analysis',
    badge_name: 'Elite + Gold Medalist Credential',
    earning_date: '2026-05-10',
    certificate_type: 'Research / Academic Certificate',
    difficulty_level: 'Advanced',
    skills: 'C++, Data Structures & Algorithms, Linux',
    confidence_score: 91,
    difficulty_reason: 'Classified as Advanced (Level 3) based on supervised national proctored exam, formal automata prerequisites, and static analysis compiler project.',
    raw_text: 'NPTEL Online Certification Compiler Design supervised proctored exam Elite Gold lexical parsing optimization C++ algorithms',
  },
  {
    platform_name: 'Google',
    certificate_name: 'Google Cybersecurity Professional Certificate',
    badge_name: 'Google Cybersecurity Skill Badge',
    earning_date: '2026-04-02',
    certificate_type: 'Professional Certification',
    difficulty_level: 'Intermediate',
    skills: 'Cybersecurity, Linux, Python, SQL, Network Security',
    confidence_score: 88,
    difficulty_reason: 'Classified as Intermediate (Level 2) due to hands-on SIEM packet analysis labs, Python automation scripts, and SQL security log querying.',
    raw_text: 'Google Cybersecurity Professional Certificate hands-on lab Linux Python SQL intrusion detection network security assessment',
  },
  {
    platform_name: 'Cisco Networking Academy',
    certificate_name: 'CCNA: Enterprise Networking, Security, and Automation',
    badge_name: 'Cisco CCNA Enterprise Badge',
    earning_date: '2026-02-18',
    certificate_type: 'Course Completion Certificate',
    difficulty_level: 'Intermediate',
    skills: 'Computer Networking, Network Security, REST APIs',
    confidence_score: 89,
    difficulty_reason: 'Classified as Intermediate (Level 2) based on OSPF/ACL Packet Tracer topology labs, prerequisite switching modules, and practical network exam.',
    raw_text: 'Cisco Networking Academy CCNA Enterprise Networking Packet Tracer practical lab exam OSPF routing ACL REST API automation',
  },
  {
    platform_name: 'Coursera',
    certificate_name: 'Applied Data Science & Machine Learning with Scikit-Learn',
    badge_name: 'Not Available',
    earning_date: '2025-12-11',
    certificate_type: 'Course Completion Certificate',
    difficulty_level: 'Intermediate',
    skills: 'Python, Machine Learning, Data Science, SQL',
    confidence_score: 86,
    difficulty_reason: 'Classified as Intermediate (Level 2) due to model evaluation pipelines, feature engineering assignments, and intermediate Python data prerequisites.',
    raw_text: 'Coursera Applied Machine Learning scikit-learn pandas numpy regression model evaluation graded assignment Python',
  },
  {
    platform_name: 'Google',
    certificate_name: 'Deploy Kubernetes Workloads on Google Cloud',
    badge_name: 'GKE Kubernetes Skill Badge',
    earning_date: '2025-10-28',
    certificate_type: 'Skill Badge',
    difficulty_level: 'Intermediate',
    skills: 'Google Cloud, Kubernetes, Docker, DevOps',
    confidence_score: 85,
    difficulty_reason: 'Classified as Intermediate (Level 2) from timed challenge lab orchestration tasks using Kubernetes clusters and container deployment pipelines.',
    raw_text: 'Google Cloud Skill Badge Deploy Kubernetes Workloads GKE Docker container challenge lab assessment',
  },
  {
    platform_name: 'Udemy',
    certificate_name: 'Python Programming Fundamentals 101',
    badge_name: 'Not Available',
    earning_date: '2025-08-05',
    certificate_type: 'Course Completion Certificate',
    difficulty_level: 'Beginner',
    skills: 'Python, Git & Version Control',
    confidence_score: 90,
    difficulty_reason: 'Classified as Beginner (Level 1) based on introductory syntax coverage, self-paced quizzes, and zero prior programming prerequisites.',
    raw_text: 'Udemy Certificate of Completion Python Programming Fundamentals 101 beginner no prior experience self-paced quiz',
  },
  {
    platform_name: 'IBM',
    certificate_name: 'Annual Tech Innovation Summit Participation',
    badge_name: 'Not Available',
    earning_date: '2025-06-19',
    certificate_type: 'Participation Certificate',
    difficulty_level: 'Unclassified',
    skills: 'Not Available',
    confidence_score: 38,
    difficulty_reason: 'Insufficient technical curriculum, assessment, or prerequisite evidence in extracted text. Marked Unclassified for manual review.',
    raw_text: 'IBM Annual Tech Innovation Summit Certificate of Participation attended keynote sessions June 19 2025',
  },
];

function createSampleSvgDataFile(userId: number, spec: SampleSeedSpec, index: number): { filePath: string; fileName: string; fileMime: string } {
  const userDir = path.join(UPLOADS_DIR, `user_${userId}`);
  fs.mkdirSync(userDir, { recursive: true });
  const fileName = `sample_cert_${index + 1}.svg`;
  const filePath = path.join(userDir, fileName);

  const safeTitle = escapeXml(spec.certificate_name);
  const safePlatform = escapeXml(spec.platform_name);
  const safeDate = escapeXml(spec.earning_date);
  const safeType = escapeXml(spec.certificate_type);
  const safeDiff = escapeXml(spec.difficulty_level);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700" viewBox="0 0 1000 700">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#071426"/>
      <stop offset="100%" stop-color="#0B1F3A"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#2563EB"/>
      <stop offset="100%" stop-color="#06B6D4"/>
    </linearGradient>
  </defs>
  <rect width="1000" height="700" fill="url(#bg)"/>
  <rect x="28" y="28" width="944" height="644" rx="16" fill="#102A4C" stroke="#1E3A5F" stroke-width="2"/>
  <rect x="48" y="48" width="904" height="6" rx="3" fill="url(#accent)"/>
  <text x="500" y="120" text-anchor="middle" fill="#22D3EE" font-family="sans-serif" font-size="18" font-weight="700" letter-spacing="3">${safePlatform.toUpperCase()}</text>
  <text x="500" y="165" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-size="16">${safeType}</text>
  <text x="500" y="260" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-size="18">This is to certify verified completion of</text>
  <text x="500" y="330" text-anchor="middle" fill="#F8FAFC" font-family="sans-serif" font-size="28" font-weight="700">${safeTitle}</text>
  <line x1="220" y1="395" x2="780" y2="395" stroke="#1E3A5F" stroke-width="1.5"/>
  <text x="500" y="455" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-size="16">Issued: ${safeDate}  •  Difficulty: ${safeDiff}</text>
  <text x="500" y="560" text-anchor="middle" fill="#3B82F6" font-family="monospace" font-size="14">SAMPLE CERTIFICATE PREVIEW (CERTITRACK AI)</text>
</svg>`;

  fs.writeFileSync(filePath, svg, 'utf-8');
  return { filePath, fileName, fileMime: 'image/svg+xml' };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function insertSampleCertificatesForUser(userId: number): number {
  let inserted = 0;
  const insertStmt = db.prepare(`
    INSERT INTO certificates (
      user_id, platform_id, certificate_name, badge_name, earning_date,
      certificate_type, difficulty_level, level_score, skills,
      confidence_score, difficulty_reason, raw_text,
      file_path, file_name, file_mime, is_sample
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const tx = db.transaction(() => {
    for (let i = 0; i < SAMPLE_CERTIFICATES.length; i++) {
      const spec = SAMPLE_CERTIFICATES[i];
      const platform = getOrCreatePlatform(userId, spec.platform_name);
      const preview = createSampleSvgDataFile(userId, spec, i);
      insertStmt.run(
        userId,
        platform.platform_id,
        spec.certificate_name,
        spec.badge_name,
        spec.earning_date,
        spec.certificate_type,
        spec.difficulty_level,
        difficultyToScore(spec.difficulty_level),
        spec.skills,
        spec.confidence_score,
        spec.difficulty_reason,
        spec.raw_text,
        preview.filePath,
        preview.fileName,
        preview.fileMime
      );
      inserted += 1;
    }
  });
  tx();
  recalculateUserRankings(userId);
  return inserted;
}

function seedDemoAccount(): void {
  const legacyEmail = 'alex.morgan@certitrack.ai';
  const demoEmail = 'data_ninja@certitrack_ai';

  const existingNew = db
    .prepare('SELECT user_id FROM users WHERE email = ?')
    .get(demoEmail) as { user_id: number } | undefined;
  if (existingNew) {
    return;
  }

  const existingLegacy = db
    .prepare('SELECT user_id FROM users WHERE email = ?')
    .get(legacyEmail) as { user_id: number } | undefined;
  if (existingLegacy) {
    db.prepare('UPDATE users SET full_name = ?, email = ? WHERE user_id = ?').run(
      'Data Ninja',
      demoEmail,
      existingLegacy.user_id
    );
    return;
  }

  const passwordHash = bcrypt.hashSync('CertiTrack#2026', 10);
  const info = db
    .prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)')
    .run('Data Ninja', demoEmail, passwordHash);

  const userId = Number(info.lastInsertRowid);
  insertSampleCertificatesForUser(userId);
}
