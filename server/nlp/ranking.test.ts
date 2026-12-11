import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAllRankings } from './ranking.ts';

test('assigns competition ranks (1, 1, 3) strictly by level_score and excludes Unclassified', () => {
  const certs = [
    {
      certificate_id: 101,
      platform_id: 1,
      platform_name: 'Coursera',
      certificate_name: 'Deep Learning Specialization',
      earning_date: '2026-02-01',
      level_score: 3,
    },
    {
      certificate_id: 102,
      platform_id: 2,
      platform_name: 'AWS',
      certificate_name: 'AWS Solutions Architect Professional',
      earning_date: '2026-03-01',
      level_score: 3,
    },
    {
      certificate_id: 103,
      platform_id: 1,
      platform_name: 'Coursera',
      certificate_name: 'Applied SQL for Data Science',
      earning_date: '2026-01-15',
      level_score: 2,
    },
    {
      certificate_id: 104,
      platform_id: 1,
      platform_name: 'Coursera',
      certificate_name: 'Python Basics',
      earning_date: '2025-12-01',
      level_score: 1,
    },
    {
      certificate_id: 105,
      platform_id: 2,
      platform_name: 'AWS',
      certificate_name: 'Generic Event Attendance',
      earning_date: '2026-03-10',
      level_score: 0,
    },
  ];

  const rankings = computeAllRankings(certs);
  const byId = new Map(rankings.map((r) => [r.certificate_id, r]));

  // Overall competition ranking: two Level 3 -> Rank 1, Level 2 -> Rank 3, Level 1 -> Rank 4, Level 0 -> null
  assert.equal(byId.get(101)?.overall_rank, 1);
  assert.equal(byId.get(102)?.overall_rank, 1);
  assert.equal(byId.get(103)?.overall_rank, 3);
  assert.equal(byId.get(104)?.overall_rank, 4);
  assert.equal(byId.get(105)?.overall_rank, null);

  // Platform-wise competition ranking for Coursera (101=Level 3->1, 103=Level 2->2, 104=Level 1->3)
  assert.equal(byId.get(101)?.platform_rank, 1);
  assert.equal(byId.get(103)?.platform_rank, 2);
  assert.equal(byId.get(104)?.platform_rank, 3);

  // Platform-wise ranking for AWS (102=Level 3->1, 105=Unclassified->null)
  assert.equal(byId.get(102)?.platform_rank, 1);
  assert.equal(byId.get(105)?.platform_rank, null);
});
