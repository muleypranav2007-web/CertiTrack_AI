export interface RankableCertificate {
  certificate_id: number;
  platform_id: number;
  platform_name: string;
  certificate_name: string;
  earning_date: string;
  level_score: number;
}

export interface RankedAssignment {
  certificate_id: number;
  overall_rank: number | null;
  platform_rank: number | null;
}

function compareForDisplay(a: RankableCertificate, b: RankableCertificate): number {
  // Higher difficulty score first
  if (b.level_score !== a.level_score) {
    return b.level_score - a.level_score;
  }
  // Earning date descending for display sorting only (Not Available goes last)
  const dateA = a.earning_date && a.earning_date !== 'Not Available' ? a.earning_date : '';
  const dateB = b.earning_date && b.earning_date !== 'Not Available' ? b.earning_date : '';
  if (dateA !== dateB) {
    return dateB.localeCompare(dateA);
  }
  // Certificate name ascending for deterministic display order
  return a.certificate_name.localeCompare(b.certificate_name);
}

/**
 * Computes standard competition ranking (1, 1, 3, ...) strictly from level_score.
 * Unclassified certificates (level_score <= 0) receive null rank.
 */
function assignCompetitionRanks(items: RankableCertificate[]): Map<number, number | null> {
  const rankMap = new Map<number, number | null>();
  const eligible = items.filter((item) => item.level_score > 0).sort(compareForDisplay);
  const unclassified = items.filter((item) => item.level_score <= 0);

  for (const item of unclassified) {
    rankMap.set(item.certificate_id, null);
  }

  let currentRank = 0;
  let lastScore: number | null = null;
  let position = 0;

  for (const item of eligible) {
    position += 1;
    if (lastScore === null || item.level_score !== lastScore) {
      currentRank = position;
      lastScore = item.level_score;
    }
    rankMap.set(item.certificate_id, currentRank);
  }

  return rankMap;
}

export function computeAllRankings(certificates: RankableCertificate[]): RankedAssignment[] {
  const overallMap = assignCompetitionRanks(certificates);

  const byPlatform = new Map<number, RankableCertificate[]>();
  for (const cert of certificates) {
    const list = byPlatform.get(cert.platform_id) ?? [];
    list.push(cert);
    byPlatform.set(cert.platform_id, list);
  }

  const platformMap = new Map<number, number | null>();
  for (const platformCerts of byPlatform.values()) {
    const pRanks = assignCompetitionRanks(platformCerts);
    for (const [certId, rank] of pRanks.entries()) {
      platformMap.set(certId, rank);
    }
  }

  return certificates.map((cert) => ({
    certificate_id: cert.certificate_id,
    overall_rank: overallMap.get(cert.certificate_id) ?? null,
    platform_rank: platformMap.get(cert.certificate_id) ?? null,
  }));
}
