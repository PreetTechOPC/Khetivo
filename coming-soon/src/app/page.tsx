import Image from "next/image";
import Link from "next/link";
import { LaunchCountdown } from "@/components/LaunchCountdown";

export default function ComingSoonPage() {
  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-x-clip bg-[var(--color-background)]">
      {/* Subtle organic background radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[600px] bg-[radial-gradient(ellipse_75%_65%_at_50%_0%,rgba(39,132,73,0.18),transparent)]"
      />

      {/* Main Centered Content */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-12 text-center sm:px-8 sm:py-20">
        {/* Big Logo in Center */}
        <div className="fade-up mb-6 flex justify-center">
          <Image
            src="/logo-khetivo.png"
            alt="Khetivo"
            width={440}
            height={130}
            priority
            className="h-20 w-auto sm:h-24 lg:h-28 object-contain drop-shadow-xs"
          />
        </div>

        {/* Coming Soon Text in Center */}
        <h1 className="fade-up fade-up-delay-1 font-[family-name:var(--font-display)] text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[var(--color-primary)]">
          Coming Soon
        </h1>

        {/* Countdown Timer to Dec 4, 2026 */}
        <div className="fade-up fade-up-delay-2 mt-8 w-full flex justify-center">
          <LaunchCountdown />
        </div>
      </main>

      {/* Footer */}
      <footer className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-4 border-t border-[var(--color-border)] px-6 py-6 text-xs text-[var(--color-text-muted)] sm:flex-row sm:px-8">
        <p>© 2026 Khetivo AgTech. Built for Indian Agriculture.</p>
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          <Link
            href="/privacy"
            className="transition-colors hover:text-[var(--color-primary)] hover:underline underline-offset-4"
          >
            Privacy Policy
          </Link>
          <span className="text-[var(--color-border)]" aria-hidden="true">•</span>
          <Link
            href="/terms"
            className="transition-colors hover:text-[var(--color-primary)] hover:underline underline-offset-4"
          >
            Terms of Service
          </Link>
          <span className="text-[var(--color-border)]" aria-hidden="true">•</span>
          <a
            href="mailto:support@khetivo.com"
            className="font-medium text-[var(--color-primary)] underline-offset-4 hover:underline"
          >
            support@khetivo.com
          </a>
          <span className="text-[var(--color-border)] hidden sm:inline" aria-hidden="true">•</span>
          <span className="hidden sm:inline">Punjab &amp; Pan-India</span>
        </div>
      </footer>
    </div>
  );
}
