import { LogOut } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/app/actions";
import type { Profile } from "@/lib/auth";
import { isDemo } from "@/lib/demo";
import { LogoMark } from "./ui";

const ROLE_LABEL: Record<Profile["role"], string> = {
  mahasiswa: "Mahasiswa",
  asisten: "Asisten",
  dosen: "Dosen",
};

export function TopBar({ profile }: { profile: Profile }) {
  const name = profile.name ?? profile.github_login ?? "Pengguna";
  return (
    <header className="border-b border-line/70 bg-ground/90 backdrop-blur-sm">
      {isDemo() && (
        <p className="bg-wait-soft px-4 py-1.5 text-center text-sm font-medium text-wait">
          Mode contoh: semua data di halaman ini sintetis, bukan hasil scan sungguhan.
        </p>
      )}
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-3 rounded-xl text-base font-bold tracking-tight whitespace-nowrap sm:text-lg">
          <LogoMark />
          Code Quality Lab
        </Link>
        <div className="flex items-center gap-3">
          <div className="hidden text-right leading-tight sm:block">
            <p className="font-semibold">{name}</p>
            <p className="text-sm text-ink-soft">
              {ROLE_LABEL[profile.role]}
              {profile.github_login ? ` · @${profile.github_login}` : ""}
            </p>
          </div>
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- avatar GitHub, ukuran kecil tetap
            <img src={profile.avatar_url} alt="" className="size-10 rounded-full border border-line" />
          ) : (
            <span
              aria-hidden
              className="grid size-10 place-items-center rounded-full bg-surface font-semibold text-ink-soft"
            >
              {name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <form action={signOut}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-medium text-sky-ink hover:bg-sky-soft"
            >
              <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
              Keluar
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
