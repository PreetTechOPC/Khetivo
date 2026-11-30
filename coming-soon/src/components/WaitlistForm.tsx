"use client";

import { FormEvent, useRef, useState } from "react";

type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

const HINT_ID = "waitlist-email-hint";
const ERROR_ID = "waitlist-email-error";

export function WaitlistForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isFieldInvalid, setIsFieldInvalid] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>({ status: "idle" });

  const syncFieldValidity = (el: HTMLInputElement, forceCheck: boolean) => {
    const valid = el.validity.valid;
    const shouldFlag = forceCheck ? !valid : hasInteracted && !valid;
    setIsFieldInvalid(shouldFlag);

    if (!CSS.supports?.("selector(:user-invalid)")) {
      el.classList.toggle("user-invalid-fallback", shouldFlag);
      el.classList.toggle("user-valid-fallback", !shouldFlag && el.value.length > 0);
    }
  };

  const handleBlur = () => {
    const el = inputRef.current;
    if (!el) return;
    if (el.value.length > 0) {
      setHasInteracted(true);
      syncFieldValidity(el, true);
    }
  };

  const handleInvalid = () => {
    const el = inputRef.current;
    if (!el) return;
    setHasInteracted(true);
    syncFieldValidity(el, true);
  };

  const handleChange = (value: string) => {
    setEmail(value);
    if (submitState.status !== "idle") {
      setSubmitState({ status: "idle" });
    }
    const el = inputRef.current;
    if (el && hasInteracted) {
      syncFieldValidity(el, false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const el = inputRef.current;
    if (!el) return;

    if (!el.checkValidity()) {
      setHasInteracted(true);
      syncFieldValidity(el, true);
      el.focus();
      return;
    }

    setSubmitState({ status: "submitting" });

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = (await response.json()) as { ok?: boolean; message?: string };

      if (!response.ok || !data.ok) {
        setSubmitState({
          status: "error",
          message: data.message || "Please enter a valid email address.",
        });
        return;
      }

      setSubmitState({
        status: "success",
        message:
          data.message || "You're on the list! We will notify you as soon as Khetivo launches.",
      });
      setEmail("");
      setHasInteracted(false);
      setIsFieldInvalid(false);
    } catch {
      setSubmitState({
        status: "error",
        message: "Network error. Please check your connection and try again.",
      });
    }
  };

  const describedBy = isFieldInvalid ? `${HINT_ID} ${ERROR_ID}` : HINT_ID;

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-xl"
      aria-labelledby="waitlist-heading"
    >
      <h2 id="waitlist-heading" className="sr-only">
        Join the Khetivo early access waitlist
      </h2>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="waitlist-email"
          className="text-sm font-medium text-[var(--color-text)]"
        >
          Email address <span aria-hidden="true" className="text-[var(--color-primary)]">*</span>
        </label>
        <span id={HINT_ID} className="text-xs text-[var(--color-text-muted)]">
          Format: you@example.com — get early access when we go live.
        </span>

        <div className="mt-1 flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <input
              ref={inputRef}
              id="waitlist-email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => handleChange(e.target.value)}
              onBlur={handleBlur}
              onInvalid={handleInvalid}
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="send"
              placeholder="farmer@example.com"
              aria-invalid={isFieldInvalid ? "true" : "false"}
              aria-describedby={describedBy}
              data-error={ERROR_ID}
              className="waitlist-input w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]/70 shadow-xs transition-colors"
            />
            <div id={ERROR_ID} className="error-msg">
              <span role="img" aria-label="Error">
                ⚠️
              </span>
              <span>Enter an email address in the format you@example.com.</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitState.status === "submitting"}
            className="waitlist-submit shrink-0 rounded-xl bg-[var(--color-primary)] px-6 py-3 font-medium text-white shadow-sm transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer self-start sm:self-auto"
          >
            {submitState.status === "submitting" ? "Joining..." : "Notify Me"}
          </button>
        </div>
      </div>

      <div role="status" aria-live="polite" className="mt-3 min-h-6 text-sm">
        {submitState.status === "success" && (
          <p className="inline-flex items-center gap-2 rounded-lg bg-[#e6f4ea] px-3 py-1.5 font-medium text-[#137333]">
            <span aria-hidden="true">✓</span>
            <span>{submitState.message}</span>
          </p>
        )}
        {submitState.status === "error" && (
          <p className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-error-bg)] px-3 py-1.5 font-medium text-[var(--color-error)]">
            <span role="img" aria-label="Error">
              ⚠️
            </span>
            <span>{submitState.message}</span>
          </p>
        )}
      </div>
    </form>
  );
}
