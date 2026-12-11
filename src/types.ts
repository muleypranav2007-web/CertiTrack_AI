export const CERTIFICATE_TYPES = [
  'Participation Certificate',
  'Course Completion Certificate',
  'Professional Certification',
  'Skill Badge',
  'Achievement / Award',
  'Research / Academic Certificate',
  'Workshop / Training Certificate',
  'Other',
] as const;

export type CertificateType = (typeof CERTIFICATE_TYPES)[number];

export const DIFFICULTY_LEVELS = [
  'Beginner',
  'Intermediate',
  'Advanced',
  'Unclassified',
] as const;

export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

export interface AuthUser {
  user_id: number;
  full_name: string;
  email: string;
}

export interface CertificateRecord {
  certificate_id: number;
  user_id: number;
  platform_id: number;
  platform_name: string;
  certificate_name: string;
  badge_name: string;
  earning_date: string;
  certificate_type: CertificateType;
  difficulty_level: DifficultyLevel;
  level_score: number;
  skills: string;
  overall_rank: number | null;
  platform_rank: number | null;
  confidence_score: number;
  difficulty_reason: string;
  raw_text: string;
  file_path: string;
  file_name: string;
  file_mime: string;
  is_sample: number;
  upload_date: string;
}

export interface DuplicateMatch {
  certificate_id: number;
  certificate_name: string;
  platform_name: string;
  earning_date: string;
  certificate_type: string;
  difficulty_level: string;
  similarity_percent: number;
  matched_reasons: string[];
}

export interface StagedExtractionItem {
  temp_id: string;
  stored_file_name: string;
  original_file_name: string;
  file_mime: string;
  extraction_method: 'pdf-text' | 'ocr-image' | 'fallback';
  extraction_warning: string | null;
  extracted: {
    platform_name: string;
    platform_detected: boolean;
    certificate_name: string;
    badge_name: string;
    earning_date: string;
    certificate_type: CertificateType;
    difficulty_level: DifficultyLevel;
    level_score: number;
    skills: string;
    confidence_score: number;
    difficulty_reason: string;
    raw_text: string;
  };
  duplicates: DuplicateMatch[];
}

export interface PlatformSummary {
  platform_id: number;
  platform_name: string;
  total_certificates: number;
  beginner_count: number;
  intermediate_count: number;
  advanced_count: number;
  unclassified_count: number;
}

export interface DashboardData {
  metrics: {
    total_certificates: number;
    total_platforms: number;
    participation_certificates: number;
    completion_certificates: number;
    professional_certifications: number;
    skill_badges: number;
    beginner_certificates: number;
    intermediate_certificates: number;
    advanced_certificates: number;
    unclassified_certificates: number;
    sample_count: number;
  };
  type_distribution: Array<{ name: string; count: number }>;
  difficulty_distribution: Array<{ name: string; count: number }>;
  platform_stats: PlatformSummary[];
  recent_certificates: CertificateRecord[];
  top_ranked_certificates: CertificateRecord[];
}

export interface RankingsData {
  overall_ranked: CertificateRecord[];
  unclassified: CertificateRecord[];
  platform_wise: Array<{
    platform_id: number;
    platform_name: string;
    ranked: CertificateRecord[];
    unclassified: CertificateRecord[];
  }>;
}

export type AppSection =
  | 'dashboard'
  | 'upload'
  | 'library'
  | 'rankings'
  | 'platforms'
  | 'exports'
  | 'account';
