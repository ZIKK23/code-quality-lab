"use client";

import { CircleAlert, GitBranch, Link2, ScanSearch } from "lucide-react";
import { useActionState } from "react";
import { startScan, type ScanFormState } from "@/app/actions";
import { primaryButton } from "./ui";

const initial: ScanFormState = { error: null, repoUrl: "", branch: "" };

const field =
  "w-full rounded-(--radius-control) border border-line bg-card py-3 pr-4 pl-11 text-ink placeholder:text-ink-soft " +
  "transition-[border-color,box-shadow] focus:border-sky-ink focus:shadow-[0_0_0_4px_var(--color-sky-soft)] focus:outline-none";

export function ScanForm() {
  const [state, action, pending] = useActionState(startScan, initial);

  return (
    <form action={action} className="grid gap-4" noValidate>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_14rem]">
        <label className="grid gap-1.5">
          <span className="font-semibold">Link repo GitHub</span>
          <span className="relative">
            <Link2 aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" strokeWidth={1.75} />
            <input
              name="repoUrl"
              type="url"
              required
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              defaultValue={state.repoUrl}
              placeholder="https://github.com/kelompok3/sistem-perpustakaan"
              aria-invalid={state.error ? true : undefined}
              aria-describedby={state.error ? "scan-error" : undefined}
              className={field}
            />
          </span>
        </label>
        <label className="grid gap-1.5">
          <span className="font-semibold">
            Branch <span className="font-normal text-ink-soft">(opsional)</span>
          </span>
          <span className="relative">
            <GitBranch aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" strokeWidth={1.75} />
            <input
              name="branch"
              autoComplete="off"
              spellCheck={false}
              defaultValue={state.branch}
              placeholder="branch utama"
              className={field}
            />
          </span>
        </label>
      </div>

      {state.error && (
        <p id="scan-error" role="alert" className="flex items-start gap-2 rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} />
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          <ScanSearch aria-hidden className="size-5" strokeWidth={1.75} />
          {pending ? "Menyiapkan scan…" : "Scan sekarang"}
        </button>
        <p className="text-ink-soft">Repo harus publik. Scan butuh sekitar 3–6 menit.</p>
      </div>
    </form>
  );
}
