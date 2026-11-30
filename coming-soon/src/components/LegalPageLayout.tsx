import React from "react";
import Image from "next/image";
import Link from "next/link";

interface LegalSection {
  id: string;
  title: string;
}

interface LegalPageLayoutProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  currentPath: "/privacy" | "/terms";
  sections: LegalSection[];
  children: React.ReactNode;
}

export function LegalPageLayout({
  title,
  subtitle,
  lastUpdated,
  currentPath,
  sections,
  children,
}: LegalPageLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8F4] text-[#26352D]">
      <a
        href="#legal-main-heading"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0C4B32] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#DCE6DE] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo-khetivo.png"
              alt="Khetivo"
              width={132}
              height={36}
              className="h-8 w-auto object-contain"
              priority
            />
          </Link>

          <nav aria-label="Legal navigation" className="flex items-center gap-4 text-xs font-medium sm:gap-6 sm:text-sm">
            <Link
              href="/privacy"
              aria-current={currentPath === "/privacy" ? "page" : undefined}
              className={`transition-colors ${
                currentPath === "/privacy"
                  ? "text-[#0C4B32] font-semibold"
                  : "text-[#64748B] hover:text-[#0C4B32]"
              }`}
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              aria-current={currentPath === "/terms" ? "page" : undefined}
              className={`transition-colors ${
                currentPath === "/terms"
                  ? "text-[#0C4B32] font-semibold"
                  : "text-[#64748B] hover:text-[#0C4B32]"
              }`}
            >
              Terms of Service
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE6DE] bg-white px-3 py-1 text-xs text-[#0C4B32] shadow-2xs hover:bg-[#F4F8F4] transition-colors"
            >
              Back to Home
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12 w-full">
        <div className="mb-8 border-b border-[#DCE6DE] pb-6 sm:mb-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0C4B32] transition-colors mb-4"
          >
            ← Back to Home
          </Link>
          <h1
            id="legal-main-heading"
            className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#0C4B32] sm:text-3xl lg:text-4xl"
          >
            {title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#55665D] sm:text-base">
            {subtitle}
          </p>
          <p className="mt-3 text-xs text-[#64748B]">
            Last updated: <time dateTime="2026-11-30">{lastUpdated}</time>
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Table of Contents */}
          <aside className="lg:col-span-4">
            <nav
              aria-label="On this page"
              className="sticky top-20 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs"
            >
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0C4B32]">
                On This Page
              </h2>
              <ol className="mt-3 space-y-2 text-xs text-[#64748B]">
                {sections.map((section, idx) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block rounded-md px-2 py-1 transition-colors hover:bg-[#F4F8F4] hover:text-[#0C4B32]"
                    >
                      {idx + 1}. {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          {/* Document Body */}
          <article className="lg:col-span-8 rounded-2xl border border-[#DCE6DE] bg-white p-6 shadow-xs sm:p-8 space-y-8 text-sm leading-relaxed text-[#26352D]">
            {children}
          </article>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#0C4B32] text-white mt-12">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-white/75 sm:flex-row sm:px-6">
          <div className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-3 sm:text-left">
            <span>© 2026 Khetivo AgTech. Built for Indian Agriculture.</span>
          </div>
          <nav aria-label="Footer legal links" className="flex items-center gap-6">
            <Link
              href="/privacy"
              aria-current={currentPath === "/privacy" ? "page" : undefined}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              aria-current={currentPath === "/terms" ? "page" : undefined}
              className="hover:text-white transition-colors"
            >
              Terms of Service
            </Link>
            <a href="mailto:support@khetivo.com" className="hover:text-white transition-colors">
              support@khetivo.com
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
