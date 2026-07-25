import { createClient } from '@supabase/supabase-js';
import { MOCK_QUESTIONS } from '../services/mockData';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = supabaseUrl !== '' && supabaseAnonKey !== '';

// Safe initialization of Supabase. If missing, export a dummy object so the app doesn't crash.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : (null as any);

// Local state fallback system to keep the app fully functional and interactive offline/locally
class LocalDatabase {
  private getStorageItem<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(`examverse_${key}`);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  private setStorageItem<T>(key: string, value: T): void {
    try {
      localStorage.setItem(`examverse_${key}`, JSON.stringify(value));
    } catch (e) {
      console.error('Error writing to localStorage', e);
    }
  }

  // Auth State
  getUser() {
    const defaultUser = {
      id: 'mock-user-123',
      username: 'ExamMaster',
      email: 'student@examverse.com',
      role: 'student',
      xp: 450,
      coins: 120,
      level: 4,
      streak: 5,
      badges: [
        {
          id: 'badge-1',
          name: 'First Blood',
          description: 'Completed your first AI Quiz',
          icon: 'Award',
          unlockedAt: new Date().toISOString(),
        },
        {
          id: 'badge-2',
          name: 'Streak King',
          description: 'Maintained a 5-day quiz streak',
          icon: 'Flame',
          unlockedAt: new Date().toISOString(),
        },
      ],
      lastActiveAt: new Date().toISOString(),
    };
    const user = this.getStorageItem('user_profile', defaultUser);
    if (!user.role) {
      user.role = user.username === 'admin' || user.email === 'admin@examverse.com' ? 'admin' : 'student';
    }
    return user;
  }

  // Questions Bank
  getQuestions() {
    return this.getStorageItem<any[]>('custom_questions_bank', MOCK_QUESTIONS);
  }

  saveQuestion(question: any) {
    const questions = this.getQuestions();
    const existingIndex = questions.findIndex((q: any) => q.id === question.id);
    if (existingIndex > -1) {
      questions[existingIndex] = { ...questions[existingIndex], ...question };
    } else {
      questions.unshift(question);
    }
    this.setStorageItem('custom_questions_bank', questions);
  }

  deleteQuestion(questionId: string) {
    const questions = this.getQuestions();
    const filtered = questions.filter((q: any) => q.id !== questionId);
    this.setStorageItem('custom_questions_bank', filtered);
  }

  resetQuestions() {
    localStorage.removeItem('examverse_custom_questions_bank');
  }

  saveUser(profile: any) {
    this.setStorageItem('user_profile', profile);
  }

  logout() {
    localStorage.removeItem('examverse_user_profile');
  }

  getAllUserProfiles() {
    return [
      { id: '1', username: 'admin', email: 'admin@examverse.com', level: 5, xp: 900, coins: 500, lastActiveAt: new Date().toISOString() },
      { id: '2', username: 'police_aspirant', email: 'police_aspirant@examverse.com', level: 2, xp: 200, coins: 150, lastActiveAt: new Date().toISOString() },
      { id: '3', username: 'ias_aspirant', email: 'ias_aspirant@examverse.com', level: 3, xp: 350, coins: 250, lastActiveAt: new Date().toISOString() },
      { id: '4', username: 'aptitude_master', email: 'aptitude_master@examverse.com', level: 4, xp: 500, coins: 300, lastActiveAt: new Date().toISOString() },
      { id: '5', username: 'gk_scholar', email: 'gk_scholar@examverse.com', level: 2, xp: 120, coins: 80, lastActiveAt: new Date().toISOString() },
      { id: '6', username: 'verbal_expert', email: 'verbal_expert@examverse.com', level: 2, xp: 180, coins: 120, lastActiveAt: new Date().toISOString() },
      { id: '7', username: 'police_cadet', email: 'police_cadet@examverse.com', level: 1, xp: 50, coins: 30, lastActiveAt: new Date().toISOString() },
      { id: '8', username: 'ias_candidate', email: 'ias_candidate@examverse.com', level: 2, xp: 150, coins: 100, lastActiveAt: new Date().toISOString() },
      { id: '9', username: 'math_genius', email: 'math_genius@examverse.com', level: 3, xp: 400, coins: 220, lastActiveAt: new Date().toISOString() },
      { id: '10', username: 'gk_champion', email: 'gk_champion@examverse.com', level: 2, xp: 220, coins: 140, lastActiveAt: new Date().toISOString() },
      { id: '11', username: 'english_scholar', email: 'english_scholar@examverse.com', level: 2, xp: 190, coins: 110, lastActiveAt: new Date().toISOString() }
    ];
  }

  getAssignedTests() {
    return this.getStorageItem<any[]>('assigned_tests', [
      { id: 't-1', title: 'Police Mock Examination 2026', topic: 'Police Exam', difficulty: 'medium', assignedTo: 'police_aspirant', assignedBy: 'admin', status: 'pending', createdAt: new Date().toISOString() },
      { id: 't-2', title: 'IAS Constitutional Article Quiz', topic: 'IAS Exam', difficulty: 'hard', assignedTo: 'ias_aspirant', assignedBy: 'admin', status: 'completed', score: 90, createdAt: new Date().toISOString() }
    ]);
  }

  assignTest(test: any) {
    const tests = this.getAssignedTests();
    tests.unshift(test);
    this.setStorageItem('assigned_tests', tests);
  }

  completeAssignedTest(testId: string) {
    const tests = this.getAssignedTests();
    const updated = tests.map((t: any) => t.id === testId ? { ...t, status: 'completed' } : t);
    this.setStorageItem('assigned_tests', updated);
  }

  // Quizzes Created
  getCustomQuizzes() {
    return this.getStorageItem<any[]>('custom_quizzes', []);
  }

  saveCustomQuiz(quiz: any) {
    const quizzes = this.getCustomQuizzes();
    quizzes.unshift(quiz);
    this.setStorageItem('custom_quizzes', quizzes);
  }

  // Flashcards
  getFlashcards() {
    const defaultCards = [
      {
        id: 'fc-1',
        userId: 'mock-user-123',
        question: 'What is the runtime complexity of binary search?',
        answer: 'O(log n), because it divides the search space in half at each step.',
        topic: 'Computer Science',
        nextReview: new Date().toISOString(),
        intervalDays: 1,
        easeFactor: 2.5,
        repetitions: 0,
        isFavorite: true,
      },
      {
        id: 'fc-2',
        userId: 'mock-user-123',
        question: 'What is the structure of Bloom\'s Taxonomy?',
        answer: 'Remembering, Understanding, Applying, Analyzing, Evaluating, Creating.',
        topic: 'Pedagogy',
        nextReview: new Date().toISOString(),
        intervalDays: 1,
        easeFactor: 2.5,
        repetitions: 0,
        isFavorite: false,
      },
    ];
    return this.getStorageItem('flashcards', defaultCards);
  }

  saveFlashcards(cards: any[]) {
    this.setStorageItem('flashcards', cards);
  }

  // Study plans
  getStudyPlans() {
    const defaultPlans = [
      {
        id: 'sp-1',
        userId: 'mock-user-123',
        title: 'UPSC IAS Roadmap',
        goal: 'Clear Prelims and Mains Syllabus',
        startDate: '2026-07-01',
        endDate: '2026-12-31',
        tasks: [
          { id: 'task-1', name: 'Polity: Fundamental Rights Quiz', completed: true, date: '2026-07-20' },
          { id: 'task-2', name: 'History: Maurya Empire Mind Map', completed: true, date: '2026-07-22' },
          { id: 'task-3', name: 'Geography: Plate Tectonics Revision', completed: false, date: '2026-07-25' },
          { id: 'task-4', name: 'Full length mock assessment 1', completed: false, date: '2026-07-29' },
        ],
        roadmap: [
          { id: 'step-1', title: 'Polity Basics', status: 'completed', type: 'concept' },
          { id: 'step-2', title: 'Ancient Indian History', status: 'completed', type: 'concept' },
          { id: 'step-3', title: 'Adaptive Aptitude Booster', status: 'unlocked', type: 'quiz' },
          { id: 'step-4', title: 'National Level Mock Test', status: 'locked', type: 'mock' },
          { id: 'step-5', title: 'Final Revision & Formulas', status: 'locked', type: 'revision' },
        ],
      },
    ];
    return this.getStorageItem('study_plans', defaultPlans);
  }

  saveStudyPlans(plans: any[]) {
    this.setStorageItem('study_plans', plans);
  }

  // Subscriptions & Payments
  getSubscription() {
    return this.getStorageItem('subscription', {
      plan: 'Free Plan',
      price: 0,
      features: ['10 AI generated questions/day', 'Standard multiplayer', 'Basic analytics'],
      billingCycle: 'free',
      status: 'active',
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  saveSubscription(sub: any) {
    this.setStorageItem('subscription', sub);
  }

  // OCR Imports
  getOcrImports() {
    return this.getStorageItem<any[]>('ocr_imports', []);
  }

  saveOcrImport(ocr: any) {
    const list = this.getOcrImports();
    list.unshift(ocr);
    this.setStorageItem('ocr_imports', list);
  }

  // Study Notes
  getStudyNotes() {
    const defaultNotes = [
      {
        id: 'note-1',
        userId: 'mock-user-123',
        title: 'Binary Tree Traversals Summary',
        content: 'Pre-order: Root -> Left -> Right. In-order: Left -> Root -> Right (produces sorted keys in BST). Post-order: Left -> Right -> Root.',
        summary: 'A short guide to traversal orders in binary trees including Pre, In, and Post orders. Essential for BST searches and tree manipulation.',
        formulas: ['In-order of BST = Sorted Array', 'Maximum nodes at height h = 2^(h+1) - 1'],
        mindMap: {
          name: 'Tree Traversals',
          children: [
            { name: 'DFS', children: [{ name: 'Pre-order' }, { name: 'In-order' }, { name: 'Post-order' }] },
            { name: 'BFS', children: [{ name: 'Level-order' }] },
          ],
        },
        createdAt: new Date().toISOString(),
      },
    ];
    return this.getStorageItem('study_notes', defaultNotes);
  }

  saveStudyNote(note: any) {
    const notes = this.getStudyNotes();
    notes.unshift(note);
    this.setStorageItem('study_notes', notes);
  }

  // Exam / Practice History
  getExamHistory() {
    const defaultHistory = [
      {
        id: 'eh-1',
        userId: 'mock-user-123',
        examName: 'Aptitude Practice - Easy',
        score: 80,
        maxScore: 100,
        weakTopics: ['Permutations', 'Probability'],
        strongTopics: ['Ratios', 'Percentages'],
        durationSeconds: 320,
        accuracy: 85,
        speed: 16,
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'eh-2',
        userId: 'mock-user-123',
        examName: 'Polity Mini Assessment',
        score: 60,
        maxScore: 100,
        weakTopics: ['Directive Principles'],
        strongTopics: ['Fundamental Rights'],
        durationSeconds: 450,
        accuracy: 62,
        speed: 25,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'eh-3',
        userId: 'mock-user-123',
        examName: 'Computer Science Adaptive Quiz',
        score: 90,
        maxScore: 100,
        weakTopics: ['Cache Mapping'],
        strongTopics: ['Sorting Algorithms', 'Graph Traversals'],
        durationSeconds: 280,
        accuracy: 92,
        speed: 12,
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];
    return this.getStorageItem('exam_history', defaultHistory);
  }

  saveExamHistory(entry: any) {
    const history = this.getExamHistory();
    history.unshift(entry);
    this.setStorageItem('exam_history', history);
  }
}

export const localDb = new LocalDatabase();
