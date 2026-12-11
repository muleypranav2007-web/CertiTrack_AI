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

export function difficultyToScore(level: DifficultyLevel): number {
  switch (level) {
    case 'Advanced':
      return 3;
    case 'Intermediate':
      return 2;
    case 'Beginner':
      return 1;
    case 'Unclassified':
    default:
      return 0;
  }
}

export interface ExtractedFields {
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

export interface PlatformSummary {
  platform_id: number;
  platform_name: string;
  total_certificates: number;
  beginner_count: number;
  intermediate_count: number;
  advanced_count: number;
  unclassified_count: number;
}
