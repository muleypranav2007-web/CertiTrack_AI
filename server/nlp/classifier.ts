import { difficultyToScore } from '../types.ts';
import type { CertificateType, DifficultyLevel, ExtractedFields } from '../types.ts';

interface PlatformPattern {
  canonical: string;
  patterns: RegExp[];
}

const KNOWN_PLATFORMS: PlatformPattern[] = [
  {
    canonical: 'Coursera',
    patterns: [/\bcoursera\b/i, /coursera\.org/i, /verify\/specialization/i],
  },
  {
    canonical: 'edX',
    patterns: [/\bedx\b/i, /\bedx\.org\b/i, /\bverified certificate\b.*\b(harvardx|mitx|edx)\b/i],
  },
  {
    canonical: 'Udemy',
    patterns: [/\budemy\b/i, /udemy\.com/i, /ude\.my/i],
  },
  {
    canonical: 'NPTEL',
    patterns: [/\bnptel\b/i, /\bswayam\b/i, /\bnptel online certification\b/i],
  },
  {
    canonical: 'Cisco Networking Academy',
    patterns: [/\bcisco networking academy\b/i, /\bnetacad\b/i, /\bcisco\b.*\b(ccna|ccnp|networking|cyberops)\b/i],
  },
  {
    canonical: 'AWS',
    patterns: [/\bamazon web services\b/i, /\baws certified\b/i, /\baws training\b/i, /\baws academy\b/i, /\baws skill builder\b/i],
  },
  {
    canonical: 'Google',
    patterns: [/\bgoogle cloud\b/i, /\bgoogle career certificates\b/i, /\bgoogle digital garage\b/i, /\bgoogle analytics academy\b/i, /\bgrow with google\b/i, /\bissued by google\b/i],
  },
  {
    canonical: 'Microsoft',
    patterns: [/\bmicrosoft certified\b/i, /\bmicrosoft learn\b/i, /\bazure\b.*\bmicrosoft\b/i, /\bmicrosoft\b.*\bfundamentals\b/i],
  },
  {
    canonical: 'IBM',
    patterns: [/\bibm skillsbuild\b/i, /\bibm\b.*\b(data science|ai|cloud|watson|quantum)\b/i, /\bibm cognitive class\b/i],
  },
  {
    canonical: 'LinkedIn Learning',
    patterns: [/\blinkedin learning\b/i],
  },
  {
    canonical: 'Udacity',
    patterns: [/\budacity\b/i, /\bnanodegree\b/i],
  },
  {
    canonical: 'Pluralsight',
    patterns: [/\bpluralsight\b/i],
  },
  {
    canonical: 'HackerRank',
    patterns: [/\bhackerrank\b/i],
  },
  {
    canonical: 'Oracle',
    patterns: [/\boracle university\b/i, /\boracle certified\b/i],
  },
  {
    canonical: 'CompTIA',
    patterns: [/\bcomptia\b/i],
  },
  {
    canonical: 'Meta',
    patterns: [/\bmeta\b.*\b(front-end|back-end|developer|marketing|data analyst)\b/i, /\bmeta blueprint\b/i],
  },
  {
    canonical: 'freeCodeCamp',
    patterns: [/\bfreecodecamp\b/i],
  },
  {
    canonical: 'Kaggle',
    patterns: [/\bkaggle\b/i],
  },
  {
    canonical: 'IEEE',
    patterns: [/\bieee\b/i],
  },
];

const SKILL_TAXONOMY: Array<{ label: string; regex: RegExp }> = [
  { label: 'Python', regex: /\bpython\b/i },
  { label: 'FastAPI', regex: /\bfastapi\b/i },
  { label: 'JavaScript', regex: /\bjavascript\b|\becmascript\b/i },
  { label: 'TypeScript', regex: /\btypescript\b/i },
  { label: 'React', regex: /\breact(?:\.js)?\b/i },
  { label: 'Node.js', regex: /\bnode\.?js\b/i },
  { label: 'SQL', regex: /\b(?:sql|postgresql|mysql|sqlite|tsql)\b/i },
  { label: 'Machine Learning', regex: /\bmachine learning\b|\bscikit-learn\b|\bsupervised learning\b|\bregression\b/i },
  { label: 'Deep Learning', regex: /\bdeep learning\b|\bneural networks?\b|\bcnn\b|\btransformer\b/i },
  { label: 'Natural Language Processing', regex: /\bnlp\b|\bnatural language processing\b|\btf-idf\b|\bspacy\b/i },
  { label: 'Computer Vision', regex: /\bcomputer vision\b|\bopencv\b|\bimage recognition\b|\bocr\b/i },
  { label: 'TensorFlow', regex: /\btensorflow\b/i },
  { label: 'PyTorch', regex: /\bpytorch\b/i },
  { label: 'Data Science', regex: /\bdata science\b|\bdata analytics?\b|\bpandas\b|\bnumpy\b/i },
  { label: 'Cloud Architecture', regex: /\bcloud architecture\b|\bsolutions architect\b|\bdistributed systems\b/i },
  { label: 'AWS', regex: /\baws\b|\bamazon web services\b|\bec2\b|\bs3\b|\blambda\b/i },
  { label: 'Microsoft Azure', regex: /\bazure\b/i },
  { label: 'Google Cloud', regex: /\bgcp\b|\bgoogle cloud\b/i },
  { label: 'Kubernetes', regex: /\bkubernetes\b|\bk8s\b/i },
  { label: 'Docker', regex: /\bdocker\b|\bcontainers?\b/i },
  { label: 'DevOps', regex: /\bdevops\b|\bci\/cd\b|\bterraform\b/i },
  { label: 'Cybersecurity', regex: /\bcybersecurity\b|\binformation security\b|\bpenetration testing\b|\bsoc analyst\b|\bcryptography\b/i },
  { label: 'Network Security', regex: /\bnetwork security\b|\bfirewall\b|\bintrusion detection\b/i },
  { label: 'Computer Networking', regex: /\bccna\b|\bccnp\b|\brouting\b|\bswitching\b|\btcp\/ip\b|\bnetworking\b/i },
  { label: 'Data Structures & Algorithms', regex: /\bdata structures\b|\balgorithms\b|\bdynamic programming\b|\bgraph theory\b/i },
  { label: 'Java', regex: /\bjava\b(?!script)/i },
  { label: 'C++', regex: /\bc\+\+\b/i },
  { label: 'Linux', regex: /\blinux\b|\bbash\b|\bshell scripting\b/i },
  { label: 'Git & Version Control', regex: /\bgit\b|\bgithub\b/i },
  { label: 'REST APIs', regex: /\brest(?:ful)? apis?\b|\bmicroservices\b/i },
  { label: 'Power BI / Tableau', regex: /\bpower bi\b|\btableau\b|\bdata visualization\b/i },
  { label: 'UI/UX Design', regex: /\bui\/ux\b|\buser experience\b|\bfigma\b/i },
  { label: 'Project Management', regex: /\bproject management\b|\bagile\b|\bscrum\b/i },
];

const MONTHS: Record<string, string> = {
  january: '01', jan: '01',
  february: '02', feb: '02',
  march: '03', mar: '03',
  april: '04', apr: '04',
  may: '05',
  june: '06', jun: '06',
  july: '07', jul: '07',
  august: '08', aug: '08',
  september: '09', sep: '09', sept: '09',
  october: '10', oct: '10',
  november: '11', nov: '11',
  december: '12', dec: '12',
};

export function detectPlatform(text: string): { platform_name: string; platform_detected: boolean } {
  for (const entry of KNOWN_PLATFORMS) {
    for (const pattern of entry.patterns) {
      if (pattern.test(text)) {
        return { platform_name: entry.canonical, platform_detected: true };
      }
    }
  }
  return { platform_name: 'Not Available', platform_detected: false };
}

export function extractEarningDate(text: string): string {
  // ISO YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2}|19\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // Month DD, YYYY or Month DD YYYY
  const mdyMatch = text.match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2}|19\d{2})\b/i
  );
  if (mdyMatch) {
    const month = MONTHS[mdyMatch[1].toLowerCase()];
    const day = mdyMatch[2].padStart(2, '0');
    return `${mdyMatch[3]}-${month}-${day}`;
  }

  // DD Month YYYY
  const dmyMatch = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?,?\s+(20\d{2}|19\d{2})\b/i
  );
  if (dmyMatch) {
    const month = MONTHS[dmyMatch[2].toLowerCase()];
    const day = dmyMatch[1].padStart(2, '0');
    return `${dmyMatch[3]}-${month}-${day}`;
  }

  // Month YYYY (e.g. "March 2025")
  const myMatch = text.match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2}|19\d{2})\b/i
  );
  if (myMatch) {
    const month = MONTHS[myMatch[1].toLowerCase()];
    return `${myMatch[2]}-${month}-01`;
  }

  // DD/MM/YYYY or MM/DD/YYYY
  const slashMatch = text.match(/\b(\d{2})\/(\d{2})\/(20\d{2}|19\d{2})\b/);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    if (first > 12 && second <= 12) {
      return `${slashMatch[3]}-${String(second).padStart(2, '0')}-${String(first).padStart(2, '0')}`;
    }
    if (first <= 12 && second <= 31) {
      return `${slashMatch[3]}-${String(first).padStart(2, '0')}-${String(second).padStart(2, '0')}`;
    }
  }

  return 'Not Available';
}

export function extractSkills(text: string): string {
  const matched: string[] = [];
  for (const skill of SKILL_TAXONOMY) {
    if (skill.regex.test(text)) {
      matched.push(skill.label);
    }
  }
  return matched.length > 0 ? matched.slice(0, 8).join(', ') : 'Not Available';
}

export function extractCertificateTitle(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n');

  // Explicit labeled field: "Course Name: ...", "Certificate Title: ...", "Program: ..."
  const labelMatch = normalized.match(
    /(?:course(?:\s+name|\s+title)?|program(?:\s+name)?|certification(?:\s+title)?|certificate\s+title|module)\s*[:\-]\s*([^\n]{4,120})/i
  );
  if (labelMatch?.[1]) {
    return cleanTitle(labelMatch[1]);
  }

  // Phrase patterns: "has successfully completed <TITLE>" or "for completing <TITLE>"
  const completionPhrase = normalized.match(
    /(?:has\s+successfully\s+completed(?:\s+the\s+course)?|successfully\s+completed|for\s+completing(?:\s+the)?|is\s+awarded\s+(?:the\s+)?(?:certificate|credential)\s+(?:in|for)|certified\s+as(?:\s+an?)?)\s*[:\-\n]?\s*["“]?([A-Za-z0-9][^.\n]{4,110})["”]?/i
  );
  if (completionPhrase?.[1]) {
    const candidate = cleanTitle(completionPhrase[1]);
    if (candidate.length >= 4 && !/^(this certificate|the requirements|all modules)$/i.test(candidate)) {
      return candidate;
    }
  }

  // Participation/workshop pattern: "participated in <TITLE>"
  const partPhrase = normalized.match(
    /(?:participated\s+in(?:\s+the)?|attended(?:\s+the)?|presented\s+at(?:\s+the)?)\s+["“]?([A-Za-z0-9][^.\n]{4,110})["”]?/i
  );
  if (partPhrase?.[1]) {
    return cleanTitle(partPhrase[1]);
  }

  // Fallback: inspect meaningful title-like lines that aren't boilerplate
  const lines = normalized
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 6 && l.length <= 100);

  const boilerplate =
    /^(certificate|certificate of|this is to certify|awarded to|presented to|verify at|https?:|date|signature|instructor|director|coursera|udemy|edx|nptel|google|microsoft|aws|ibm|cisco)/i;

  for (const line of lines) {
    if (!boilerplate.test(line) && !/^\d{4}-\d{2}-\d{2}$/.test(line)) {
      if (/(?:architect|engineer|developer|science|learning|security|networking|analytics|cloud|bootcamp|workshop|symposium|python|java|ai|systems|fundamentals|specialization|certification)/i.test(line)) {
        return cleanTitle(line);
      }
    }
  }

  return 'Not Available';
}

export function extractBadgeName(text: string): string {
  const badgeLabel = text.match(/(?:badge(?:\s+name)?|digital\s+badge|credential(?:\s+name)?)\s*[:\-]\s*([^\n]{4,100})/i);
  if (badgeLabel?.[1]) {
    return cleanTitle(badgeLabel[1]);
  }

  const badgePhrase = text.match(/\b([A-Z][A-Za-z0-9+\-#/& ]{3,70}\s+(?:Skill\s+)?Badge)\b/);
  if (badgePhrase?.[1]) {
    return cleanTitle(badgePhrase[1]);
  }

  const tierMatch = text.match(/\b(Elite\s*\+\s*Gold|Elite\s*\+\s*Silver|Topper|Gold\s+Medalist|Honors|Distinction|Specialty|Associate|Professional)\b/i);
  if (tierMatch?.[1]) {
    return `${cleanTitle(tierMatch[1])} Credential`;
  }

  return 'Not Available';
}

function cleanTitle(input: string): string {
  return input
    .replace(/\s+/g, ' ')
    .replace(/^[:"'“”\-–—\s]+|[:"'“”\-–—.,;\s]+$/g, '')
    .trim()
    .slice(0, 120);
}

export function classifyCertificateType(text: string, fields?: { certificate_name?: string; badge_name?: string }): CertificateType {
  const combined = `${text}\n${fields?.certificate_name ?? ''}\n${fields?.badge_name ?? ''}`.toLowerCase();

  // Check explicit strong signals in priority order
  if (/\b(research|ieee|symposium|conference paper|journal|thesis|academic publication|colloquium|fellowship)\b/.test(combined)) {
    return 'Research / Academic Certificate';
  }
  if (/\b(first prize|winner|runner[\s-]?up|topper|gold medal|award of excellence|merit award|honors|distinction|hackathon winner|rank\s*#?\s*1)\b/.test(combined)) {
    return 'Achievement / Award';
  }
  if (/\b(skill badge|digital badge|micro-?credential|credly badge|earned the badge|google cloud skill badge)\b/.test(combined)) {
    return 'Skill Badge';
  }
  if (/\b(workshop|bootcamp|hands-on training|seminar|training program|industrial training|faculty development)\b/.test(combined)) {
    return 'Workshop / Training Certificate';
  }
  if (/\b(participated in|certificate of participation|attended the|for active participation)\b/.test(combined)) {
    return 'Participation Certificate';
  }
  if (
    /\b(professional certification|certified solutions architect|certified developer|certified security|ccna|ccnp|comptia|industry certification|board examination|aws certified|microsoft certified|oracle certified|google professional)\b/.test(
      combined
    )
  ) {
    return 'Professional Certification';
  }
  if (
    /\b(successfully completed|course completion|certificate of completion|verified certificate|online non-credit course|specialization|nanodegree|nptel online certification|has completed)\b/.test(
      combined
    )
  ) {
    return 'Course Completion Certificate';
  }

  return 'Other';
}

export interface DifficultyAssessment {
  difficulty_level: DifficultyLevel;
  level_score: number;
  confidence_score: number;
  difficulty_reason: string;
}

/**
 * Multi-factor difficulty classifier evaluating:
 * 1. Technical complexity & domain depth
 * 2. Prerequisite knowledge & skills required
 * 3. Assessment & proctored examination rigor
 * 4. Practical assignments & capstone/project complexity
 *
 * Intentionally avoids classifying by certificate title or certificate type alone.
 */
export function classifyDifficultyLevel(
  text: string,
  fields?: { skills?: string; certificate_name?: string }
): DifficultyAssessment {
  const combined = `${text}\n${fields?.certificate_name ?? ''}\n${fields?.skills ?? ''}`.toLowerCase();
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;

  let advancedSignals = 0;
  let intermediateSignals = 0;
  let beginnerSignals = 0;
  const reasons: string[] = [];

  // 1. Examination & Assessment Rigor
  if (/\b(proctored exam|board exam|certification exam|supervised exam|written examination|practical lab exam|thesis defense|peer-reviewed research)\b/.test(combined)) {
    advancedSignals += 3;
    reasons.push('proctored/rigorous examination requirements');
  } else if (/\b(graded assignment|programming assignment|practical assessment|hands-on lab|final exam|quiz and lab|graded project)\b/.test(combined)) {
    intermediateSignals += 2;
    reasons.push('graded assignments and hands-on lab assessments');
  } else if (/\b(self-paced quiz|attendance|overview quiz|introductory check)\b/.test(combined)) {
    beginnerSignals += 1.5;
  }

  // 2. Project & Practical Complexity
  if (/\b(capstone project|production deployment|multi-tier architecture|end-to-end pipeline|system design|high availability|fault tolerance|kernel|compiler|distributed)\b/.test(combined)) {
    advancedSignals += 2.5;
    reasons.push('production-grade architecture or capstone project complexity');
  } else if (/\b(mini-?project|rest api|crud application|data pipeline|model evaluation|network topology|packet tracer|dashboard)\b/.test(combined)) {
    intermediateSignals += 2;
    reasons.push('applied project implementation and practical workflows');
  }

  // 3. Prerequisite Knowledge & Curriculum Depth
  if (/\b(prerequisite|prior experience|advanced|deep neural|reinforcement learning|transformer|llm fine-tuning|kubernetes|terraform|penetration testing|cryptography|zero trust|ccnp|solutions architect professional|specialty)\b/.test(combined)) {
    advancedSignals += 2.5;
    reasons.push('advanced technical prerequisites and specialized domain depth');
  } else if (/\b(intermediate|data structures|algorithms|object-oriented|sql joins|normalization|machine learning|scikit-learn|aws associate|ccna|react|typescript|fastapi|docker)\b/.test(combined)) {
    intermediateSignals += 2;
    reasons.push('intermediate engineering concepts and prerequisite programming/tooling skills');
  } else if (/\b(beginner|foundations?|fundamentals?|introduction to|getting started|basics of|essentials|literacy|101|no prior experience|for everyone|crash course)\b/.test(combined)) {
    beginnerSignals += 3;
    reasons.push('foundational/introductory scope with no prior prerequisites');
  }

  // 4. Multi-skill breadth indicator (from extracted skills, not title alone)
  const skillsList = (fields?.skills ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s !== 'Not Available');
  if (skillsList.length >= 4 && advancedSignals > 0) {
    advancedSignals += 1;
  } else if (skillsList.length >= 3 && intermediateSignals > 0) {
    intermediateSignals += 0.5;
  }

  const totalSignal = advancedSignals + intermediateSignals + beginnerSignals;

  // Insufficient evidence -> Unclassified (never guess wildly from short/empty text!)
  if (totalSignal < 1.5 || (wordCount < 6 && totalSignal < 2.5)) {
    return {
      difficulty_level: 'Unclassified',
      level_score: 0,
      confidence_score: 35,
      difficulty_reason:
        'Insufficient course content, assessment, or prerequisite evidence in extracted text to determine difficulty reliably. Please review and classify manually.',
    };
  }

  let level: DifficultyLevel = 'Beginner';
  let confidence = 65;

  if (advancedSignals >= intermediateSignals && advancedSignals >= beginnerSignals && advancedSignals >= 3.5) {
    level = 'Advanced';
    confidence = Math.min(96, Math.round(68 + (advancedSignals - intermediateSignals) * 7));
  } else if (intermediateSignals >= beginnerSignals && intermediateSignals >= 2) {
    level = 'Intermediate';
    confidence = Math.min(93, Math.round(64 + (intermediateSignals - beginnerSignals) * 7));
  } else if (beginnerSignals >= 1.5) {
    level = 'Beginner';
    confidence = Math.min(92, Math.round(65 + beginnerSignals * 6));
  } else {
    return {
      difficulty_level: 'Unclassified',
      level_score: 0,
      confidence_score: 40,
      difficulty_reason:
        'Extracted text lacks clear prerequisite, assessment, or project complexity indicators. Marked Unclassified for manual verification.',
    };
  }

  const reasonSummary =
    reasons.length > 0
      ? `Classified as ${level} (Level ${difficultyToScore(level)}) based on ${reasons.slice(0, 2).join(' and ')}.`
      : `Classified as ${level} (Level ${difficultyToScore(level)}) from curriculum depth and skill indicators.`;

  return {
    difficulty_level: level,
    level_score: difficultyToScore(level),
    confidence_score: confidence,
    difficulty_reason: reasonSummary,
  };
}

export function analyzeCertificateText(rawText: string, fileName?: string): ExtractedFields {
  const cleanedText = (rawText || '').trim();
  const contextText = cleanedText.length > 0 ? cleanedText : (fileName || '');

  const platform = detectPlatform(contextText);
  const certificate_name = extractCertificateTitle(cleanedText);
  const badge_name = extractBadgeName(cleanedText);
  const earning_date = extractEarningDate(cleanedText);
  const skills = extractSkills(contextText);
  const certificate_type = classifyCertificateType(contextText, { certificate_name, badge_name });
  const difficulty = classifyDifficultyLevel(cleanedText, { skills, certificate_name });

  return {
    platform_name: platform.platform_name,
    platform_detected: platform.platform_detected,
    certificate_name,
    badge_name,
    earning_date,
    certificate_type,
    difficulty_level: difficulty.difficulty_level,
    level_score: difficulty.level_score,
    skills,
    confidence_score: difficulty.confidence_score,
    difficulty_reason: difficulty.difficulty_reason,
    raw_text: cleanedText,
  };
}
