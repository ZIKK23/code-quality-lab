import { CircleAlert, CircleCheck, Clock3, LoaderCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import type { ScanStatus } from "@/lib/scans";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return (
    <section
      className={`rounded-(--radius-card) border border-line bg-card shadow-(--shadow-card) ${className}`}
      {...props}
    />
  );
}

/** Kelas tombol utama: satu-satunya tempat warna biru langit dipakai sebagai isian. */
export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-(--radius-control) bg-sky px-5 py-3 font-semibold text-ink " +
  "transition-[background-color,transform] duration-150 hover:bg-sky-hover active:translate-y-px " +
  "disabled:cursor-not-allowed disabled:bg-surface disabled:text-ink-soft";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-(--radius-control) border border-line bg-card px-4 py-2.5 " +
  "font-medium text-ink transition-colors duration-150 hover:bg-surface";

export const textLink = "font-medium text-sky-ink underline-offset-4 hover:underline";

const STATUS: Record<ScanStatus | "stale", { label: string; className: string; icon: ReactNode }> = {
  queued: {
    label: "Antre",
    className: "bg-wait-soft text-wait",
    icon: <Clock3 aria-hidden className="size-4" strokeWidth={2} />,
  },
  running: {
    label: "Berjalan",
    className: "bg-wait-soft text-wait",
    icon: <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" strokeWidth={2} />,
  },
  done: {
    label: "Selesai",
    className: "bg-ok-soft text-ok",
    icon: <CircleCheck aria-hidden className="size-4" strokeWidth={2} />,
  },
  failed: {
    label: "Gagal",
    className: "bg-bad-soft text-bad",
    icon: <CircleAlert aria-hidden className="size-4" strokeWidth={2} />,
  },
  stale: {
    label: "Macet",
    className: "bg-bad-soft text-bad",
    icon: <CircleAlert aria-hidden className="size-4" strokeWidth={2} />,
  },
};

export function StatusChip({ status }: { status: ScanStatus | "stale" }) {
  const s = STATUS[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold whitespace-nowrap ${s.className}`}
    >
      {s.icon}
      {s.label}
    </span>
  );
}

const SEVERITY_STYLE: Record<string, string> = {
  CRITICAL: "bg-bad text-white",
  HIGH: "bg-bad-soft text-bad",
  MEDIUM: "bg-wait-soft text-wait",
  LOW: "bg-surface text-ink-soft",
  UNKNOWN: "bg-surface text-ink-soft",
  // Prioritas kandidat smell (P1 paling mendesak).
  P1: "bg-bad-soft text-bad",
  P2: "bg-bad-soft text-bad",
  P3: "bg-wait-soft text-wait",
  P4: "bg-surface text-ink-soft",
  P5: "bg-surface text-ink-soft",
};

const SEVERITY_LABEL: Record<string, string> = {
  CRITICAL: "Kritis",
  HIGH: "Tinggi",
  MEDIUM: "Sedang",
  LOW: "Rendah",
  UNKNOWN: "Lainnya",
  P1: "P1 Mendesak",
  P2: "P2 Tinggi",
  P3: "P3 Sedang",
  P4: "P4 Rendah",
  P5: "P5 Minor",
};

// Skala lama SonarQube (dan BLOCKER/INFO di skala baru) disamakan ke empat tingkat di atas.
const SEVERITY_ALIAS: Record<string, string> = {
  BLOCKER: "CRITICAL",
  MAJOR: "MEDIUM",
  MINOR: "LOW",
  INFO: "LOW",
};

export function SeverityTag({ severity }: { severity: string }) {
  const normalized = SEVERITY_ALIAS[severity] ?? severity;
  const key = SEVERITY_LABEL[normalized] ? normalized : "UNKNOWN";
  return (
    <span className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-semibold ${SEVERITY_STYLE[key]}`}>
      {SEVERITY_LABEL[key]}
    </span>
  );
}

export function LogoMark({ className = "size-9" }: { className?: string }) {
  // Dua kurung kurawal yang "dirapikan": simbol kode yang dibersihkan.
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden>
      <rect width="36" height="36" rx="11" fill="var(--color-sky-soft)" />
      <path
        d="M14 10c-2.5 0-3.5 1.2-3.5 3.5v2.2c0 1.4-.8 2.3-2.2 2.3 1.4 0 2.2.9 2.2 2.3v2.2c0 2.3 1 3.5 3.5 3.5M22 10c2.5 0 3.5 1.2 3.5 3.5v2.2c0 1.4.8 2.3 2.2 2.3-1.4 0-2.2.9-2.2 2.3v2.2c0 2.3-1 3.5-3.5 3.5"
        fill="none"
        stroke="var(--color-sky-ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="m15.2 18.3 2 2 3.8-4.4" fill="none" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
