import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDuplicates } from './duplicateDetector.ts';

test('flags duplicate and near-duplicate certificates using TF-IDF cosine similarity', () => {
  const existing = [
    {
      certificate_id: 1,
      certificate_name: 'AWS Certified Solutions Architect Associate',
      platform_name: 'AWS',
      earning_date: '2026-01-15',
      certificate_type: 'Professional Certification',
      difficulty_level: 'Intermediate',
      skills: 'AWS, Cloud Architecture, REST APIs',
      raw_text: 'Amazon Web Services certified solutions architect associate proctored exam cloud architecture ec2 s3',
    },
    {
      certificate_id: 2,
      certificate_name: 'Introduction to UI/UX Design',
      platform_name: 'Coursera',
      earning_date: '2025-11-10',
      certificate_type: 'Course Completion Certificate',
      difficulty_level: 'Beginner',
      skills: 'UI/UX Design',
      raw_text: 'Coursera course completion introduction to user experience design figma wireframes',
    },
  ];

  const candidateDuplicate = {
    certificate_name: 'AWS Certified Solutions Architect - Associate',
    platform_name: 'AWS',
    earning_date: '2026-01-15',
    skills: 'AWS, Cloud Architecture',
    raw_text: 'Amazon Web Services Solutions Architect Associate examination cloud architecture ec2 s3',
  };

  const matches = detectDuplicates(candidateDuplicate, existing);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].certificate_id, 1);
  assert.ok(matches[0].similarity_percent >= 70, `Expected >= 70%, got ${matches[0].similarity_percent}`);
});

test('does not flag unrelated certificates as duplicates', () => {
  const existing = [
    {
      certificate_id: 1,
      certificate_name: 'Cisco CCNA Routing and Switching',
      platform_name: 'Cisco Networking Academy',
      earning_date: '2025-09-01',
      certificate_type: 'Professional Certification',
      difficulty_level: 'Intermediate',
      skills: 'Computer Networking, Network Security',
      raw_text: 'Cisco networking academy ccna tcp/ip routing switching packet tracer',
    },
  ];

  const unrelated = {
    certificate_name: 'Pandas Data Analytics Bootcamp',
    platform_name: 'Udemy',
    earning_date: '2026-02-12',
    skills: 'Python, Data Science',
    raw_text: 'Udemy python pandas numpy data visualization dashboard workshop',
  };

  const matches = detectDuplicates(unrelated, existing);
  assert.equal(matches.length, 0);
});
