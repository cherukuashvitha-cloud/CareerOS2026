import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CareerQuiz } from '../components/CareerQuiz';
import { DEFAULT_PROFILE, QUIZ_QUESTIONS } from '../data/careerData';

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('CareerQuiz onboarding (Slide 1 Details -> Slide 2 Quiz -> Post-Quiz Topic Choice)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('shows Slide 1 Student Details first and validates required fields accessibly', async () => {
    const user = userEvent.setup();
    const onSaveDetails = vi.fn();

    const { container } = render(
      <CareerQuiz
        initialProfile={DEFAULT_PROFILE}
        authToken="test-token"
        onSaveDetails={onSaveDetails}
        onComplete={vi.fn()}
        onSkip={vi.fn()}
      />
    );

    expect(screen.getByText(/MindPath Student Onboarding/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /let’s start with your student details/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next: career quiz/i }));

    expect(screen.getByText(/please enter your name/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter your school, college, or university name/i)).toBeInTheDocument();
    expect(screen.getByText(/please choose your current education stage/i)).toBeInTheDocument();
    expect(screen.getByText(/please select or enter your current grade or year/i)).toBeInTheDocument();
    expect(onSaveDetails).not.toHaveBeenCalled();

    await expectNoA11yViolations(container);
  });

  it('saves details, supports keyboard quiz navigation, and lets student pick another topic if they dislike suggestions', async () => {
    const user = userEvent.setup();
    const onSaveDetails = vi.fn();
    const onComplete = vi.fn();

    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      if (String(input).includes('/api/quiz/suggest')) {
        return new Response(
          JSON.stringify({
            suggestions: [
              {
                topic: 'Social Work & Community Development',
                domain: 'Social Work & Community',
                scoreNote: '90% match',
                whyItFits: 'Strong social empathy.',
                starterFocus: 'Start with community listening.',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('{}', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(
      <CareerQuiz
        initialProfile={DEFAULT_PROFILE}
        authToken="test-token"
        onSaveDetails={onSaveDetails}
        onComplete={onComplete}
        onSkip={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText(/your name/i), 'Ananya');
    await user.type(screen.getByLabelText(/college or school name/i), 'Anna University');
    await user.click(screen.getByRole('radio', { name: /postgraduate/i }));
    await user.click(screen.getByRole('button', { name: '2nd Year Master’s' }));
    await user.type(screen.getByLabelText(/stream, branch, or degree/i), 'MSW Social Work');
    await user.click(screen.getByRole('button', { name: /next: career quiz/i }));

    expect(onSaveDetails).toHaveBeenCalledWith({
      name: 'Ananya',
      college: 'Anna University',
      educationLevel: 'Postgraduate (Master’s)',
      gradeOrYear: '2nd Year Master’s',
      course: 'MSW Social Work',
    });

    expect(screen.getAllByText(/question 1 of 6/i).length).toBeGreaterThanOrEqual(1);

    // Keyboard ArrowDown works on quiz radiogroup
    const firstRadio = screen.getAllByRole('radio')[0];
    firstRadio.focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getAllByRole('radio')[1]).toHaveAttribute('aria-checked', 'true');
    await expectNoA11yViolations(container);

    // Complete all 6 questions to verify post-quiz alternative topic selection
    for (let i = 0; i < QUIZ_QUESTIONS.length; i++) {
      if (i > 0) {
        await user.click(screen.getAllByRole('radio')[0]);
      }
      const nextBtn = screen.getByRole('button', {
        name: i === QUIZ_QUESTIONS.length - 1 ? /see my scores & route ideas/i : /^next$/i,
      });
      await user.click(nextBtn);
    }

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: /didn’t like these suggestions\? choose any other topic/i,
        })
      ).toBeInTheDocument();
    });

    // Verify Bearer token was sent to /api/quiz/suggest
    const suggestCall = fetchMock.mock.calls.find(([u]) => String(u).includes('/api/quiz/suggest'));
    expect(suggestCall?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer test-token',
    });

    // Student picks a completely different topic after the quiz
    await user.click(screen.getByRole('button', { name: 'Psychology & Counseling' }));
    expect(onComplete).toHaveBeenCalledWith(
      'Psychology & Counseling',
      expect.objectContaining({
        q1: QUIZ_QUESTIONS[0].choices[1].label,
      }),
      expect.any(Array)
    );
  });
});
