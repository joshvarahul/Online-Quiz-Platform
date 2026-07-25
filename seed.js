import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

// 1. Load and parse .env configuration
if (!fs.existsSync('.env')) {
  console.error('Error: .env file not found in project root.');
  process.exit(1);
}

const envContent = fs.readFileSync('.env', 'utf-8');
const env = {};
envContent.split('\n').forEach((line) => {
  const parts = line.split('=');
  if (parts.length >= 2) {
    env[parts[0].trim()] = parts.slice(1).join('=').trim();
  }
});

const supabaseUrl = env['VITE_SUPABASE_URL'];
const serviceRoleKey = env['SUPABASE_SERVICE_ROLE_KEY'] || env['VITE_SUPABASE_SERVICE_ROLE_KEY'];
const supabaseAnonKey = env['VITE_SUPABASE_ANON_KEY'];

const keyToUse = serviceRoleKey || supabaseAnonKey;
if (!supabaseUrl || !keyToUse) {
  console.error('Error: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY) must be defined in .env.');
  process.exit(1);
}

const isServiceRole = !!serviceRoleKey;
if (isServiceRole) {
  console.log('Using Service Role Key to bypass RLS and rate-limiting for seeding...');
} else {
  console.log('Warning: Using Anon Key. Seeding user profiles will fail due to RLS, and auth signup rate limits may apply.');
  console.log('To fix this, add SUPABASE_SERVICE_ROLE_KEY to your .env file.');
}

console.log('Connecting to Supabase at:', supabaseUrl);
const supabase = createClient(supabaseUrl, keyToUse);

const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const selectRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 2. Generate 750 questions (150 per topic: 50 easy, 50 medium, 50 hard)
const generateQuestionsDistribution = () => {
  const questions = [];
  const topics = [
    { tag: 'Police Exam Preparation', name: 'Police' },
    { tag: 'IAS Exam Preparation', name: 'IAS' },
    { tag: 'Aptitude Preparation', name: 'Aptitude' },
    { tag: 'General Knowledge Preparation', name: 'GK' },
    { tag: 'Verbal Preparation', name: 'Verbal' }
  ];

  // Specific content fragments for realistic questions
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

  for (const topic of topics) {
    for (const diff of ['easy', 'medium', 'hard']) {
      for (let count = 1; count <= 50; count++) {
        let questionText = '';
        let options = [];
        let correctAnswer = '';
        let explanation = {};
        let hints = [];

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
          const time = count % 3 + 2;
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
          const capCountry = count % 2 === 0 ? 'Canada' : 'Australia';
          const capital = capCountry === 'Canada' ? 'Ottawa' : 'Canberra';
          questionText = `[GK] [${diff.toUpperCase()} #${count}] In global geographic treaties, which city is designated the capital of ${capCountry}?`;
          options = [
            capital,
            'Sydney',
            'Toronto',
            'Melbourne'
          ];
          correctAnswer = capital;
          explanation = {
            steps: [`Recall country: ${capCountry}.`, `Identify national capital.`],
            whyCorrect: `${capital} is the federal capital.`,
            whyIncorrect: {
              'Sydney': 'Largest city in NSW state, not capital.',
              'Toronto': 'Financial capital, not administrative capital.',
              'Melbourne': 'Cultural capital, not national capital.'
            },
            concepts: ['Political Geography', 'World Capitals'],
            tips: ['Federal capitals are often selected as compromises.'],
            memoryTricks: [`${capCountry} capital is ${capital}.`],
            formulas: [],
            externalReferences: ['Geography world index'],
            similarQuestionsIds: []
          };
          hints = [`It is ${capital}.`];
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

        questions.push({
          question_text: questionText,
          type: 'mcq',
          options,
          correct_answer: correctAnswer,
          explanation,
          hints,
          tags: [topic.tag, topic.name, diff],
          difficulty: diff,
          solving_time_estimate_seconds: diff === 'easy' ? 45 : diff === 'medium' ? 60 : 90,
          marks: diff === 'easy' ? 2 : diff === 'medium' ? 3 : 4,
          bloom_taxonomy: diff === 'easy' ? 'remembering' : diff === 'medium' ? 'understanding' : 'analyzing'
        });
      }
    }
  }

  return questions;
};

// 3. Seed users & questions
const seedDatabase = async () => {
  console.log('Seeding mock users...');

  // 10 mock users and 1 admin
  const mockUsers = [
    { email: 'admin@examverse.com', username: 'admin', xp: 900, coins: 500 },
    { email: 'police_aspirant@examverse.com', username: 'police_aspirant', xp: 200, coins: 150 },
    { email: 'ias_aspirant@examverse.com', username: 'ias_aspirant', xp: 350, coins: 250 },
    { email: 'aptitude_master@examverse.com', username: 'aptitude_master', xp: 500, coins: 300 },
    { email: 'gk_scholar@examverse.com', username: 'gk_scholar', xp: 120, coins: 80 },
    { email: 'verbal_expert@examverse.com', username: 'verbal_expert', xp: 180, coins: 120 },
    { email: 'police_cadet@examverse.com', username: 'police_cadet', xp: 50, coins: 30 },
    { email: 'ias_candidate@examverse.com', username: 'ias_candidate', xp: 150, coins: 100 },
    { email: 'math_genius@examverse.com', username: 'math_genius', xp: 400, coins: 220 },
    { email: 'gk_champion@examverse.com', username: 'gk_champion', xp: 220, coins: 140 },
    { email: 'english_scholar@examverse.com', username: 'english_scholar', xp: 190, coins: 110 }
  ];

  let existingUsersList = [];
  if (isServiceRole) {
    let listRetries = 3;
    while (listRetries > 0) {
      const { data, error } = await supabase.auth.admin.listUsers();
      if (!error && data?.users) {
        existingUsersList = data.users;
        break;
      }
      const errMsg = error?.message || 'Unknown error';
      console.log(`Warning: Failed to fetch existing users list (attempt ${4 - listRetries}/3): ${errMsg}. Retrying in 2s...`);
      await sleep(2000);
      listRetries--;
    }
  }

  for (const mock of mockUsers) {
    let userId = null;

    // 1. Check if user already exists in our cached list
    const cachedUser = existingUsersList.find(u => u.email === mock.email);
    if (cachedUser) {
      userId = cachedUser.id;
      console.log(`User ${mock.email} already exists (cached). Using existing ID: ${userId}`);
    } else {
      // 2. If not found in cache, attempt to create the user with retries
      let retries = 3;
      let createError = null;
      let userData = null;

      while (retries > 0) {
        if (isServiceRole) {
          const res = await supabase.auth.admin.createUser({
            email: mock.email,
            password: 'Password123!',
            email_confirm: true,
            user_metadata: { username: mock.username }
          });
          userData = res.data;
          createError = res.error;
        } else {
          const res = await supabase.auth.signUp({
            email: mock.email,
            password: 'Password123!',
            options: {
              data: {
                username: mock.username
              }
            }
          });
          userData = res.data;
          createError = res.error;
        }

        if (!createError) {
          break;
        }

        // If it's a transient JWT validation error, wait and retry
        if (createError.message && (createError.message.includes('invalid JWT') || createError.message.includes('signature') || createError.message.includes('unverifiable'))) {
          console.log(`Transient JWT error for ${mock.email}. Retrying in 1.5s... (${retries - 1} retries left)`);
          await sleep(1500);
          retries--;
        } else {
          break;
        }
      }

      if (createError) {
        const errMsg = createError.message || '';
        // If user already exists in auth but wasn't in our initial cache
        if (
          errMsg.includes('already exists') || 
          errMsg.includes('already been registered') || 
          createError.status === 422
        ) {
          if (isServiceRole) {
            // Re-fetch users dynamically as fallback
            const { data: listData } = await supabase.auth.admin.listUsers();
            const existingUser = listData?.users?.find(u => u.email === mock.email);
            if (existingUser) {
              userId = existingUser.id;
              console.log(`User ${mock.email} already exists. Using ID: ${userId}`);
            } else {
              console.log(`Error: User ${mock.email} registered but couldn't locate ID:`, errMsg);
            }
          } else {
            console.log(`User ${mock.email} already exists.`);
          }
        } else {
          console.log(`Create error for ${mock.email}: ${errMsg}`);
        }
      } else if (userData?.user) {
        userId = userData.user.id;
        console.log(`Successfully created mock auth user: ${mock.email}`);
      }
    }

    // 3. Upsert profile if we resolved the userId
    if (userId) {
      const { error: profileError } = await supabase.from('user_profiles').upsert({
        id: userId,
        username: mock.username,
        xp: mock.xp,
        coins: mock.coins,
        level: Math.floor(mock.xp / 100) + 1,
        streak: randomBetween(1, 5)
      });

      if (profileError) {
        console.log(`Profile error for ${mock.username}: ${profileError.message}`);
      } else {
        console.log(`Upserted profile for ${mock.username}`);
      }
    }

    // Small delay between users to prevent rate-limiting/concurrency issues
    await sleep(500);
  }

  console.log('Generating 750 preparation questions (150 per prep: 50 easy, 50 medium, 50 hard)...');
  const questionsList = generateQuestionsDistribution();

  console.log(`Generated ${questionsList.length} questions. Seeding to 'questions' table in batches of 75...`);
  const batchSize = 75;
  for (let i = 0; i < questionsList.length; i += batchSize) {
    const batch = questionsList.slice(i, i + batchSize);
    const { error: batchError } = await supabase.from('questions').insert(batch);
    if (batchError) {
      console.error(`Error seeding batch ${i / batchSize + 1}:`, batchError.message);
    } else {
      console.log(`Successfully seeded questions batch ${i / batchSize + 1}/10`);
    }
  }

  console.log('Seeding process complete! Database populated.');
};

seedDatabase().catch((err) => {
  console.error('Fatal error during seeding:', err);
});
