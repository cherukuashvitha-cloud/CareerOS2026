import type {
  DisplayPreferences,
  EducationLevel,
  FontPreference,
  LearningRoute,
  Opportunity,
  QuizAnswers,
  StudentProfile,
  SubjectDomain,
  SubjectScore,
} from '../types';

export const ASSETS = {
  logo: '/src/assets/images/mindpath_app_logo_1796379120289.jpg',
  mentorRobot: '/src/assets/images/mentor_robot_mascot_1796289226934.jpg',
  heroDesk: '/src/assets/images/career_journey_hero_1796289227094.jpg',
};

export interface FontOption {
  id: FontPreference;
  label: string;
  bodyFamily: string;
  displayFamily: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'default',
    label: 'DM Sans (Balanced)',
    bodyFamily: '"DM Sans", system-ui, sans-serif',
    displayFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: 'outfit',
    label: 'Outfit (Modern)',
    bodyFamily: '"Outfit", system-ui, sans-serif',
    displayFamily: '"Outfit", system-ui, sans-serif',
  },
  {
    id: 'manrope',
    label: 'Manrope (Crisp)',
    bodyFamily: '"Manrope", system-ui, sans-serif',
    displayFamily: '"Manrope", system-ui, sans-serif',
  },
  {
    id: 'lora',
    label: 'Lora (Classic Serif)',
    bodyFamily: '"Lora", Georgia, serif',
    displayFamily: '"Lora", Georgia, serif',
  },
  {
    id: 'mono',
    label: 'JetBrains Mono (Code)',
    bodyFamily: '"JetBrains Mono", ui-monospace, monospace',
    displayFamily: '"JetBrains Mono", ui-monospace, monospace',
  },
];

export const DEFAULT_DISPLAY_PREFS: DisplayPreferences = {
  theme: 'light',
  font: 'default',
};

export interface EducationStageOption {
  level: EducationLevel;
  shortDesc: string;
  gradeOrYearPresets: string[];
}

export const EDUCATION_STAGE_OPTIONS: EducationStageOption[] = [
  {
    level: 'School (Grades 8–12)',
    shortDesc: 'Middle, high school, or senior secondary student',
    gradeOrYearPresets: ['Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
  },
  {
    level: 'Undergraduate (Bachelor’s)',
    shortDesc: 'Pursuing a bachelor’s degree (B.A., B.Sc., B.Tech, B.Com, etc.)',
    gradeOrYearPresets: ['1st Year', '2nd Year', '3rd Year', '4th Year / Final Year'],
  },
  {
    level: 'Graduate',
    shortDesc: 'Completed bachelor’s degree and planning next steps',
    gradeOrYearPresets: ['Recent Graduate', 'Graduate (Job / Career Prep)', 'Bridge / Gap Year'],
  },
  {
    level: 'Postgraduate (Master’s)',
    shortDesc: 'Pursuing or enrolled in a Master’s or PG program',
    gradeOrYearPresets: ['1st Year Master’s', '2nd Year Master’s', 'PG Diploma'],
  },
  {
    level: 'Diploma / Vocational',
    shortDesc: 'Polytechnic, ITI, associate, or skill certificate program',
    gradeOrYearPresets: ['1st Year Diploma', '2nd Year Diploma', '3rd Year Diploma', 'Certificate Track'],
  },
  {
    level: 'PhD / Doctoral',
    shortDesc: 'Doctoral research or advanced academic track',
    gradeOrYearPresets: ['Early Research', 'Doctoral Candidate'],
  },
];

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Babu',
  college: '',
  educationLevel: '',
  gradeOrYear: '',
  course: '',
  selectedTopic: '',
  hasCompletedDetails: false,
  hasCompletedQuiz: false,
  quizAnswers: {
    q1: '',
    q2: '',
    q3: '',
    q4: '',
    q5: '',
    q6: '',
  },
  subjectScores: [],
};

export function formatEducationSummary(profile: Pick<StudentProfile, 'educationLevel' | 'gradeOrYear' | 'course'>): string {
  const parts = [
    profile.educationLevel.trim(),
    profile.gradeOrYear.trim(),
    profile.course.trim(),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : 'Student · Exploring options';
}

export interface QuizChoiceDef {
  label: string;
  weights: Partial<Record<SubjectDomain, number>>;
}

export interface QuizQuestionDef {
  id: keyof QuizAnswers;
  number: number;
  category: string;
  question: string;
  helper: string;
  choices: QuizChoiceDef[];
}

export const DOMAIN_TOPICS: Record<SubjectDomain, string> = {
  'Social Work & Community': 'Social Work & Community Development',
  'Technology & Software': 'Python Web Development',
  'Science & Healthcare': 'Public Health & Life Sciences',
  'Arts, Design & Media': 'UI/UX & Product Design',
  'Business, Law & Policy': 'Business & Social Entrepreneurship',
};

export const QUIZ_QUESTIONS: QuizQuestionDef[] = [
  {
    id: 'q1',
    number: 1,
    category: 'All Subjects · Interests',
    question: 'Which subjects or activities do you enjoy most?',
    helper: 'Pick the closest fit across social studies, science, arts, business, or tech—or write your own.',
    choices: [
      {
        label: 'Social studies, civics, psychology, or helping people in communities',
        weights: { 'Social Work & Community': 25, 'Business, Law & Policy': 8 },
      },
      {
        label: 'Coding, logic puzzles, mathematics, or building digital tools',
        weights: { 'Technology & Software': 25 },
      },
      {
        label: 'Biology, chemistry, medicine, or understanding how nature works',
        weights: { 'Science & Healthcare': 25 },
      },
      {
        label: 'Art, writing, design, storytelling, or visual communication',
        weights: { 'Arts, Design & Media': 25 },
      },
      {
        label: 'Economics, leadership, law, or organizing projects and teams',
        weights: { 'Business, Law & Policy': 25, 'Social Work & Community': 6 },
      },
      {
        label: "I'm not sure yet—help me explore.",
        weights: {},
      },
    ],
  },
  {
    id: 'q2',
    number: 2,
    category: 'Strengths',
    question: "What do you feel you're good at, or what do people often ask you for help with?",
    helper: 'Think about everyday moments when friends or classmates rely on you.',
    choices: [
      {
        label: 'Listening with empathy, supporting classmates, or solving conflicts calmly',
        weights: { 'Social Work & Community': 25 },
      },
      {
        label: 'Troubleshooting technical problems or breaking logic into clear steps',
        weights: { 'Technology & Software': 25 },
      },
      {
        label: 'Observing details carefully, running experiments, or researching health facts',
        weights: { 'Science & Healthcare': 25 },
      },
      {
        label: 'Making posters, slides, stories, or interfaces look clear and welcoming',
        weights: { 'Arts, Design & Media': 25 },
      },
      {
        label: 'Planning events, managing budgets, or guiding group decisions',
        weights: { 'Business, Law & Policy': 25 },
      },
      {
        label: "I'm not sure yet—help me explore.",
        weights: {},
      },
    ],
  },
  {
    id: 'q3',
    number: 3,
    category: 'Work Style',
    question: 'Which kind of work sounds most interesting to you?',
    helper: 'Imagine the kind of impact you would feel proud of at the end of a week.',
    choices: [
      {
        label: 'Working directly with people, NGOs, schools, or social welfare programs',
        weights: { 'Social Work & Community': 25 },
      },
      {
        label: 'Building websites, apps, or helpful software tools',
        weights: { 'Technology & Software': 25 },
      },
      {
        label: 'Improving healthcare, wellness, or scientific research',
        weights: { 'Science & Healthcare': 25 },
      },
      {
        label: 'Designing digital products, creative media, or educational experiences',
        weights: { 'Arts, Design & Media': 25 },
      },
      {
        label: 'Shaping public policy, social startups, or community organizations',
        weights: { 'Business, Law & Policy': 25, 'Social Work & Community': 10 },
      },
      {
        label: "I'm not sure yet—help me explore.",
        weights: {},
      },
    ],
  },
  {
    id: 'q4',
    number: 4,
    category: 'Social & Community Check-In',
    question:
      'A local neighborhood notices students are dropping out of after-school study programs. What is the strongest first step?',
    helper: 'This social-awareness question checks how you approach community challenges.',
    choices: [
      {
        label:
          'Talk directly with students and families to understand barriers, then co-create a safe community mentorship circle',
        weights: { 'Social Work & Community': 30 },
      },
      {
        label: 'Build a free mobile web portal with recorded lessons and homework reminders',
        weights: { 'Technology & Software': 25, 'Social Work & Community': 8 },
      },
      {
        label: 'Collect attendance and nutrition data to spot health or fatigue patterns',
        weights: { 'Science & Healthcare': 25, 'Social Work & Community': 8 },
      },
      {
        label: 'Design colorful bilingual posters and simple visual guides for parents',
        weights: { 'Arts, Design & Media': 25, 'Social Work & Community': 8 },
      },
      {
        label: 'Coordinate local school grants and partner with civic leaders to fund transport',
        weights: { 'Business, Law & Policy': 25, 'Social Work & Community': 12 },
      },
      {
        label: "I'm not sure yet—help me explore.",
        weights: {},
      },
    ],
  },
  {
    id: 'q5',
    number: 5,
    category: 'Science & Research Check-In',
    question:
      'A community clinic sees fewer people arriving for preventive check-ups this winter. How would you help investigate?',
    helper: 'Choose the approach that feels most natural to how you solve problems.',
    choices: [
      {
        label: 'Conduct friendly community outreach visits to learn about trust, language, or family hurdles',
        weights: { 'Social Work & Community': 25, 'Science & Healthcare': 10 },
      },
      {
        label: 'Analyze clinic visit numbers, weather, and public health factors to find root causes',
        weights: { 'Science & Healthcare': 30 },
      },
      {
        label: 'Set up an automated SMS appointment reminder tool and online booking form',
        weights: { 'Technology & Software': 25 },
      },
      {
        label: 'Redesign the clinic intake pamphlets so instructions are warm and easy to read',
        weights: { 'Arts, Design & Media': 25 },
      },
      {
        label: 'Review clinic hours and staffing schedules to improve service accessibility',
        weights: { 'Business, Law & Policy': 25 },
      },
      {
        label: "I'm not sure yet—help me explore.",
        weights: {},
      },
    ],
  },
  {
    id: 'q6',
    number: 6,
    category: 'Teamwork & Impact Check-In',
    question:
      'Your campus receives funding for a one-semester student wellbeing project. Which role would you naturally choose?',
    helper: 'Last question! Pick the role that excites you most.',
    choices: [
      {
        label: 'Community & Social Coordinator — connecting volunteers, peers, and local support groups',
        weights: { 'Social Work & Community': 30 },
      },
      {
        label: 'Technical Builder — creating the website, database, or digital tool for the project',
        weights: { 'Technology & Software': 25 },
      },
      {
        label: 'Health & Evidence Lead — measuring outcomes and ensuring wellbeing practices are sound',
        weights: { 'Science & Healthcare': 25 },
      },
      {
        label: 'Creative & Story Lead — crafting welcoming visuals, videos, and student guides',
        weights: { 'Arts, Design & Media': 25 },
      },
      {
        label: 'Strategy & Policy Lead — managing the budget, partnerships, and long-term sustainability',
        weights: { 'Business, Law & Policy': 25 },
      },
      {
        label: "I'm not sure yet—help me explore.",
        weights: {},
      },
    ],
  },
];

const CUSTOM_KEYWORD_WEIGHTS: Array<{ keywords: string[]; domain: SubjectDomain }> = [
  {
    keywords: [
      'social',
      'community',
      'ngo',
      'welfare',
      'volunteer',
      'counsel',
      'psychology',
      'sociology',
      'people',
      'help',
      'human',
      'society',
      'charity',
      'public',
      'teach',
      'education',
    ],
    domain: 'Social Work & Community',
  },
  {
    keywords: ['code', 'coding', 'python', 'software', 'web', 'app', 'computer', 'tech', 'program', 'ai', 'data'],
    domain: 'Technology & Software',
  },
  {
    keywords: ['bio', 'chem', 'health', 'medic', 'nurse', 'doctor', 'science', 'lab', 'environment', 'climate'],
    domain: 'Science & Healthcare',
  },
  {
    keywords: ['art', 'design', 'draw', 'ux', 'ui', 'music', 'write', 'media', 'film', 'story', 'creative'],
    domain: 'Arts, Design & Media',
  },
  {
    keywords: ['business', 'finance', 'econ', 'law', 'policy', 'startup', 'market', 'manage', 'leader'],
    domain: 'Business, Law & Policy',
  },
];

export function computeSubjectScores(answers: QuizAnswers): SubjectScore[] {
  const rawPoints: Record<SubjectDomain, number> = {
    'Social Work & Community': 0,
    'Technology & Software': 0,
    'Science & Healthcare': 0,
    'Arts, Design & Media': 0,
    'Business, Law & Policy': 0,
  };

  const maxPossible: Record<SubjectDomain, number> = {
    'Social Work & Community': 160,
    'Technology & Software': 150,
    'Science & Healthcare': 155,
    'Arts, Design & Media': 150,
    'Business, Law & Policy': 150,
  };

  QUIZ_QUESTIONS.forEach((q) => {
    const answer = (answers[q.id] || '').trim();
    if (!answer) return;

    const matchedChoice = q.choices.find((c) => c.label === answer);
    if (matchedChoice) {
      Object.entries(matchedChoice.weights).forEach(([domain, pts]) => {
        rawPoints[domain as SubjectDomain] += pts ?? 0;
      });
    } else {
      const lower = answer.toLowerCase();
      CUSTOM_KEYWORD_WEIGHTS.forEach(({ keywords, domain }) => {
        if (keywords.some((kw) => lower.includes(kw))) {
          rawPoints[domain] += 25;
        }
      });
    }
  });

  const domains = Object.keys(rawPoints) as SubjectDomain[];
  const totalEarned = domains.reduce((acc, d) => acc + rawPoints[d], 0);

  return domains
    .map((domain) => {
      const normalized =
        totalEarned === 0
          ? 20
          : Math.min(100, Math.round((rawPoints[domain] / maxPossible[domain]) * 100));
      return {
        domain,
        score: normalized,
        recommendedTopic: DOMAIN_TOPICS[domain],
      };
    })
    .sort((a, b) => b.score - a.score);
}

export const POPULAR_TOPICS = [
  'Social Work & Community Development',
  'Python Web Development',
  'Public Health & Life Sciences',
  'UI/UX & Product Design',
  'Business & Social Entrepreneurship',
  'Data Analytics & AI',
];

export const OTHER_EXPLORATION_TOPICS = [
  'Psychology & Counseling',
  'Environmental Science',
  'Law, Civics & Human Rights',
  'Journalism & Digital Media',
  'Biotechnology & Genetics',
  'Robotics & Embedded Systems',
  'Finance & Economics',
  'Teaching & Education Leadership',
  'Graphic Design & Illustration',
  'Healthcare & Nursing Care',
];

export const STARTER_ROUTES: Record<string, LearningRoute> = {
  'Social Work & Community Development': {
    topic: 'Social Work & Community Development',
    overview:
      'Build practical skills in community listening, social welfare systems, counseling basics, and grassroots program design so you can create real, lasting support for people.',
    generatedAt: '2026-12-01T00:00:00.000Z',
    steps: [
      {
        id: 'social-work-1',
        stepNumber: 1,
        title: 'Foundations of social work & human dignity',
        estimatedTime: '1 week',
        description:
          'Learn the core values of social work—active listening, empathy, confidentiality, and respecting every community’s voice before designing solutions.',
        nextActions: [
          'Read an introductory guide on ethical social work and community empowerment.',
          'Practice active listening in a conversation without interrupting or judging.',
          'Write down 3 social issues in your neighborhood or campus that matter to you.',
        ],
        keyTerms: [
          {
            term: 'Strengths-Based Approach',
            explanation:
              'Focusing on the abilities, resilience, and resources people already have rather than only looking at deficits.',
          },
          {
            term: 'Confidentiality',
            explanation:
              'Protecting the privacy and personal stories of the individuals and families you support.',
          },
        ],
      },
      {
        id: 'social-work-2',
        stepNumber: 2,
        title: 'Community needs assessment & field listening',
        estimatedTime: '1–2 weeks',
        description:
          'Understand how social workers gather honest insights from families, youth, and local leaders through respectful interviews and community mapping.',
        nextActions: [
          'Map 5 local community centers, clinics, or NGOs near your school or town.',
          'Draft 4 open, respectful interview questions about everyday community needs.',
          'Observe how local volunteers organize a food drive, tutoring club, or awareness camp.',
        ],
        keyTerms: [
          {
            term: 'Needs Assessment',
            explanation:
              'A structured process of asking and observing what a community truly needs before starting a program.',
          },
          {
            term: 'Stakeholder',
            explanation:
              'Anyone affected by or involved in a community effort—residents, teachers, families, and local helpers.',
          },
        ],
      },
      {
        id: 'social-work-3',
        stepNumber: 3,
        title: 'Social policy, rights & welfare systems',
        estimatedTime: '2 weeks',
        description:
          'Explore how public programs, education access, healthcare schemes, and legal protections work so you can guide people to real resources.',
        nextActions: [
          'List 3 local or national student, housing, or health support programs and how people apply.',
          'Summarize eligibility rules in plain, easy-to-share everyday language.',
          'Follow one public policy or civic update affecting young people in your region.',
        ],
        keyTerms: [
          {
            term: 'Social Safety Net',
            explanation:
              'Public programs and services that help families meet basic needs like food, healthcare, and schooling.',
          },
          {
            term: 'Advocacy',
            explanation:
              'Speaking up alongside communities to help improve unfair policies or unlock access to resources.',
          },
        ],
      },
      {
        id: 'social-work-4',
        stepNumber: 4,
        title: 'Counseling communication & crisis support basics',
        estimatedTime: '1–2 weeks',
        description:
          'Develop calm, trauma-informed communication habits and learn when and how to connect people safely with trained professionals.',
        nextActions: [
          'Learn the basics of psychological first aid and supportive non-judgmental phrasing.',
          'Create a trusted directory of campus counselors and local helpline numbers.',
          'Role-play a supportive peer check-in conversation with a classmate.',
        ],
        keyTerms: [
          {
            term: 'Trauma-Informed Care',
            explanation:
              'Supporting people with patience and safety while recognizing past hardships may shape how they respond.',
          },
          {
            term: 'Referral Network',
            explanation:
              'A trusted list of specialists—doctors, counselors, legal aid—whom you can connect people with.',
          },
        ],
      },
      {
        id: 'social-work-5',
        stepNumber: 5,
        title: 'Designing & coordinating a community program',
        estimatedTime: '2 weeks',
        description:
          'Plan a small, realistic social initiative—like a peer tutoring circle, literacy workshop, or senior tech-help day—from goals to volunteer roles.',
        nextActions: [
          'Define one clear, achievable goal for a 4-week campus or neighborhood initiative.',
          'Break tasks into volunteer schedules, safe spaces, and simple materials.',
          'Set up a lightweight feedback check-in to learn what participants found helpful.',
        ],
        keyTerms: [
          {
            term: 'Program Logic Model',
            explanation:
              'A simple map showing what resources you put in, what activities you run, and what positive change results.',
          },
          {
            term: 'Impact Evaluation',
            explanation:
              'Checking honestly whether a community program actually helped people in the way you hoped.',
          },
        ],
      },
      {
        id: 'social-work-6',
        stepNumber: 6,
        title: 'Field volunteering & NGO collaboration',
        estimatedTime: '2–3 weeks',
        description:
          'Gain hands-on experience by joining an established local non-profit, campus service club, or civic fellowship alongside experienced mentors.',
        nextActions: [
          'Reach out to 2 local NGOs or campus community chapters to volunteer for 2 hours a week.',
          'Keep a reflection journal noting what surprised you and what skills you used.',
          'Ask a coordinator for gentle feedback on your communication and teamwork.',
        ],
        keyTerms: [
          {
            term: 'Fieldwork',
            explanation:
              'Real-world supervised practice in communities, schools, clinics, or social organizations.',
          },
          {
            term: 'NGO (Non-Governmental Organization)',
            explanation:
              'A non-profit group working independently of government to serve social, health, or educational causes.',
          },
        ],
      },
      {
        id: 'social-work-7',
        stepNumber: 7,
        title: 'Lead & document a community impact portfolio',
        estimatedTime: '2 weeks',
        description:
          'Bring your fieldwork, policy research, and community project together into a thoughtful story you can share for social work internships, fellowships, or degrees.',
        nextActions: [
          'Write a clear 1-page summary of the community project or volunteering you supported.',
          'Include respectful, anonymized reflections on what changed and what you learned.',
          'Apply to a social impact ideathon, community fellowship, or summer NGO internship.',
        ],
        keyTerms: [
          {
            term: 'Impact Report',
            explanation:
              'A clear summary showing who participated, what support was offered, and lessons learned.',
          },
          {
            term: 'Ethical Storytelling',
            explanation:
              'Sharing community impact stories respectfully without exploiting personal hardships.',
          },
        ],
      },
    ],
  },
  'Python Web Development': {
    topic: 'Python Web Development',
    overview:
      'Learn how websites and web apps work from the ground up—starting with Python basics and finishing with a live project you can proudly share.',
    generatedAt: '2026-12-01T00:00:00.000Z',
    steps: [
      {
        id: 'python-web-1',
        stepNumber: 1,
        title: 'Python fundamentals',
        estimatedTime: '1–2 weeks',
        description:
          'Get comfortable writing clean Python code using variables, loops, functions, and lists. This gives you the core building blocks used in every backend app.',
        nextActions: [
          'Practice writing 5 tiny scripts (like a tip calculator or study timer).',
          'Learn how functions take inputs and return values cleanly.',
          'Try storing simple data in Python dictionaries and lists.',
        ],
        keyTerms: [
          {
            term: 'Function',
            explanation: 'A reusable block of code that performs one clear task whenever you call it.',
          },
          {
            term: 'Dictionary',
            explanation: 'A Python structure that stores data in labeled pairs, like name: "Babu".',
          },
        ],
      },
      {
        id: 'python-web-2',
        stepNumber: 2,
        title: 'HTML and CSS',
        estimatedTime: '1 week',
        description:
          'Understand how web pages are structured with HTML and styled with CSS so your future Python apps have clear, readable interfaces.',
        nextActions: [
          'Build a clean one-page personal study bio using semantic HTML.',
          'Style spacing, typography, and colors using Flexbox or Grid.',
          'Test how your page looks on both desktop and mobile screens.',
        ],
        keyTerms: [
          {
            term: 'Semantic HTML',
            explanation: 'Using meaningful tags like <header>, <main>, and <button> so browsers and screen readers understand your page.',
          },
          {
            term: 'Responsive Layout',
            explanation: 'Design rules that smoothly adapt your page across phones, tablets, and laptops.',
          },
        ],
      },
      {
        id: 'python-web-3',
        stepNumber: 3,
        title: 'JavaScript basics',
        estimatedTime: '1–2 weeks',
        description:
          'Add simple interactivity in the browser—like responding to button clicks, validating forms, and fetching updates without reloading the page.',
        nextActions: [
          'Write a small script that updates page text when a button is clicked.',
          'Practice using fetch() to load sample JSON data from an endpoint.',
          'Learn how browser developer tools help inspect errors calmly.',
        ],
        keyTerms: [
          {
            term: 'DOM (Document Object Model)',
            explanation: 'The live tree of page elements that JavaScript can read and update.',
          },
          {
            term: 'JSON',
            explanation: 'A lightweight text format for sending structured data between server and browser.',
          },
        ],
      },
      {
        id: 'python-web-4',
        stepNumber: 4,
        title: 'Web frameworks and APIs',
        estimatedTime: '2 weeks',
        description:
          'Use a Python framework like Flask or FastAPI to handle URLs, process user requests, and return web pages or JSON responses.',
        nextActions: [
          'Create a starter FastAPI or Flask server with two simple routes.',
          'Build a form endpoint that accepts student notes and returns confirmation.',
          'Test your API routes using a browser or a lightweight REST client.',
        ],
        keyTerms: [
          {
            term: 'API Endpoint',
            explanation: 'A specific web address on your server where the frontend can send or request data.',
          },
          {
            term: 'HTTP Method (GET / POST)',
            explanation: 'GET asks the server to read data; POST sends new data to be saved or processed.',
          },
        ],
      },
      {
        id: 'python-web-5',
        stepNumber: 5,
        title: 'Databases',
        estimatedTime: '1–2 weeks',
        description:
          'Save information permanently so user profiles, tasks, or study notes stay intact even after refreshing or restarting the server.',
        nextActions: [
          'Start with SQLite locally to create your first two connected tables.',
          'Practice inserting, reading, updating, and deleting rows safely.',
          'Connect your Python web routes to read live records from the database.',
        ],
        keyTerms: [
          {
            term: 'Primary Key',
            explanation: 'A unique ID assigned to each row in a table so records never get mixed up.',
          },
          {
            term: 'SQL Query',
            explanation: 'A structured instruction used to ask a database to find, add, or update records.',
          },
        ],
      },
      {
        id: 'python-web-6',
        stepNumber: 6,
        title: 'Deployment',
        estimatedTime: '1 week',
        description:
          'Put your project online safely with environment variables and clean configuration so classmates, mentors, or recruiters can actually try it.',
        nextActions: [
          'Push your project cleanly to GitHub with a clear README guide.',
          'Move secret settings out of code into environment variables.',
          'Deploy your app to a student-friendly hosting platform and test the live URL.',
        ],
        keyTerms: [
          {
            term: 'Environment Variable',
            explanation: 'A configuration value (like an API key) stored outside your source code for safety.',
          },
          {
            term: 'Production Build',
            explanation: 'The optimized version of your app prepared for real visitors on the web.',
          },
        ],
      },
      {
        id: 'python-web-7',
        stepNumber: 7,
        title: 'Build and showcase a project',
        estimatedTime: '2 weeks',
        description:
          'Combine everything you learned into one meaningful project—like a student habit tracker or study resource hub—and explain how you built it.',
        nextActions: [
          'Pick one small real-world student problem and sketch 3 screens on paper.',
          'Build the core feature end-to-end before polishing extra details.',
          'Write a short case study summarizing what you learned and share your live link.',
        ],
        keyTerms: [
          {
            term: 'MVP (Minimum Viable Product)',
            explanation: 'The simplest working version of your idea that solves the main problem cleanly.',
          },
          {
            term: 'Portfolio Case Study',
            explanation: 'A short walkthrough showing the problem, your approach, and screenshots or a live demo.',
          },
        ],
      },
    ],
  },
  'UI/UX & Product Design': {
    topic: 'UI/UX & Product Design',
    overview:
      'Learn how to understand real people, sketch clear interfaces, build interactive prototypes, and turn everyday friction into calm digital products.',
    generatedAt: '2026-12-01T00:00:00.000Z',
    steps: [
      {
        id: 'ux-1',
        stepNumber: 1,
        title: 'Design thinking & user empathy',
        estimatedTime: '1 week',
        description:
          'Practice observing how people actually use apps and spotting where they feel confused or stuck before jumping into visuals.',
        nextActions: [
          'Interview 2 classmates about a campus or study app they find frustrating.',
          'Write down 3 clear user problems without proposing solutions yet.',
          'Map a simple step-by-step user journey on paper.',
        ],
        keyTerms: [
          {
            term: 'User Pain Point',
            explanation: 'A specific moment where someone gets confused, slowed down, or annoyed using a product.',
          },
          {
            term: 'User Journey',
            explanation: 'The complete sequence of steps someone takes to finish a goal in an app.',
          },
        ],
      },
      {
        id: 'ux-2',
        stepNumber: 2,
        title: 'Information architecture & wireframing',
        estimatedTime: '1 week',
        description:
          'Organize screens and navigation logically using quick black-and-white sketches so layout comes before decoration.',
        nextActions: [
          'Sketch 4 screens of a student planner using boxes and labels only.',
          'Label every button with plain, predictable action words.',
          'Ask a friend to point where they would tap first on your paper sketch.',
        ],
        keyTerms: [
          {
            term: 'Wireframe',
            explanation: 'A low-detail blueprint of a screen showing structure and layout without colors or images.',
          },
          {
            term: 'Information Architecture',
            explanation: 'How menus, sections, and content are grouped so people find what they need quickly.',
          },
        ],
      },
      {
        id: 'ux-3',
        stepNumber: 3,
        title: 'Typography, spacing, and visual hierarchy',
        estimatedTime: '1–2 weeks',
        description:
          'Guide attention naturally using readable font sizes, generous breathing room, and high-contrast color combinations.',
        nextActions: [
          'Study 2 calm, readable websites and measure their heading-to-body ratio.',
          'Check contrast ratios to make sure every label stays easy to read.',
          'Redesign one cluttered screen by removing unnecessary boxes and adding spacing.',
        ],
        keyTerms: [
          {
            term: 'Visual Hierarchy',
            explanation: 'Arranging size, weight, and spacing so the reader knows what to look at first, second, and third.',
          },
          {
            term: 'Contrast Ratio',
            explanation: 'A score measuring how clearly text stands out against its background color.',
          },
        ],
      },
      {
        id: 'ux-4',
        stepNumber: 4,
        title: 'Component systems in Figma',
        estimatedTime: '2 weeks',
        description:
          'Build reusable buttons, cards, and navigation bars in Figma using auto-layout and consistent spacing tokens.',
        nextActions: [
          'Create a starter style sheet with 2 fonts and a 3-tier color palette.',
          'Build reusable button states (default, hover, disabled) as components.',
          'Practice responsive auto-layout frames for mobile and desktop widths.',
        ],
        keyTerms: [
          {
            term: 'Design Component',
            explanation: 'A master UI building block you can reuse across many screens and update in one place.',
          },
          {
            term: 'Auto Layout',
            explanation: 'A layout rule that automatically adjusts padding and spacing as text grows or shrinks.',
          },
        ],
      },
      {
        id: 'ux-5',
        stepNumber: 5,
        title: 'Interactive prototyping',
        estimatedTime: '1 week',
        description:
          'Link your screens into a clickable flow so others can experience transitions, error states, and real tasks.',
        nextActions: [
          'Connect a 5-screen onboarding flow from start to completion.',
          'Design empty and error states—not just the happy path.',
          'Test your clickable prototype on your phone screen.',
        ],
        keyTerms: [
          {
            term: 'Clickable Prototype',
            explanation: 'An interactive mockup that simulates how screens respond when a user taps buttons.',
          },
          {
            term: 'Edge Case',
            explanation: 'An uncommon situation—like no search results or slow Wi-Fi—that good design still handles gently.',
          },
        ],
      },
      {
        id: 'ux-6',
        stepNumber: 6,
        title: 'Usability testing & iteration',
        estimatedTime: '1 week',
        description:
          'Watch real users try your prototype without coaching them, spot friction calmly, and refine your design.',
        nextActions: [
          'Run 3 short 10-minute test sessions with peers.',
          'Note every hesitation without defending the design.',
          'Make 2 concrete improvements based on what you observed.',
        ],
        keyTerms: [
          {
            term: 'Usability Test',
            explanation: 'Asking real people to complete tasks in your prototype while you observe what works or confuses them.',
          },
          {
            term: 'Iteration',
            explanation: 'Improving a design step-by-step after testing and gathering feedback.',
          },
        ],
      },
      {
        id: 'ux-7',
        stepNumber: 7,
        title: 'Craft a UX case study & portfolio',
        estimatedTime: '2 weeks',
        description:
          'Tell the story of one complete design project—the problem, early sketches, user feedback, and final solution.',
        nextActions: [
          'Document your process with before-and-after screen comparisons.',
          'Explain why you made key layout or accessibility decisions.',
          'Share your case study with a mentor or design community for gentle critique.',
        ],
        keyTerms: [
          {
            term: 'Case Study',
            explanation: 'A clear narrative explaining how you discovered a problem and designed a thoughtful solution.',
          },
          {
            term: 'Accessibility (a11y)',
            explanation: 'Designing products so people with visual, motor, or cognitive differences can use them comfortably.',
          },
        ],
      },
    ],
  },
};

export const OPPORTUNITIES_CATALOG: Opportunity[] = [
  {
    id: 'opp-social-1',
    title: 'Youth Social Impact & Community Fellowship 2027',
    organizer: 'Global Civic Fellows & NGO Coalition',
    type: 'Internship',
    topicTags: ['Social Work & Community Development', 'Business & Social Entrepreneurship', 'Public Health & Life Sciences'],
    location: 'Hybrid · Regional Community Hubs & Online',
    locationMode: 'Hybrid',
    deadlineISO: '2027-01-25',
    eventDateLabel: 'Spring–Summer 2027 (10 weeks)',
    description:
      'Hands-on field mentorship placing students with grassroots education, youth counseling, and neighborhood support organizations.',
    eligibility: 'Open to undergraduate and high-school seniors passionate about social work.',
    applyUrl: 'https://www.unv.org/',
  },
  {
    id: 'opp-social-2',
    title: 'Civic Tech & Student Wellbeing Ideathon',
    organizer: 'Open Campus Design Collective',
    type: 'Ideathon',
    topicTags: [
      'Social Work & Community Development',
      'UI/UX & Product Design',
      'Business & Social Entrepreneurship',
      'Python Web Development',
    ],
    location: 'Hybrid · Bengaluru & Online',
    locationMode: 'Hybrid',
    deadlineISO: '2026-12-28',
    eventDateLabel: 'Jan 9, 2027',
    description:
      'No code required—pitch community support ideas, outreach plans, and research insights that make student wellbeing and advising easier to access.',
    eligibility: 'Teams of 1–4 students across social sciences, humanities, design, or tech.',
    applyUrl: 'https://devpost.com/hackathons',
  },
  {
    id: 'opp-1',
    title: 'Winter Campus Buildathon 2027',
    organizer: 'Major League Hacking & University Network',
    type: 'Hackathon',
    topicTags: ['Python Web Development', 'Data Analytics & AI', 'UI/UX & Product Design'],
    location: 'Remote / Online',
    locationMode: 'Remote / Online',
    deadlineISO: '2027-01-18',
    eventDateLabel: 'Jan 22–24, 2027',
    description:
      'A beginner-friendly 48-hour student hackathon focused on building practical campus tools, study helpers, and community web apps with mentor office hours.',
    eligibility: 'Open to high school, undergraduate, and graduate students globally.',
    applyUrl: 'https://mlh.io/seasons/2027/events',
  },
  {
    id: 'opp-3',
    title: 'Python & Backend Engineering Student Fellowship',
    organizer: 'Open Source Learning Alliance',
    type: 'Internship',
    topicTags: ['Python Web Development', 'Data Analytics & AI'],
    location: 'Remote / Online',
    locationMode: 'Remote / Online',
    deadlineISO: '2027-02-15',
    eventDateLabel: 'May–Aug 2027 (12 weeks)',
    description:
      'Paid summer mentorship internship pairing students with open-source maintainers to build APIs, test suites, and documentation.',
    eligibility: 'Students aged 18+ with foundational Python or web project experience.',
    applyUrl: 'https://summerofcode.withgoogle.com/',
  },
  {
    id: 'opp-4',
    title: 'Spring Public Health & Community Data Challenge',
    organizer: 'Student Data & Health Guild',
    type: 'Hackathon',
    topicTags: ['Public Health & Life Sciences', 'Data Analytics & AI', 'Social Work & Community Development'],
    location: 'Remote / Online',
    locationMode: 'Remote / Online',
    deadlineISO: '2027-02-05',
    eventDateLabel: 'Feb 12–14, 2027',
    description:
      'Analyze public education, health access, and transit datasets to uncover actionable insights for local communities.',
    eligibility: 'First-time and intermediate student participants from all majors welcome.',
    applyUrl: 'https://www.kaggle.com/competitions',
  },
  {
    id: 'opp-5',
    title: 'Product Design & Accessibility Workshop Series',
    organizer: 'Figma Education Community',
    type: 'Event & Program',
    topicTags: ['UI/UX & Product Design', 'Business & Social Entrepreneurship'],
    location: 'Remote / Online',
    locationMode: 'Remote / Online',
    deadlineISO: '2026-12-20',
    eventDateLabel: 'Dec 22, 2026',
    description:
      'Live guided workshop covering clean typography, color contrast, prototyping basics, and portfolio storytelling for students.',
    eligibility: 'Free for all students with a school or personal email.',
    applyUrl: 'https://www.figma.com/education/',
  },
  {
    id: 'opp-7',
    title: 'Green Campus & Social Action Ideathon',
    organizer: 'Global Youth Innovation Hub',
    type: 'Ideathon',
    topicTags: [
      'Social Work & Community Development',
      'Business & Social Entrepreneurship',
      'Public Health & Life Sciences',
      'UI/UX & Product Design',
    ],
    location: 'In-Person · Regional University Hubs',
    locationMode: 'In-Person',
    deadlineISO: '2027-01-30',
    eventDateLabel: 'Feb 20, 2027',
    description:
      'Collaborate in multidisciplinary teams to propose practical campus equity, community mutual-aid, and sustainability initiatives.',
    eligibility: 'Open to all university and high-school students.',
    applyUrl: 'https://www.unep.org/youth',
  },
  {
    id: 'opp-8',
    title: 'Community Mental Health & Peer Support Seminar',
    organizer: 'Campus Care & Social Policy Network',
    type: 'Event & Program',
    topicTags: ['Social Work & Community Development', 'Public Health & Life Sciences'],
    location: 'Remote / Online',
    locationMode: 'Remote / Online',
    deadlineISO: '2027-01-12',
    eventDateLabel: 'Jan 25 – Feb 8, 2027',
    description:
      'Two-week guided evening seminar teaching active listening, campus peer advocacy, and ethical community outreach.',
    eligibility: 'Students curious about social work, psychology, public health, or community care.',
    applyUrl: 'https://www.who.int/initiatives/youth',
  },
];

export function getDaysUntil(deadlineISO: string): number {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(deadlineISO + 'T23:59:59').getTime();
  return Math.ceil((target - startOfToday) / (1000 * 60 * 60 * 24));
}

export function formatDeadlineLabel(deadlineISO: string): string {
  const parsed = new Date(deadlineISO + 'T00:00:00');
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isTopicRelevant(opp: Opportunity, selectedTopic: string): boolean {
  const normalized = selectedTopic.trim().toLowerCase();
  if (!normalized) return false;
  return opp.topicTags.some((tag) => {
    const t = tag.toLowerCase();
    return (
      t === normalized ||
      t.includes(normalized) ||
      normalized.includes(t) ||
      (normalized.includes('social') && t.includes('social')) ||
      (normalized.includes('community') && t.includes('community')) ||
      (normalized.includes('health') && t.includes('health')) ||
      (normalized.includes('science') && t.includes('science')) ||
      (normalized.includes('python') && t.includes('python')) ||
      (normalized.includes('web') && t.includes('web')) ||
      (normalized.includes('design') && t.includes('design')) ||
      (normalized.includes('ux') && t.includes('ux')) ||
      (normalized.includes('data') && t.includes('data')) ||
      (normalized.includes('business') && t.includes('business'))
    );
  });
}
