-- Supabase Database Schema for ExamVerse (AI-powered Competitive Exam Platform)

-- Enable UUID extension
create extension if not exists "uuid-ossp";

---------------------------------------------------------
-- 1. USER PROFILES
---------------------------------------------------------
create table public.user_profiles (
    id uuid references auth.users on delete cascade primary key,
    username text not null,
    xp integer default 0 not null,
    coins integer default 0 not null,
    level integer default 1 not null,
    streak integer default 0 not null,
    last_active_at timestamp with time zone default timezone('utc'::text, now()) not null,
    badges jsonb default '[]'::jsonb not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_profiles enable row level security;

create policy "Users can view all profiles"
    on public.user_profiles for select
    using (true);

create policy "Users can update their own profiles"
    on public.user_profiles for update
    using (auth.uid() = id);

create policy "Users can insert their own profiles"
    on public.user_profiles for insert
    with check (auth.uid() = id);

---------------------------------------------------------
-- 2. SUBSCRIPTION PLANS & BILLING
---------------------------------------------------------
create table public.plans (
    id uuid default uuid_generate_v4() primary key,
    name text not null,
    price numeric not null,
    currency text default 'USD' not null,
    billing_cycle text not null, -- 'monthly', 'yearly', 'free'
    features jsonb default '[]'::jsonb not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.plans enable row level security;

create policy "Plans are viewable by everyone"
    on public.plans for select
    using (true);

create table public.subscriptions (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    plan_id uuid references public.plans(id) on delete restrict not null,
    status text not null, -- 'active', 'trialing', 'canceled', 'past_due'
    current_period_start timestamp with time zone not null,
    current_period_end timestamp with time zone not null,
    cancel_at_period_end boolean default false not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.subscriptions enable row level security;

create policy "Users can view their own subscriptions"
    on public.subscriptions for select
    using (auth.uid() = user_id);

create table public.payments (
    id uuid default uuid_generate_v4() primary key,
    subscription_id uuid references public.subscriptions(id) on delete cascade,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    amount numeric not null,
    currency text not null,
    status text not null, -- 'succeeded', 'failed', 'pending'
    invoice_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.payments enable row level security;

create policy "Users can view their own payments"
    on public.payments for select
    using (auth.uid() = user_id);

---------------------------------------------------------
-- 3. ORGANIZATIONS (INSTITUTION PANEL)
---------------------------------------------------------
create table public.organizations (
    id uuid default uuid_generate_v4() primary key,
    name text not null,
    owner_id uuid references public.user_profiles(id) on delete restrict not null,
    plan_type text default 'free' not null,
    max_users integer default 50 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.organization_members (
    id uuid default uuid_generate_v4() primary key,
    org_id uuid references public.organizations(id) on delete cascade not null,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    role text not null, -- 'admin', 'faculty', 'student'
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(org_id, user_id)
);

-- Enable Row Level Security
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;

-- Policies for public.organizations
create policy "Orgs are viewable by members and owner"
    on public.organizations for select
    using (
        auth.uid() = owner_id or 
        exists (
            select 1 from public.organization_members 
            where org_id = public.organizations.id and user_id = auth.uid()
        )
    );

create policy "Owners can manage their own orgs"
    on public.organizations for all
    using (auth.uid() = owner_id);

-- Policies for public.organization_members
create policy "Members can view member roster"
    on public.organization_members for select
    using (
        exists (
            select 1 from public.organizations where id = org_id and owner_id = auth.uid()
        ) or 
        exists (
            select 1 from public.organization_members where org_id = org_id and user_id = auth.uid()
        )
    );

create policy "Admins/Owners can edit member roster"
    on public.organization_members for all
    using (
        exists (
            select 1 from public.organizations where id = org_id and owner_id = auth.uid()
        ) or 
        exists (
            select 1 from public.organization_members 
            where org_id = org_id and user_id = auth.uid() and role = 'admin'
        )
    );

---------------------------------------------------------
-- 4. STUDY MATERIAL & ROADMAPS
---------------------------------------------------------
create table public.study_plans (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    title text not null,
    goal text not null,
    start_date date not null,
    end_date date not null,
    tasks jsonb default '[]'::jsonb not null, -- tasks: [{ id, name, completed, date }]
    roadmap jsonb default '[]'::jsonb not null, -- steps of the study path
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.study_plans enable row level security;

create policy "Users can manage their own study plans"
    on public.study_plans for all
    using (auth.uid() = user_id);

create table public.learning_paths (
    id uuid default uuid_generate_v4() primary key,
    title text not null,
    target_exam text not null,
    steps jsonb default '[]'::jsonb not null, -- roadmap hierarchy
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.learning_paths enable row level security;

create policy "Learning paths are viewable by all"
    on public.learning_paths for select
    using (true);

create table public.study_notes (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    title text not null,
    content text not null,
    summary text,
    formulas jsonb default '[]'::jsonb not null,
    mind_map jsonb default '{}'::jsonb not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.study_notes enable row level security;

create policy "Users can manage their study notes"
    on public.study_notes for all
    using (auth.uid() = user_id);

---------------------------------------------------------
-- 5. AI GENERATION & OCR IMPORTS
---------------------------------------------------------
create table public.ai_generated_questions (
    id uuid default uuid_generate_v4() primary key,
    source_type text not null, -- 'text', 'pdf', 'docx', 'url', etc
    source_name text not null,
    generated_by uuid references public.user_profiles(id) on delete cascade not null,
    questions jsonb default '[]'::jsonb not null, -- full question array
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.ai_generated_questions enable row level security;

create policy "Users can manage their generated questions"
    on public.ai_generated_questions for all
    using (auth.uid() = generated_by);

create table public.ocr_imports (
    id uuid default uuid_generate_v4() primary key,
    file_name text not null,
    file_url text not null,
    detected_text text,
    parsed_questions jsonb default '[]'::jsonb not null,
    status text default 'pending' not null, -- 'pending', 'parsed', 'saved'
    imported_by uuid references public.user_profiles(id) on delete cascade not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.ocr_imports enable row level security;

create policy "Users can manage their OCR imports"
    on public.ocr_imports for all
    using (auth.uid() = imported_by);

---------------------------------------------------------
-- 6. SMART FLASHCARDS & REVISION SESSIONS
---------------------------------------------------------
create table public.flashcards (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    question text not null,
    answer text not null,
    topic text not null,
    next_review timestamp with time zone default timezone('utc'::text, now()) not null,
    interval_days integer default 0 not null,
    ease_factor numeric default 2.5 not null,
    repetitions integer default 0 not null,
    is_favorite boolean default false not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.flashcards enable row level security;

create policy "Users can manage their flashcards"
    on public.flashcards for all
    using (auth.uid() = user_id);

create table public.revision_sessions (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    topic text not null,
    cards_reviewed integer default 0 not null,
    correct_count integer default 0 not null,
    duration_seconds integer default 0 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.revision_sessions enable row level security;

create policy "Users can view/insert their revision sessions"
    on public.revision_sessions for all
    using (auth.uid() = user_id);

---------------------------------------------------------
-- 7. MULTIPLAYER ROOMS & RESULTS
---------------------------------------------------------
create table public.quiz_rooms (
    id uuid default uuid_generate_v4() primary key,
    room_code varchar(10) not null unique,
    host_id uuid references public.user_profiles(id) on delete cascade not null,
    status text default 'lobby' not null, -- 'lobby', 'active', 'completed'
    quiz_data jsonb not null, -- quiz metadata & questions list
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.quiz_rooms enable row level security;

-- Anyone can see/join rooms to enable multiplayer
create policy "Anyone can select quiz rooms"
    on public.quiz_rooms for select
    using (true);

create policy "Authenticated users can create quiz rooms"
    on public.quiz_rooms for insert
    with check (auth.uid() = host_id);

create policy "Hosts can update their quiz rooms"
    on public.quiz_rooms for update
    using (auth.uid() = host_id);

create table public.battle_results (
    id uuid default uuid_generate_v4() primary key,
    room_id uuid references public.quiz_rooms(id) on delete cascade not null,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    score integer not null,
    rank integer not null,
    correct_answers integer not null,
    total_questions integer not null,
    xp_gained integer default 0 not null,
    streak_bonus integer default 0 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.battle_results enable row level security;

create policy "Battle results are viewable by all room players"
    on public.battle_results for select
    using (true);

create policy "Players can save their battle results"
    on public.battle_results for insert
    with check (auth.uid() = user_id);

create table public.chat_messages (
    id uuid default uuid_generate_v4() primary key,
    room_id uuid references public.quiz_rooms(id) on delete cascade not null,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    username text not null,
    message text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.chat_messages enable row level security;

create policy "Anyone in room can view chat messages"
    on public.chat_messages for select
    using (true);

create policy "Players can send messages to their rooms"
    on public.chat_messages for insert
    with check (auth.uid() = user_id);

---------------------------------------------------------
-- 8. ANCILLARY SERVICES (VOICE, PROCTORING, REPORTS)
---------------------------------------------------------
create table public.voice_sessions (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    quiz_id uuid, -- links to dynamic quiz session
    duration_seconds integer default 0 not null,
    commands_used integer default 0 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.voice_sessions enable row level security;

create policy "Users can view/insert their voice sessions"
    on public.voice_sessions for all
    using (auth.uid() = user_id);

create table public.ai_reports (
    id uuid default uuid_generate_v4() primary key,
    target_type text not null, -- 'student', 'class', 'organization'
    target_id uuid not null, -- references user_profiles(id) or organizations(id)
    metrics jsonb default '{}'::jsonb not null,
    predictions jsonb default '{}'::jsonb not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.ai_reports enable row level security;

create policy "Users can view reports that apply to them"
    on public.ai_reports for select
    using (auth.uid() = target_id or exists(
        select 1 from public.organizations where id = target_id and owner_id = auth.uid()
    ));

create table public.recommendations (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    type text not null, -- 'quiz', 'topic', 'revision'
    items jsonb default '[]'::jsonb not null,
    reason text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.recommendations enable row level security;

create policy "Users can view their own recommendations"
    on public.recommendations for select
    using (auth.uid() = user_id);

create table public.prediction_logs (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    predicted_score numeric not null,
    pass_probability numeric not null,
    dropout_risk_score numeric not null,
    features_analyzed jsonb default '{}'::jsonb not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.prediction_logs enable row level security;

create policy "Users/Admins can view prediction logs"
    on public.prediction_logs for select
    using (auth.uid() = user_id or exists(
        select 1 from public.organization_members where user_id = auth.uid() and role = 'faculty'
    ));

create table public.exam_history (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.user_profiles(id) on delete cascade not null,
    exam_name text not null,
    score numeric not null,
    max_score numeric not null,
    weak_topics jsonb default '[]'::jsonb not null,
    strong_topics jsonb default '[]'::jsonb not null,
    duration_seconds integer not null,
    accuracy numeric not null,
    speed numeric not null, -- seconds per question
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.exam_history enable row level security;

create policy "Users can manage their exam history"
    on public.exam_history for all
    using (auth.uid() = user_id);

---------------------------------------------------------
-- 9. CENTRALIZED QUIZ QUESTIONS
---------------------------------------------------------
create table public.questions (
    id uuid default uuid_generate_v4() primary key,
    question_text text not null,
    type text not null, -- 'mcq', 'msq', 'tf', 'fib', 'coding', 'numerical'
    options jsonb default '[]'::jsonb, -- array of strings for multiple choice
    correct_answer jsonb not null, -- string, string[] or value
    explanation jsonb not null, -- JSON mapping properties (steps, concepts, tips, etc.)
    hints jsonb default '[]'::jsonb not null,
    tags jsonb default '[]'::jsonb not null,
    difficulty text not null, -- 'easy', 'medium', 'hard'
    solving_time_estimate_seconds integer default 60 not null,
    marks integer default 2 not null,
    bloom_taxonomy text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.questions enable row level security;

create policy "Anyone can select questions"
    on public.questions for select
    using (true);

create policy "Instructors and admins can manage questions"
    on public.questions for all
    using (true);

