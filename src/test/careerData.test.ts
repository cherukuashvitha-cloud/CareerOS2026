import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PROFILE,
  EDUCATION_STAGE_OPTIONS,
  OPPORTUNITIES_CATALOG,
  QUIZ_QUESTIONS,
  computeSubjectScores,
  formatEducationSummary,
  getDaysUntil,
  isTopicRelevant,
} from '../data/careerData';

describe('careerData & scoring logic', () => {
  it('starts DEFAULT_PROFILE with empty selectedTopic and incomplete details/quiz', () => {
    expect(DEFAULT_PROFILE.selectedTopic).toBe('');
    expect(DEFAULT_PROFILE.hasCompletedDetails).toBe(false);
    expect(DEFAULT_PROFILE.hasCompletedQuiz).toBe(false);
  });

  it('includes School Grades, Undergraduate, Graduate, Postgraduate, Diploma, and PhD stages', () => {
    const levels = EDUCATION_STAGE_OPTIONS.map((o) => o.level);
    expect(levels).toContain('School (Grades 8–12)');
    expect(levels).toContain('Undergraduate (Bachelor’s)');
    expect(levels).toContain('Graduate');
    expect(levels).toContain('Postgraduate (Master’s)');
    expect(levels).toContain('Diploma / Vocational');
    expect(levels).toContain('PhD / Doctoral');
  });

  it('formats education summary cleanly from stage, grade/year, and course', () => {
    expect(
      formatEducationSummary({
        educationLevel: 'Postgraduate (Master’s)',
        gradeOrYear: '1st Year Master’s',
        course: 'MSW Social Work',
      })
    ).toBe('Postgraduate (Master’s) · 1st Year Master’s · MSW Social Work');

    expect(
      formatEducationSummary({
        educationLevel: '',
        gradeOrYear: '',
        course: '',
      })
    ).toBe('Student · Exploring options');
  });

  it('scores Social Work & Community highest when social-related choices are selected', () => {
    const scores = computeSubjectScores({
      q1: QUIZ_QUESTIONS[0].choices[0].label,
      q2: QUIZ_QUESTIONS[1].choices[0].label,
      q3: QUIZ_QUESTIONS[2].choices[0].label,
      q4: QUIZ_QUESTIONS[3].choices[0].label,
      q5: QUIZ_QUESTIONS[4].choices[0].label,
      q6: QUIZ_QUESTIONS[5].choices[0].label,
    });

    expect(scores[0].domain).toBe('Social Work & Community');
    expect(scores[0].score).toBeGreaterThanOrEqual(80);
    expect(scores[0].recommendedTopic).toBe('Social Work & Community Development');
  });

  it('scores custom free-text social interests via keyword matching', () => {
    const scores = computeSubjectScores({
      q1: 'I love volunteering for NGO community welfare programs',
      q2: 'Helping people with counseling and psychology',
      q3: 'Public education and society work',
      q4: '',
      q5: '',
      q6: '',
    });

    expect(scores[0].domain).toBe('Social Work & Community');
    expect(scores[0].score).toBeGreaterThan(20);
  });

  it('returns balanced 20% baseline when user picks "help me explore" across all questions', () => {
    const exploreLabel = "I'm not sure yet—help me explore.";
    const scores = computeSubjectScores({
      q1: exploreLabel,
      q2: exploreLabel,
      q3: exploreLabel,
      q4: exploreLabel,
      q5: exploreLabel,
      q6: exploreLabel,
    });

    expect(scores).toHaveLength(5);
    scores.forEach((entry) => expect(entry.score).toBe(20));
  });

  it('verifies opportunities catalog has valid non-expired entries and accurate relevance matching', () => {
    const active = OPPORTUNITIES_CATALOG.filter((o) => getDaysUntil(o.deadlineISO) >= 0);
    expect(active.length).toBeGreaterThan(0);

    const socialOpp = OPPORTUNITIES_CATALOG.find((o) => o.id === 'opp-social-1')!;
    expect(isTopicRelevant(socialOpp, 'Social Work & Community Development')).toBe(true);
    expect(isTopicRelevant(socialOpp, '')).toBe(false);
  });
});
