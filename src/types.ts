// Domain TypeScript Definitions for ExamVerse

export type QuestionType =
  | 'mcq'          // Multiple Choice
  | 'msq'          // Multiple Select
  | 'tf'           // True/False
  | 'fib'          // Fill in the Blank
  | 'match'        // Match the Following
  | 'ordering'     // Ordering/Sorting
  | 'short'        // Short Answer
  | 'long'         // Long Answer
  | 'coding'       // Coding Question
  | 'numerical'    // Numerical/Integer type
  | 'case_study';  // Case Study Scenario

export type BloomLevel =
  | 'remembering'
  | 'understanding'
  | 'applying'
  | 'analyzing'
  | 'evaluating'
  | 'creating';

export interface AnswerExplanation {
  steps: string[];
  whyCorrect: string;
  whyIncorrect: { [option: string]: string };
  concepts: string[];
  tips: string[];
  memoryTricks: string[];
  formulas: string[];
  externalReferences: string[];
  similarQuestionsIds: string[];
}

export interface Question {
  id: string;
  type: QuestionType;
  questionText: string;
  options?: string[]; // Used for mcq, msq
  matchLeft?: string[]; // Used for match the following
  matchRight?: string[]; // Used for match the following
  correctAnswer: any; // string, string[], or left-to-right mapping
  explanation: AnswerExplanation;
  hints: string[];
  tags: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  solvingTimeEstimateSeconds: number;
  marks: number;
  bloomTaxonomy: BloomLevel;
}

export interface UserProfile {
  id: string;
  username: string;
  xp: number;
  coins: number;
  level: number;
  streak: number;
  badges: Badge[];
  lastActiveAt: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // lucide icon name
  unlockedAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  billingCycle: 'monthly' | 'yearly' | 'free';
  features: string[];
}

export interface Subscription {
  id: string;
  userId: string;
  planId: string;
  status: 'active' | 'trialing' | 'canceled' | 'past_due';
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
}

export interface Organization {
  id: string;
  name: string;
  ownerId: string;
  planType: string;
  maxUsers: number;
  createdAt: string;
}

export interface OrganizationMember {
  id: string;
  orgId: string;
  userId: string;
  role: 'admin' | 'faculty' | 'student';
  username?: string;
  xp?: number;
}

export interface StudyPlan {
  id: string;
  userId: string;
  title: string;
  goal: string;
  startDate: string;
  endDate: string;
  tasks: StudyTask[];
  roadmap: RoadmapStep[];
}

export interface StudyTask {
  id: string;
  name: string;
  completed: boolean;
  date: string;
}

export interface RoadmapStep {
  id: string;
  title: string;
  status: 'locked' | 'unlocked' | 'completed';
  type: 'concept' | 'quiz' | 'mock' | 'revision';
}

export interface StudyNote {
  id: string;
  userId: string;
  title: string;
  content: string;
  summary: string;
  formulas: string[];
  mindMap: any;
}

export interface Flashcard {
  id: string;
  userId: string;
  question: string;
  answer: string;
  topic: string;
  nextReview: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  isFavorite: boolean;
}

export interface QuizRoom {
  id: string;
  roomCode: string;
  hostId: string;
  status: 'lobby' | 'active' | 'completed';
  quizData: {
    title: string;
    questions: Question[];
  };
  players: {
    id: string;
    username: string;
    score: number;
    streak: number;
    powerUp?: string;
    isActive: boolean;
  }[];
}

export interface BattleResult {
  id: string;
  roomId: string;
  userId: string;
  score: number;
  rank: number;
  correctAnswers: number;
  totalQuestions: number;
  xpGained: number;
  streakBonus: number;
  createdAt: string;
}

export interface ProctoringViolation {
  timestamp: string;
  type: 'tab_switch' | 'multiple_persons' | 'no_person' | 'phone_detected' | 'gaze_away';
  description: string;
}
