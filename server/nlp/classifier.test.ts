import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeCertificateText,
  classifyCertificateType,
  classifyDifficultyLevel,
} from './classifier.ts';

test('extracts known platform, title, date, and skills from Coursera certificate text', () => {
  const sampleText = `
    Coursera Verified Certificate
    This is to certify that Alex Morgan has successfully completed
    Distributed Systems and Cloud Architecture
    Issued on March 18, 2026
    Curriculum includes Kubernetes, Docker, Python, and a graded capstone project with system design and fault tolerance prerequisites.
  `;
  const result = analyzeCertificateText(sampleText);
  assert.equal(result.platform_name, 'Coursera');
  assert.equal(result.platform_detected, true);
  assert.equal(result.certificate_name, 'Distributed Systems and Cloud Architecture');
  assert.equal(result.earning_date, '2026-03-18');
  assert.equal(result.certificate_type, 'Course Completion Certificate');
  assert.equal(result.difficulty_level, 'Advanced');
  assert.equal(result.level_score, 3);
  assert.match(result.skills, /Kubernetes/);
  assert.match(result.skills, /Docker/);
});

test('does not invent details when platform or fields are missing', () => {
  const minimalText = 'Certificate awarded to Jordan Lee';
  const result = analyzeCertificateText(minimalText);
  assert.equal(result.platform_name, 'Not Available');
  assert.equal(result.platform_detected, false);
  assert.equal(result.earning_date, 'Not Available');
  assert.equal(result.badge_name, 'Not Available');
  assert.equal(result.difficulty_level, 'Unclassified');
  assert.equal(result.level_score, 0);
});

test('decouples certificate type from difficulty level (advanced participation certificate)', () => {
  const text = `
    IEEE International Symposium on Deep Learning & Cryptography
    Certificate of Participation
    This certifies that Priya Nair participated in the Advanced Adversarial Machine Learning Track,
    requiring prior experience in PyTorch, deep neural networks, cryptography, and a peer-reviewed research defense.
  `;
  const type = classifyCertificateType(text);
  const diff = classifyDifficultyLevel(text, { skills: 'PyTorch, Deep Learning, Cryptography' });
  assert.equal(type, 'Research / Academic Certificate');
  assert.equal(diff.difficulty_level, 'Advanced');
  assert.equal(diff.level_score, 3);
});

test('classifies introductory completion certificate as Beginner (Level 1)', () => {
  const text = `
    Udemy Certificate of Completion
    Course Name: Introduction to Python Programming 101
    A beginner fundamentals course with no prior experience required and self-paced quiz checks.
  `;
  const result = analyzeCertificateText(text);
  assert.equal(result.platform_name, 'Udemy');
  assert.equal(result.certificate_type, 'Course Completion Certificate');
  assert.equal(result.difficulty_level, 'Beginner');
  assert.equal(result.level_score, 1);
});
