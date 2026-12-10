import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy | StackUp',
  description: 'How StackUp collects, stores, and processes account, learning, resume, and code execution data.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] py-12 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <header className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--brand-primary)] font-semibold">
            Legal &amp; Transparency
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)]">
            Privacy Policy
          </h1>
          <p className="text-sm text-[var(--foreground-muted)]">
            Last updated: December 2026. This document describes how the StackUp web application handles user data based on its actual implementation.
          </p>
        </header>

        <section className="space-y-6 text-sm leading-relaxed text-[var(--foreground-muted)]">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">1. Account and Authentication Data</h2>
            <p>
              StackUp uses Supabase Authentication for account sign-in (email/password and Google OAuth). When you sign in, StackUp stores your user ID, email address, and optional profile metadata (such as your name, avatar URL, target role, college, graduation year, GitHub URL, and LinkedIn URL). Session state is verified server-side using Supabase tokens and HMAC-signed session cookies.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">2. Learning Progress and Study History</h2>
            <p>
              Your quiz attempts, solved DSA problem IDs, Mistake Journal entries, and spaced-repetition (SM-2) review schedules are stored in your browser&apos;s localStorage for fast access and synced to Supabase PostgreSQL when signed in.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">3. Uploaded Resumes (ATS Resume Checker)</h2>
            <p>
              When you upload a PDF, DOCX, or TXT resume to the ATS Resume Checker, the file is parsed on the server to extract text and compute dimension scores. Uploaded resume metadata and analysis results may be stored in Supabase so you can review them later. Do not upload sensitive government IDs or confidential documents.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">4. AI Assistant and Code Execution</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-[var(--foreground)]">AI Assistant:</strong> Messages sent in the learning assistant are forwarded from our server API to the configured AI provider (Google Gemini or Anthropic Claude) to generate responses. Avoid sharing personal secrets or passwords in chat prompts.
              </li>
              <li>
                <strong className="text-[var(--foreground)]">Code Execution:</strong> Code submitted in the DSA workspace is transmitted to the external Judge0 CE sandboxed execution service to compile and evaluate test cases.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">5. Security Logs and Rate Limiting</h2>
            <p>
              To protect against abuse, StackUp records authentication audit events (login timestamps and anonymized request context) and enforces rate limits on API endpoints.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">6. Your Controls and Data Deletion</h2>
            <p>
              You can update your profile information from <Link href="/profile" className="text-[var(--brand-primary)] hover:underline font-medium">My Learning</Link>, clear local browser storage at any time, or contact the repository maintainer via{' '}
              <a
                href="https://github.com/Shobhit-20-04/stackup"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--brand-primary)] hover:underline font-medium"
              >
                GitHub
              </a>{' '}
              to request account or resume deletion.
            </p>
          </div>
        </section>

        <footer className="pt-6 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--foreground-muted)]">
          <Link href="/terms" className="text-[var(--brand-primary)] hover:underline font-medium">
            View Terms and Conditions
          </Link>
          <Link href="/" className="hover:text-[var(--foreground)]">
            Back to Home
          </Link>
        </footer>
      </div>
    </div>
  );
}
