import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('MindPath end-to-end flow (Auth -> Onboarding -> Route Map -> Score -> Home -> Bot)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('completes OTP + Password signup, onboarding, custom Route Map, Score graphs, Home font/dark toggles, Bot chat, and Password-only login', async () => {
    const user = userEvent.setup();
    let registeredAccount = false;

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);

      if (url.includes('/api/auth/status')) {
        return new Response(
          JSON.stringify({ authenticated: false, hasRegisteredAccounts: registeredAccount }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/api/auth/request-otp')) {
        return new Response(
          JSON.stringify({
            ok: true,
            identifier: 'karthik@college.edu',
            identifierType: 'email',
            expiresInSeconds: 300,
            previewOtp: '654321',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/api/auth/verify-otp')) {
        return new Response(
          JSON.stringify({
            ok: true,
            identifier: 'karthik@college.edu',
            verificationToken: 'otp-verified-token',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/api/auth/register')) {
        registeredAccount = true;
        return new Response(
          JSON.stringify({
            token: 'session-token-1',
            user: {
              identifier: 'karthik@college.edu',
              identifierType: 'email',
              createdAt: '2026-12-04T00:00:00.000Z',
            },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/api/auth/login')) {
        return new Response(
          JSON.stringify({
            token: 'session-token-2',
            user: {
              identifier: 'karthik@college.edu',
              identifierType: 'email',
              createdAt: '2026-12-04T00:00:00.000Z',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/api/route/generate')) {
        const body = JSON.parse(String(init?.body ?? '{}'));
        return new Response(
          JSON.stringify({
            topic: body.topic,
            overview: `Custom 7-step route for ${body.topic}.`,
            generatedAt: '2026-12-04T00:00:00.000Z',
            steps: [
              {
                id: 'step-1',
                stepNumber: 1,
                title: `Foundations of ${body.topic}`,
                estimatedTime: '1 week',
                description: 'Start calmly with core ideas.',
                nextActions: ['Read one short intro article.'],
                keyTerms: [{ term: 'Core Concept', explanation: 'The main building block.' }],
              },
              {
                id: 'step-2',
                stepNumber: 2,
                title: `Fieldwork in ${body.topic}`,
                estimatedTime: '1 week',
                description: 'Apply concepts gently.',
                nextActions: ['Reflect on one case study.'],
                keyTerms: [{ term: 'Field Note', explanation: 'Observation notes.' }],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/api/bot/chat')) {
        const callCount = fetchMock.mock.calls.filter(([u]) =>
          String(u).includes('/api/bot/chat')
        ).length;
        if (callCount === 1) {
          return new Response(
            JSON.stringify({ error: 'Temporary high demand. Please try again.' }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            reply: 'Great question! Start with a small marine survey notebook this week.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response('{}', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(<App />);

    // 1. Starts on MindPath Auth Screen (OTP -> Create Password)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'MindPath' })).toBeInTheDocument();
    });
    expect(screen.queryByText(/CareerOS/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/mobile number or email id/i), 'karthik@college.edu');
    await user.click(screen.getByRole('button', { name: /send otp/i }));

    await waitFor(() => {
      expect(screen.getByText('654321')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /fill code/i }));
    await user.click(screen.getByRole('button', { name: /^verify otp$/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/create your mindpath password/i)).toBeInTheDocument();
    });
    await user.type(screen.getByLabelText(/create your mindpath password/i), 'MindPath2027');
    await user.type(screen.getByLabelText(/confirm password/i), 'MindPath2027');
    await user.click(screen.getByRole('button', { name: /create password & enter mindpath/i }));

    // 2. Slide 1 Student Details (after auth)
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /let’s start with your student details/i })
      ).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/your name/i), 'Karthik');
    await user.type(screen.getByLabelText(/college or school name/i), 'Madras Christian College');
    await user.click(screen.getByRole('radio', { name: /undergraduate/i }));
    await user.click(screen.getByRole('button', { name: '2nd Year' }));
    await user.type(screen.getByLabelText(/stream, branch, or degree/i), 'B.Sc. Zoology');
    await user.click(screen.getByRole('button', { name: /next: career quiz/i }));

    // 3. Slide 2 Quiz -> enter student's interested topic directly
    await user.type(screen.getByLabelText(/already know your interest/i), 'Marine Conservation');
    await user.click(screen.getByRole('button', { name: /show route map/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Marine Conservation' })).toBeInTheDocument();
    });
    // Button says Ask Bot about this step (never Mentor)
    expect(screen.getByRole('button', { name: /ask bot about this step/i })).toBeInTheDocument();
    // Mark Step 1 complete -> 50%
    await user.click(screen.getByRole('button', { name: /mark step 1 .* complete/i }));
    await expectNoA11yViolations(container);

    // 4. Verify navigation order has Score right after Route Map and Bot at the end
    const navButtons = screen
      .getByRole('navigation', { name: 'Primary navigation' })
      .querySelectorAll('button');
    expect(Array.from(navButtons).map((b) => b.textContent)).toEqual([
      'Home',
      'Route Map',
      'Score',
      'Opportunities',
      'Bot',
    ]);

    // 5. Open Score section -> verifies % learned/completed + Bar / Donut / Trend graph modes
    await user.click(screen.getAllByRole('button', { name: 'Score' })[0]);
    expect(screen.getByRole('heading', { name: 'Marine Conservation Score' })).toBeInTheDocument();
    expect(screen.getAllByText('50%').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /donut chart/i }));
    expect(screen.getByRole('img', { name: /50% learned and completed/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /trend curve/i }));
    expect(screen.getByRole('img', { name: /cumulative learning progress trend/i })).toBeInTheDocument();
    await expectNoA11yViolations(container);

    // 6. Navigate to Home -> verify no bottom accessibility footer, Dark Screen & Font selectors work
    await user.click(screen.getAllByRole('button', { name: 'Home' })[0]);
    expect(screen.getByRole('heading', { name: 'Good morning, Karthik' })).toBeInTheDocument();
    expect(screen.queryByText(/Accessibility Options/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /dark screen/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    await user.click(screen.getByRole('button', { name: /outfit/i }));
    expect(document.documentElement.style.getPropertyValue('--app-font-body')).toContain('Outfit');
    await expectNoA11yViolations(container);

    // 7. Navigate to Opportunities -> passes axe check
    await user.click(screen.getAllByRole('button', { name: 'Opportunities' })[0]);
    expect(screen.getByRole('heading', { name: 'Opportunities Explorer' })).toBeInTheDocument();
    await expectNoA11yViolations(container);

    // 8. Navigate to Bot -> verify Voice message button + retry after 503 + context sent
    await user.click(screen.getAllByRole('button', { name: 'Bot' })[0]);
    expect(screen.getByRole('button', { name: /record voice message/i })).toBeInTheDocument();

    const input = screen.getByLabelText(/ask mindpath bot a question/i);
    await user.type(input, 'How do I start field surveys?');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/temporary high demand/i);
    });
    expect(input).toHaveValue('How do I start field surveys?');

    await user.click(screen.getByRole('button', { name: /send message/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Start with a small marine survey notebook this week\./i)
      ).toBeInTheDocument();
    });

    const botCall = fetchMock.mock.calls.filter(([u]) => String(u).includes('/api/bot/chat')).pop();
    expect(botCall?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer session-token-1',
    });
    const sentPayload = JSON.parse(String(botCall?.[1]?.body ?? '{}'));
    expect(sentPayload.context.college).toBe('Madras Christian College');
    await expectNoA11yViolations(container);

    // 9. Log out from Home -> verify returning Password-only Login works
    await user.click(screen.getAllByRole('button', { name: 'Home' })[0]);
    await user.click(screen.getByRole('button', { name: /log out/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    });
    await user.type(screen.getByLabelText(/mobile number or email id/i), 'karthik@college.edu');
    await user.type(screen.getByLabelText(/^password$/i), 'MindPath2027');
    const loginSubmitBtn = screen.getAllByRole('button', { name: /^login with password$/i })[1];
    await user.click(loginSubmitBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Good morning, Karthik' })).toBeInTheDocument();
    });
  });
});
