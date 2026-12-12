# StackUp: Technical Learning & Interview Preparation Platform

> **StackUp** is an open-source, full-stack technical learning and interview preparation platform for Computer Science students and software engineers—covering computing foundations, Data Structures & Algorithms, Core CS subjects, Aptitude, practical projects, and ATS resume evaluation.

Live site: [https://stackup-zeta.vercel.app/](https://stackup-zeta.vercel.app/)

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?style=flat&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.8-blue?style=flat&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-38bdf8?style=flat&logo=tailwindcss)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Unit%20Tests-260%20Passing-blue?style=flat&logo=vitest)](https://vitest.dev/)
[![Playwright](https://img.shields.io/badge/E2E%20Tests-7%20Passing-blue?style=flat&logo=playwright)](https://playwright.dev/)

---

## 1. Project Overview & Core Areas

StackUp organizes technical learning and placement preparation into six focused areas:

1. **Learn (`/learn`, `/core-cs`, `/glossary`):** Beginner-to-advanced guided roadmap, 235 structured topics across 18 Core CS subjects, and a plain-English technical glossary.
2. **Practice (`/dsa`, `/practice/potd`, `/aptitude`):** 150 curated DSA problems (including Striver SDE Sheet alignment) with Monaco Editor and Judge0 execution (Python, C++, Java, TypeScript), daily IST Problem of the Day, and 4 Aptitude modules (Quantitative, Logical, Verbal, Spatial) with 710 total quiz questions across 22 curriculum subjects.
3. **Projects (`/projects`):** Curated practical engineering project blueprints with step-by-step milestones.
4. **Career (`/resume-checker`):** Deterministic ATS Resume Evaluator supporting PDF, DOCX, and TXT uploads, scanned-PDF diagnostics, role-keyword alignment, and bullet rewriting.
5. **My Learning (`/profile`):** Unified personal learning hub combining progress tracking, Mistake Journal, SM-2 spaced repetition review scheduling, and account settings (`/dashboard` redirects here).
6. **Contextual AI Assistant (`ChatWidget` / `/api/chat`):** Floating learning companion powered by Google Gemini (`@google/genai`) or Anthropic with in-memory RAG grounded in StackUp's curriculum and SSE streaming.

---

## 2. Concurrency & Performance Benchmark

StackUp has been load-tested against multi-stage concurrent traffic:

- **Concurrency Range Tested:** 1 to 250 simultaneous active users.
- **Requests Served:** 18,990 requests across multi-stage load simulation.
- **Error Rate:** **0.00%** (zero HTTP 5xx errors or dropped connections).
- **Latency at 200 Concurrent Users:** **Mean 319ms | P95 384ms | P99 696ms**.
- **Peak Throughput:** **803.6 requests / second**.

Full methodology and telemetry: [docs/TESTING.md](docs/TESTING.md).

---

## 3. Technology Stack

| Layer | Technologies |
|:---|:---|
| **Framework** | Next.js 16.4.6 (App Router with Turbopack) |
| **UI & Styling** | React 19.2.8, Tailwind CSS v4, Lucide React, Recharts (light-only 5-color palette: `#F8F6F2`, `#ABAFCF`, `#2A044A`, `#6B8CCE`, `#1D4ED8`) |
| **Code Editor** | Monaco Editor (`@monaco-editor/react`) |
| **AI Intelligence** | Google Gemini (`@google/genai`), in-memory RAG, Server-Sent Events |
| **Database & Auth** | Supabase (PostgreSQL with Row Level Security), HMAC-signed session cookies |
| **Document Processing** | `pdf-parse`, `mammoth` (DOCX), magic-byte format validation |
| **Testing** | Vitest 5.0.1 (260 tests across 16 files), Playwright 1.65.2 (7 E2E tests) |
| **Deployment** | Vercel, Supabase Cloud, Judge0 CE sandbox |

---

## 4. Repository Structure

```
stackup/
├── .github/workflows/       # Automated CI and Supabase daily keep-alive cron
├── data/                    # Persistent runtime storage directory (.gitkeep)
├── docs/                    # Architecture, testing, deployment, and product specs
│   ├── ARCHITECTURE.md      # System blueprint and security model
│   ├── DEVELOPMENT.md       # Local developer setup and standards
│   ├── DEPLOYMENT.md        # Vercel and production deployment guide
│   ├── TESTING.md           # Vitest, Playwright, and 200-user load test guide
│   └── product/             # Product & technical specs (POTD spec)
├── scripts/                 # Utility scripts (load test, password reset, secret scan)
│   ├── load-test-200-users.mjs   # 200-user concurrency benchmark engine
│   ├── security-audit-scan.mjs   # Secret and credential scanner
│   └── reset-admin-passcode.js   # Admin passcode management tool
├── src/
│   ├── app/                 # Next.js App Router (pages and API endpoints)
│   │   ├── admin/           # Administrative portal & candidate resume management
│   │   ├── api/             # Backend endpoints (dsa, chat, auth, resume, admin, profile)
│   │   ├── aptitude/        # Aptitude modules and timed quizzes
│   │   ├── core-cs/         # Core Computer Science curriculum and quizzes
│   │   ├── dsa/             # DSA Problem Hub, Striver Sheet tab, and Coding Workspace
│   │   ├── glossary/        # Technical glossary
│   │   ├── learn/           # Beginner-to-advanced guided roadmap
│   │   ├── practice/potd/   # Dedicated Problem of the Day (POTD)
│   │   ├── privacy/         # Privacy Policy
│   │   ├── profile/         # My Learning: progress, Mistake Journal, SM-2 & settings
│   │   ├── projects/        # Practical engineering project blueprints
│   │   ├── resume-checker/  # ATS Resume Evaluator
│   │   └── terms/           # Terms and Conditions
│   ├── components/          # Reusable UI components (Navbar, Footer, Monaco Workspace, Chat)
│   └── lib/                 # Core business logic and shared services
│       ├── auth/            # Server auth, session verification, scrypt hashing
│       ├── data/            # Static DSA catalog (150 problems) and 235 curriculum topics
│       ├── security/        # XSS sanitization, rate limiting, and CSRF defense
│       ├── services/        # AI orchestrator, Judge0 adapter, ATS parser, SM-2
│       └── supabase/        # Database clients and middleware
├── supabase/migrations/     # PostgreSQL schema and RLS hardening migrations
├── tests/                   # Vitest unit/integration tests and Playwright E2E suite
├── .env.example             # Environment variable template
├── next.config.ts           # Security headers, redirects (/dashboard, /practice, /striver), build config
├── package.json             # Project dependencies and npm scripts
└── README.md                # Project documentation
```

---

## 5. Getting Started Locally

### 5.1 Prerequisites
- **Node.js:** v18.17.0 or higher
- **npm:** v9.x or higher
- **Git**

### 5.2 Installation
```bash
# Clone the repository
git clone https://github.com/Shobhit-20-04/stackup.git
cd stackup

# Install dependencies
npm install

# Copy environment variables template
cp .env.example .env.local
```

### 5.3 Configure Environment Variables
Open `.env.local` and configure your credentials:

```env
# Supabase Database Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# AI Assistant (Google Gemini)
AI_PROVIDER=gemini
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite

# Administrator Security (Salted scrypt hash)
ADMIN_EMAIL=admin@stackup.xyz
ADMIN_PASSWORD_HASH=scrypt:...

# Application Base URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5.4 Run the Development Server
```bash
npm run dev
```
Visit `http://localhost:3000` in your browser.

---

## 6. Verification & Quality Gates

Run the verification pipeline before committing changes:

```bash
# 1. Run Vitest unit & integration suite (260 tests across 16 files)
npm test

# 2. Validate TypeScript compilation
npm run typecheck

# 3. Run ESLint static analysis
npm run lint

# 4. Compile production Next.js build
npm run build

# 5. Run Playwright browser E2E suite (7 tests)
npm run test:e2e

# 6. Scan for exposed secrets or credentials
node scripts/security-audit-scan.mjs
```

---

## 7. AI Assistant Configuration (Google Gemini)

StackUp features a contextual AI learning assistant powered by Google Gemini:

- **Default Model:** `gemini-3.5-flash-lite`.
- **In-Memory RAG:** Indexes StackUp's 150 DSA problems, 235 curriculum topics, 710 quiz questions, and learner context.
- **Real-Time Streaming:** Streams response tokens over Server-Sent Events (SSE).
- **Offline Resilience:** Falls back to StackUp's local grounded provider if external cloud APIs are unavailable.

To configure an API key:
1. Visit [Google AI Studio](https://aistudio.google.com/).
2. Generate an API key.
3. Set `GEMINI_API_KEY` in `.env.local` (and in Vercel Project Settings for production).

---

## 8. Sandboxed Code Execution (Judge0)

When a learner runs or submits code in the Monaco editor:
1. The client dispatches a request to `/api/dsa/execute` or `/api/dsa/submit`.
2. The server verifies authentication, origin/CSRF checks, and rate limits.
3. The server validates code size and inspects for prohibited system calls.
4. The code is wrapped with a language-specific driver and sent in parallel batches to the Judge0 sandbox.
5. Outputs are normalized and compared against expected test cases while keeping hidden test inputs confidential.

---

## 9. Security, Privacy & Legal

- **Server-Side Auth & Sessions:** Cryptographically signed session cookies (`stackup_session_meta`) and Supabase JWT verification prevent IDOR and privilege escalation.
- **Admin Security:** Protected by salted `scrypt` hashing with constant-time comparisons (`crypto.timingSafeEqual`) and single-use recovery flows.
- **Data Protection:** User uploads and runtime data files in `/data/*` are excluded from Git.
- **Legal Pages:** [Privacy Policy](/privacy) and [Terms and Conditions](/terms) are linked in the footer and included in `/sitemap.xml`.

---

## 10. Contributing & License

- **Contribution Guidelines:** See [CONTRIBUTING.md](CONTRIBUTING.md).
- **Security Policy:** See [SECURITY.md](SECURITY.md).
- **Release History:** See [CHANGELOG.md](CHANGELOG.md).
- **License:** MIT License.
