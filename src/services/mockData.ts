import type { Question, BloomLevel } from '../types';

const selectRandom = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const generateQuestionsDistribution = (): Question[] => {
  const questions: Question[] = [];
  const topics = [
    { tag: 'Police Exam Preparation', name: 'Police' },
    { tag: 'IAS Exam Preparation', name: 'IAS' },
    { tag: 'Aptitude Preparation', name: 'Aptitude' },
    { tag: 'General Knowledge Preparation', name: 'GK' },
    { tag: 'Verbal Preparation', name: 'Verbal' }
  ];

  const crpcSections = ['Section 41', 'Section 50', 'Section 144', 'Section 151', 'Section 161', 'Section 107', 'Section 302'];
  const rules = ['unlawful assembly', 'cognizable warrant', 'preventive arrest', 'bail options', 'traffic regulation', 'interrogation hours'];
  const constitutions = ['Article 312 All-India Services', 'Article 280 Finance Commission', 'Article 324 Election Board', 'Article 356 President Emergency', 'Article 148 CAG Controls'];
  const synonymPairs = [
    { word: 'Candid', syn: 'Frank', ant: 'Deceitful' },
    { word: 'Obdurate', syn: 'Stubborn', ant: 'Flexible' },
    { word: 'Benevolent', syn: 'Kind', ant: 'Hostile' },
    { word: 'Capricious', syn: 'Fickle', ant: 'Constant' },
    { word: 'Diligent', syn: 'Attentive', ant: 'Indolent' }
  ];
  
  const gkCapitals = [
    { country: 'Canada', capital: 'Ottawa', options: ['Toronto', 'Montreal', 'Vancouver'] },
    { country: 'Australia', capital: 'Canberra', options: ['Sydney', 'Melbourne', 'Brisbane'] },
    { country: 'India', capital: 'New Delhi', options: ['Mumbai', 'Kolkata', 'Chennai'] },
    { country: 'France', capital: 'Paris', options: ['Lyon', 'Marseille', 'Nice'] },
    { country: 'Japan', capital: 'Tokyo', options: ['Osaka', 'Kyoto', 'Yokohama'] },
    { country: 'Brazil', capital: 'Brasilia', options: ['Rio de Janeiro', 'Sao Paulo', 'Salvador'] }
  ];

  for (const topic of topics) {
    for (const diff of ['easy', 'medium', 'hard'] as const) {
      for (let count = 1; count <= 50; count++) {
        let questionText = '';
        let options: string[] = [];
        let correctAnswer: any = '';
        let explanation: any = {};
        let hints: string[] = [];

        if (topic.name === 'Police') {
          const sec = selectRandom(crpcSections);
          const rule = selectRandom(rules);
          questionText = `[Police Exam] [${diff.toUpperCase()} #${count}] Under legal guidelines for police officials, which procedure applies to a case of ${rule} governed by ${sec}?`;
          options = [
            `Initiate action under direct provisions of ${sec}.`,
            `Request judicial arrest warrant prior to any investigation steps.`,
            'Deploy local rapid force dispatch instantly.',
            'Suspend the inquiry indefinitely.'
          ];
          correctAnswer = options[0];
          explanation = {
            steps: [`Assess the offence type: ${rule}.`, `Reference police authority under ${sec}.`],
            whyCorrect: `Action matches statutory powers of ${sec}.`,
            whyIncorrect: {
              [options[1]]: 'Warrants are not required for cognizable arrests.',
              [options[2]]: 'Riot squads are for general riots only.',
              [options[3]]: 'Police must investigate all cases.'
            },
            concepts: ['Criminal Procedure', 'Administrative powers'],
            tips: ['Keep track of CrPC codes.'],
            memoryTricks: [`${sec} rules this.`],
            formulas: [],
            externalReferences: ['CrPC guidelines'],
            similarQuestionsIds: []
          };
          hints = [`Recall rules for ${sec}.`];
        } else if (topic.name === 'IAS') {
          const item = selectRandom(constitutions);
          questionText = `[IAS Exam] [${diff.toUpperCase()} #${count}] In the Indian Federal Structure, how does ${item} affect central administration?`;
          options = [
            `It lays down regulatory frameworks as defined by ${item}.`,
            'It grants absolute autonomy to state governors.',
            'It permits direct supreme court interventions in draft bills.',
            'It dissolves state cabinet committees.'
          ];
          correctAnswer = options[0];
          explanation = {
            steps: [`Locate services provisions: ${item}.`, `Analyze Union-State divisions.`],
            whyCorrect: `Administration limits are governed by ${item}.`,
            whyIncorrect: {
              [options[1]]: 'Governors have constitutional checks.',
              [options[2]]: 'Supreme court interprets laws but does not legislate.',
              [options[3]]: 'Cabinets are not dissolved under normal terms.'
            },
            concepts: ['Indian Polity', 'Constitutional Law'],
            tips: ['Part XIV of Constitution covers All India Services.'],
            memoryTricks: ['Focus on Articles 312-320.'],
            formulas: [],
            externalReferences: ['Constitution of India'],
            similarQuestionsIds: []
          };
          hints = [`Identify the primary scope of ${item}.`];
        } else if (topic.name === 'Aptitude') {
          const baseSpeed = count * 2 + 10;
          const time = (count % 3) + 2;
          const distance = baseSpeed * time;
          questionText = `[Aptitude] [${diff.toUpperCase()} #${count}] A train covers ${distance} km in ${time} hours. If the speed is increased by 50%, what is the time taken to cover the same distance?`;
          
          const newSpeed = baseSpeed * 1.5;
          const newTime = (distance / newSpeed).toFixed(2);
          options = [
            `${newTime} hours`,
            `${(time * 0.8).toFixed(2)} hours`,
            `${(time * 1.2).toFixed(2)} hours`,
            `${(time * 2.0).toFixed(2)} hours`
          ];
          correctAnswer = options[0];
          explanation = {
            steps: [
              `Find original speed: ${distance} / ${time} = ${baseSpeed} km/h.`,
              `Calculate new speed: ${baseSpeed} * 1.5 = ${newSpeed} km/h.`,
              `Find new time: ${distance} / ${newSpeed} = ${newTime} hours.`
            ],
            whyCorrect: `Time decreases to ${newTime} hours under increased speed.`,
            whyIncorrect: {
              [options[1]]: 'Incorrect mathematical ratio.',
              [options[2]]: 'Pacing cannot increase with faster speeds.',
              [options[3]]: 'Time would only double if speed was cut in half.'
            },
            concepts: ['Speed, Time & Distance', 'Time-work relations'],
            tips: ['Time and speed are inversely proportional.'],
            memoryTricks: ['Higher speed = Less time.'],
            formulas: ['Speed = Distance / Time'],
            externalReferences: ['Aptitude Handbook'],
            similarQuestionsIds: []
          };
          hints = ['Use Speed = Distance / Time to find original speed first.'];
        } else if (topic.name === 'GK') {
          const item = selectRandom(gkCapitals);
          questionText = `[GK] [${diff.toUpperCase()} #${count}] In global geographic treaties, which city is designated the capital of ${item.country}?`;
          options = [item.capital, ...item.options].sort(() => Math.random() - 0.5);
          correctAnswer = item.capital;
          
          const whyIncorrectMap: { [key: string]: string } = {};
          item.options.forEach(opt => {
            whyIncorrectMap[opt] = `This is a major city in ${item.country}, but not its administrative capital.`;
          });

          explanation = {
            steps: [`Recall country: ${item.country}.`, `Identify national capital.`],
            whyCorrect: `${item.capital} is the federal capital.`,
            whyIncorrect: whyIncorrectMap,
            concepts: ['Political Geography', 'World Capitals'],
            tips: ['Federal capitals are often selected as compromises.'],
            memoryTricks: [`${item.country} capital is ${item.capital}.`],
            formulas: [],
            externalReferences: ['Geography world index'],
            similarQuestionsIds: []
          };
          hints = [`Recall major cities of ${item.country}.`, `It is ${item.capital}.`];
        } else { // Verbal
          const set = selectRandom(synonymPairs);
          questionText = `[Verbal] [${diff.toUpperCase()} #${count}] Choose the closest synonym for the word: "${set.word.toUpperCase()}".`;
          options = [
            set.syn,
            set.ant,
            'Ignorant',
            'Indifferent'
          ];
          correctAnswer = set.syn;
          explanation = {
            steps: [`Examine definition of ${set.word}.`, `Match synonyms.`],
            whyCorrect: `${set.syn} is closest in meaning.`,
            whyIncorrect: {
              [options[1]]: `This is an antonym.`,
              'Ignorant': 'Unrelated word.',
              'Indifferent': 'Describes lack of interest.'
            },
            concepts: ['Vocabulary', 'Synonyms'],
            tips: ['Be careful not to select antonyms by mistake.'],
            memoryTricks: [`${set.word} means ${set.syn}.`],
            formulas: [],
            externalReferences: ['English thesaurus'],
            similarQuestionsIds: []
          };
          hints = [`The word means ${set.syn}.`];
        }

        const bloom: BloomLevel = diff === 'easy' ? 'remembering' : diff === 'medium' ? 'understanding' : 'analyzing';

        questions.push({
          id: `q-${topic.name.toLowerCase()}-${diff}-${count}`,
          type: 'mcq',
          questionText,
          options,
          correctAnswer,
          explanation,
          hints,
          tags: [topic.tag, topic.name, diff],
          difficulty: diff,
          solvingTimeEstimateSeconds: diff === 'easy' ? 45 : diff === 'medium' ? 60 : 90,
          marks: diff === 'easy' ? 2 : diff === 'medium' ? 3 : 4,
          bloomTaxonomy: bloom
        });
      }
    }
  }

  return questions;
};

export const MOCK_QUESTIONS = generateQuestionsDistribution();

export const MOCK_REVISION_NOTES = [
  {
    topic: 'Quantitative Aptitude - Speed, Distance & Time',
    summary: 'Focuses on formulas, relative motion, and cross-over timings for trains and boats.',
    formulas: [
      'Speed = Distance / Time',
      'Relative Speed (Same Dir) = S1 - S2',
      'Relative Speed (Opposite Dir) = S1 + S2',
      '1 km/h = 5/18 m/s',
      '1 m/s = 18/5 km/h'
    ],
    tips: [
      'Draw vector arrows to represent moving trains. It makes relative calculations intuitive.',
      'Check units before solving! Most mistakes are due to mismatching km/h and seconds.'
    ],
    mnemonics: 'STaD: Speed = Distance divided by Time. Think of a STaDium where runners run distances.'
  },
  {
    topic: 'Computer Science - Algorithmic Complexity',
    summary: 'Examines recursive stack growth, sorting worst-cases, and array manipulation boundaries.',
    formulas: [
      'Binary Search = O(log n)',
      'Merge Sort = O(n log n)',
      'Quick Sort (Worst) = O(n^2)',
      'DFS/BFS Tree = O(V + E)'
    ],
    tips: [
      'In recursion, always identify the base case first to avoid stack overflow.',
      'Space complexity includes both variable allocations and recursive call stacks.'
    ],
    mnemonics: 'Big-O Hierarchy: O(1) < O(log N) < O(N) < O(N log N) < O(N^2) < O(2^N).'
  }
];
