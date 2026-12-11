import type { DuplicateMatch } from '../types.ts';

export interface CorpusCertificate {
  certificate_id: number;
  certificate_name: string;
  platform_name: string;
  earning_date: string;
  certificate_type: string;
  difficulty_level: string;
  skills: string;
  raw_text: string;
}

export interface CandidateCertificate {
  certificate_name: string;
  platform_name: string;
  earning_date: string;
  skills: string;
  raw_text: string;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'this', 'that', 'from', 'have', 'has', 'are',
  'was', 'were', 'been', 'certificate', 'completion', 'successfully', 'completed',
  'awarded', 'hereby', 'certify', 'online', 'course', 'not', 'available', 'of',
  'in', 'to', 'on', 'at', 'by', 'an', 'a', 'is', 'as',
]);

export function tokenize(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

  // Include unigrams + bigrams for stronger phrase matching
  const tokens = [...words];
  for (let i = 0; i < words.length - 1; i++) {
    tokens.push(`${words[i]}_${words[i + 1]}`);
  }
  return tokens;
}

function buildTfVector(tokens: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of tokens) {
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const len = tokens.length || 1;
  const tf = new Map<string, number>();
  for (const [term, count] of counts.entries()) {
    tf.set(term, count / len);
  }
  return tf;
}

export function computeTfIdfCosineSimilarity(docA: string, docB: string, corpusDocs: string[]): number {
  const tokensA = tokenize(docA);
  const tokensB = tokenize(docB);
  if (tokensA.length === 0 || tokensB.length === 0) {
    return 0;
  }

  const allDocsTokens = [tokensA, tokensB, ...corpusDocs.map(tokenize)];
  const totalDocs = allDocsTokens.length;

  const df = new Map<string, number>();
  for (const docTokens of allDocsTokens) {
    const unique = new Set(docTokens);
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const tfA = buildTfVector(tokensA);
  const tfB = buildTfVector(tokensB);

  const terms = new Set([...tfA.keys(), ...tfB.keys()]);
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const term of terms) {
    const idf = Math.log((totalDocs + 1) / ((df.get(term) ?? 0) + 1)) + 1;
    const wA = (tfA.get(term) ?? 0) * idf;
    const wB = (tfB.get(term) ?? 0) * idf;
    dot += wA * wB;
    normA += wA * wA;
    normB += wB * wB;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function detectDuplicates(
  candidate: CandidateCertificate,
  existing: CorpusCertificate[],
  excludeCertificateId?: number,
  thresholdPercent = 55
): DuplicateMatch[] {
  const others = existing.filter((c) => c.certificate_id !== excludeCertificateId);
  if (others.length === 0) return [];

  const corpusRawTexts = others.map(
    (c) => `${c.certificate_name} ${c.platform_name} ${c.skills} ${c.raw_text}`
  );

  const candidateMetaDoc = `${candidate.certificate_name} ${candidate.certificate_name} ${candidate.platform_name} ${candidate.skills}`;
  const candidateFullDoc = `${candidateMetaDoc} ${candidate.raw_text}`;

  const matches: DuplicateMatch[] = [];

  for (const item of others) {
    const itemMetaDoc = `${item.certificate_name} ${item.certificate_name} ${item.platform_name} ${item.skills}`;
    const itemFullDoc = `${itemMetaDoc} ${item.raw_text}`;

    const metaSim = computeTfIdfCosineSimilarity(candidateMetaDoc, itemMetaDoc, corpusRawTexts);
    const fullSim = computeTfIdfCosineSimilarity(candidateFullDoc, itemFullDoc, corpusRawTexts);

    // Weighted similarity emphasizing title/platform/skills plus full OCR/PDF text
    let combinedScore = candidate.raw_text.trim().length > 20 && item.raw_text.trim().length > 20
      ? metaSim * 0.55 + fullSim * 0.45
      : metaSim;

    const matchedReasons: string[] = [];
    const sameName =
      candidate.certificate_name !== 'Not Available' &&
      candidate.certificate_name.toLowerCase().trim() === item.certificate_name.toLowerCase().trim();
    const samePlatform =
      candidate.platform_name !== 'Not Available' &&
      candidate.platform_name.toLowerCase().trim() === item.platform_name.toLowerCase().trim();
    const sameDate =
      candidate.earning_date !== 'Not Available' &&
      candidate.earning_date === item.earning_date;

    if (sameName) {
      combinedScore = Math.max(combinedScore, 0.85);
      matchedReasons.push('Identical certificate title');
    } else if (metaSim >= 0.55) {
      matchedReasons.push('High title & skill similarity');
    }

    if (samePlatform) {
      matchedReasons.push(`Same platform (${item.platform_name})`);
    }
    if (sameDate) {
      combinedScore = Math.min(1, combinedScore + 0.08);
      matchedReasons.push(`Matching earning date (${item.earning_date})`);
    }
    if (fullSim >= 0.65 && !sameName) {
      matchedReasons.push('Highly similar extracted text');
    }

    const similarityPercent = Math.min(100, Math.round(combinedScore * 100));
    if (similarityPercent >= thresholdPercent) {
      matches.push({
        certificate_id: item.certificate_id,
        certificate_name: item.certificate_name,
        platform_name: item.platform_name,
        earning_date: item.earning_date,
        certificate_type: item.certificate_type,
        difficulty_level: item.difficulty_level,
        similarity_percent: similarityPercent,
        matched_reasons: matchedReasons.length > 0 ? matchedReasons : ['TF-IDF vector similarity'],
      });
    }
  }

  return matches.sort((a, b) => b.similarity_percent - a.similarity_percent);
}
