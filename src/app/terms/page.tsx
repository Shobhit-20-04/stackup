import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms and Conditions | StackUp',
  description: 'Terms governing use of the StackUp technical learning and interview preparation platform.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] py-12 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <header className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--brand-primary)] font-semibold">
            Legal &amp; Usage Guidelines
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)]">
            Terms and Conditions
          </h1>
          <p className="text-sm text-[var(--foreground-muted)]">
            Last updated: December 2026. By using StackUp, you agree to the terms below.
          </p>
        </header>

        <section className="space-y-6 text-sm leading-relaxed text-[var(--foreground-muted)]">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">1. Educational Purpose</h2>
            <p>
              StackUp is an open-source technical education platform providing computer science notes, aptitude practice, DSA coding exercises, project guides, and resume evaluation tools. All content is provided for personal learning and interview preparation.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">2. Acceptable Use</h2>
            <p>
              You agree not to misuse the platform, attempt to bypass authentication or rate limits, probe administrative endpoints, submit malicious code designed to disrupt the Judge0 execution sandbox, or access another user&apos;s data.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">3. Resume Checker and AI Assistant Disclaimers</h2>
            <p>
              ATS Resume Checker scores, suggestions, and AI assistant explanations are automated educational aids. They do not guarantee interview callbacks, job placement, or compatibility with any specific employer&apos;s Applicant Tracking System. Always review generated feedback with your own judgment.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">4. Service Availability and No Warranty</h2>
            <p>
              StackUp is provided on an &quot;as is&quot; and &quot;as available&quot; basis without warranties of any kind. Features that rely on external providers (including Supabase, Judge0 CE, and AI APIs) are subject to those services&apos; availability.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">5. Open-Source Repository</h2>
            <p>
              Source code and updates are maintained on{' '}
              <a
                href="https://github.com/Shobhit-20-04/stackup"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--brand-primary)] hover:underline font-medium"
              >
                GitHub (Shobhit-20-04/stackup)
              </a>
              . These terms may be updated as the platform evolves.
            </p>
          </div>
        </section>

        <footer className="pt-6 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--foreground-muted)]">
          <Link href="/privacy" className="text-[var(--brand-primary)] hover:underline font-medium">
            View Privacy Policy
          </Link>
          <Link href="/" className="hover:text-[var(--foreground)]">
            Back to Home
          </Link>
        </footer>
      </div>
    </div>
  );
}
