export type AppSection = 'home' | 'route' | 'opportunities' | 'mentor';

export type SubjectDomain =
  | 'Social Work & Community'
  | 'Technology & Software'
  | 'Science & Healthcare'
  | 'Arts, Design & Media'
  | 'Business, Law & Policy';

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
  course: string;
  selectedTopic: string;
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
}
