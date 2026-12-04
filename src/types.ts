export type AppSection = 'home' | 'route' | 'score' | 'opportunities' | 'bot';

export type SubjectDomain =
  | 'Social Work & Community'
  | 'Technology & Software'
  | 'Science & Healthcare'
  | 'Arts, Design & Media'
  | 'Business, Law & Policy';

export type EducationLevel =
  | 'School (Grades 8–12)'
  | 'Undergraduate (Bachelor’s)'
  | 'Graduate'
  | 'Postgraduate (Master’s)'
  | 'Diploma / Vocational'
  | 'PhD / Doctoral';

export type ThemeMode = 'light' | 'dark';

export type FontPreference = 'default' | 'outfit' | 'manrope' | 'lora' | 'mono';

export interface DisplayPreferences {
  theme: ThemeMode;
  font: FontPreference;
}

export interface AuthUser {
  identifier: string;
  identifierType: 'email' | 'mobile';
  createdAt: string;
}

export interface QuizAnswers {
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  q5: string;
  q6: string;
}

export interface SubjectScore {
  domain: SubjectDomain;
  score: number; // 0 to 100
  recommendedTopic: string;
}

export interface CareerSuggestion {
  topic: string;
  domain: string;
  scoreNote: string;
  whyItFits: string;
  starterFocus: string;
}

export interface StudentProfile {
  name: string;
  college: string;
  educationLevel: string;
  gradeOrYear: string;
  course: string;
  selectedTopic: string;
  hasCompletedDetails: boolean;
  hasCompletedQuiz: boolean;
  quizAnswers: QuizAnswers;
  subjectScores: SubjectScore[];
}

export interface RouteTerm {
  term: string;
  explanation: string;
}

export interface RouteStep {
  id: string;
  stepNumber: number;
  title: string;
  estimatedTime: string;
  description: string;
  nextActions: string[];
  keyTerms: RouteTerm[];
}

export interface LearningRoute {
  topic: string;
  overview: string;
  steps: RouteStep[];
  generatedAt: string;
}

export type OpportunityType = 'Hackathon' | 'Ideathon' | 'Internship' | 'Event & Program';

export type LocationMode = 'Remote / Online' | 'Hybrid' | 'In-Person';

export interface Opportunity {
  id: string;
  title: string;
  organizer: string;
  type: OpportunityType;
  topicTags: string[];
  location: string;
  locationMode: LocationMode;
  deadlineISO: string;
  eventDateLabel: string;
  description: string;
  eligibility: string;
  applyUrl: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  isVoice?: boolean;
  durationSec?: number;
}
