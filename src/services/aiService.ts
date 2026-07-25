import type { Question, QuestionType, BloomLevel } from '../types';
import { MOCK_QUESTIONS } from './mockData';

export interface GeneratedQuizResult {
  language: string;
  concepts: string[];
  headings: string[];
  questions: Question[];
}

export interface OcrZone {
  id: string;
  type: 'question' | 'option' | 'equation' | 'image' | 'explanation';
  text: string;
  x: number; // percentage coordinate
  y: number;
  width: number;
  height: number;
}

export interface OcrImportResult {
  fileName: string;
  rawText: string;
  zones: OcrZone[];
  parsedQuestions: Question[];
}

export const aiService = {
  /**
   * Generates a quiz from various sources (text, notes, urls, files)
   */
  generateQuiz(
    content: string,
    params: {
      difficulty?: 'easy' | 'medium' | 'hard';
      bloomTaxonomy?: BloomLevel[];
      questionTypes?: QuestionType[];
      numQuestions?: number;
    }
  ): Promise<GeneratedQuizResult> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Detect language
        let detectedLanguage = 'English';
        if (/[\u0400-\u04FF]/.test(content)) detectedLanguage = 'Russian';
        else if (/[\u4e00-\u9fa5]/.test(content)) detectedLanguage = 'Chinese';
        else if (/[\u0900-\u097F]/.test(content)) detectedLanguage = 'Hindi';
        else if (/[\u00C0-\u00FF]/.test(content)) detectedLanguage = 'Spanish/French';

        // Extract concepts and headings
        const concepts = ['Database Isolation', 'Asymmetric Caching', 'Complexity Boundaries', 'Time Scaling'];
        const headings = ['Introduction to Systems', 'Scaling Bottlenecks', 'Advanced Query Tuning'];

        const numQ = params.numQuestions || 5;
        const difficulties = params.difficulty ? [params.difficulty] : (['easy', 'medium', 'hard'] as const);
        const types = params.questionTypes && params.questionTypes.length > 0
          ? params.questionTypes
          : (['mcq', 'tf', 'fib', 'match', 'coding', 'numerical'] as QuestionType[]);

        const generatedQuestions: Question[] = [];

        // Pick base mock questions and modify their parameters or generate unique ones
        for (let i = 0; i < numQ; i++) {
          const baseQ = MOCK_QUESTIONS[i % MOCK_QUESTIONS.length];
          const selectedType = types[i % types.length];
          const selectedDifficulty = difficulties[i % difficulties.length];
          const bloom = params.bloomTaxonomy && params.bloomTaxonomy.length > 0
            ? params.bloomTaxonomy[i % params.bloomTaxonomy.length]
            : baseQ.bloomTaxonomy;

          // Generate synthetic values
          const newQ: Question = {
            ...baseQ,
            id: `gen-q-${Date.now()}-${i}`,
            type: selectedType,
            difficulty: selectedDifficulty,
            bloomTaxonomy: bloom,
            marks: selectedDifficulty === 'easy' ? 1 : selectedDifficulty === 'medium' ? 2 : 4,
            solvingTimeEstimateSeconds: selectedDifficulty === 'easy' ? 45 : selectedDifficulty === 'medium' ? 120 : 240,
            questionText: `[Gen AI] ${baseQ.questionText} (Topic: ${concepts[i % concepts.length]})`,
          };

          // Adjust question options and details according to types if changed
          if (selectedType === 'tf') {
            newQ.options = ['True', 'False'];
            newQ.correctAnswer = 'True';
          } else if (selectedType === 'fib') {
            newQ.options = undefined;
            newQ.correctAnswer = 'Algorithm';
          }

          generatedQuestions.push(newQ);
        }

        resolve({
          language: detectedLanguage,
          concepts,
          headings,
          questions: generatedQuestions,
        });
      }, 1500); // simulate 1.5s generation
    });
  },

  /**
   * Simulates OCR extraction from an uploaded image or scanned PDF
   */
  processOCR(file: File): Promise<OcrImportResult> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const rawText = `SECTION A: APPLIED ALGORITHMS
Q1. Solve the recurrence relation T(n) = 2T(n/2) + n using Master Theorem.
OPTIONS:
(A) O(n)
(B) O(n log n)
(C) O(n^2)
(D) O(2^n)
ANSWER: B
EXPLANATION: By Master Theorem, a=2, b=2, k=1. Since log_b(a) = log_2(2) = 1 = k, the recurrence is in Case 2. Thus, T(n) = O(n log n).`;

        const zones: OcrZone[] = [
          {
            id: 'z-1',
            type: 'question',
            text: 'Q1. Solve the recurrence relation T(n) = 2T(n/2) + n using Master Theorem.',
            x: 10,
            y: 15,
            width: 80,
            height: 15,
          },
          {
            id: 'z-2',
            type: 'equation',
            text: 'T(n) = 2T(n/2) + n',
            x: 25,
            y: 32,
            width: 50,
            height: 8,
          },
          {
            id: 'z-3',
            type: 'option',
            text: '(A) O(n)  (B) O(n log n)  (C) O(n^2)  (D) O(2^n)',
            x: 10,
            y: 43,
            width: 80,
            height: 12,
          },
          {
            id: 'z-4',
            type: 'explanation',
            text: 'ANSWER: B. By Master Theorem, a=2, b=2, k=1. Since log_2(2) = 1, T(n) = O(n log n).',
            x: 10,
            y: 58,
            width: 80,
            height: 25,
          },
        ];

        const parsedQuestions: Question[] = [
          {
            id: 'ocr-q-1',
            type: 'mcq',
            questionText: 'Solve the recurrence relation T(n) = 2T(n/2) + n using Master Theorem.',
            options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(2^n)'],
            correctAnswer: 'O(n log n)',
            explanation: {
              steps: [
                'Identify parameters: a = 2, b = 2, and f(n) = n = n^1.',
                'Compute log_b(a) = log_2(2) = 1.',
                'Compare log_b(a) with the power of f(n). Since log_2(2) = 1, they are equal (Case 2 of Master Theorem).',
                'Therefore, T(n) = O(n^1 * log n) = O(n log n).'
              ],
              whyCorrect: 'Case 2 of the Master Theorem applies when the driving function matches the boundary complexity, adding a log factor to the solution.',
              whyIncorrect: {
                'O(n)': 'Incorrect because the recurrence does work at every recursion level, requiring an extra log n factor.',
                'O(n^2)': 'Incorrect. O(n^2) would result if a were larger (e.g. 4) or b smaller.',
                'O(2^n)': 'Incorrect. Exponential complexity occurs in recursive trees with branching factors scaling dynamically without divisions.'
              },
              concepts: ['Master Theorem', 'Divide and Conquer Recurrences'],
              tips: ['Always verify if f(n) fits the polynomial condition of the Master Theorem cases.'],
              memoryTricks: ['Master Theorem Case 2: Equal power = Multiply by log n.'],
              formulas: ['T(n) = aT(n/b) + f(n)', 'Case 2: T(n) = O(n^(log_b a) * log^k+1 n)'],
              externalReferences: ['Introduction to Algorithms (CLRS) Chapter 4'],
              similarQuestionsIds: []
            },
            hints: ['Calculate log_b(a) and compare it to the exponent of the work function.', 'Check the master theorem cases.'],
            tags: ['Computer Science', 'Algorithms', 'Recurrences', 'OCR Import'],
            difficulty: 'medium',
            solvingTimeEstimateSeconds: 150,
            marks: 3,
            bloomTaxonomy: 'applying',
          },
        ];

        resolve({
          fileName: file.name,
          rawText,
          zones,
          parsedQuestions,
        });
      }, 2000); // 2s scanning animation
    });
  },

  /**
   * Generates summary, formulas, and mindmaps from notes content
   */
  generateNotesInsights(noteTitle: string, noteContent: string): Promise<any> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          summary: `The note "${noteTitle}" outlines the core architectural and algebraic constraints of systems. It emphasizes optimal scale, memory boundaries, and relative efficiency gains. (Content length: ${noteContent.length} characters).`,
          keyPoints: [
            'Optimal sizing depends on relative speeds of components.',
            'Memory caching algorithms like Least Recently Used (LRU) minimize latency.',
            'Performance tuning requires indexes on heavily queried columns.'
          ],
          formulas: [
            'Efficiency = Output / Input',
            'Latency = Queue Delay + Service Time',
            'Cache Hit Ratio = Hits / (Hits + Misses)'
          ],
          onePageNotes: `Overview:\nSummary notes on "${noteTitle}". Essential revision pointers require understanding structural constraints, cache performance, and algorithmic runtimes.\n\nQuick Review:\n- Databases need indexes.\n- Caching needs eviction.\n- Search queries need indexing keys.`,
          mindMap: {
            name: noteTitle || 'Note Concept Map',
            children: [
              { name: 'Core Concepts', children: [{ name: 'Sizing' }, { name: 'Scaling' }] },
              { name: 'Performance', children: [{ name: 'Latency' }, { name: 'Eviction Policies' }] },
            ]
          }
        });
      }, 1000);
    });
  },

  /**
   * Generates a step-by-step personalized learning path roadmap for a target exam
   */
  generateLearningRoadmap(examName: string): Promise<any[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const roadmaps: { [key: string]: any[] } = {
          'Bank Exam': [
            { id: 'step-1', title: 'Quantitative Aptitude (Averages & Percentages)', status: 'unlocked', type: 'concept' },
            { id: 'step-2', title: 'Logical Reasoning (Puzzles & Coding)', status: 'locked', type: 'concept' },
            { id: 'step-3', title: 'English Grammar & Comprehension', status: 'locked', type: 'concept' },
            { id: 'step-4', title: 'Speed Aptitude Mock Assessment', status: 'locked', type: 'quiz' },
            { id: 'step-5', title: 'Previous Year Bankers Papers', status: 'locked', type: 'mock' },
            { id: 'step-6', title: 'Final Assessment & Review', status: 'locked', type: 'revision' }
          ],
          'UPSC Polity': [
            { id: 'step-1', title: 'Constitutional History & Drafting', status: 'unlocked', type: 'concept' },
            { id: 'step-2', title: 'Fundamental Rights & Duties', status: 'locked', type: 'concept' },
            { id: 'step-3', title: 'Directive Principles & State Governance', status: 'locked', type: 'concept' },
            { id: 'step-4', title: 'Parliament & Judiciary Structure', status: 'locked', type: 'concept' },
            { id: 'step-5', title: 'Polity Adaptive Quiz', status: 'locked', type: 'quiz' },
            { id: 'step-6', title: 'Mock Test UPSC Prelims Polity', status: 'locked', type: 'mock' }
          ]
        };

        resolve(roadmaps[examName] || roadmaps['Bank Exam']);
      }, 800);
    });
  }
};
