import { redirect } from "next/navigation";
import { signInWithGitHub } from "@/app/actions";
import { Card, LogoMark, primaryButton } from "@/components/ui";
import { getCurrentProfile } from "@/lib/auth";
import { isDemo } from "@/lib/demo";

export const metadata = { title: "Masuk · Code Quality Lab" };

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="currentColor">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (!isDemo() && (await getCurrentProfile())) redirect("/");
  const { error } = await searchParams;

  return (
    <main className="grid flex-1 place-items-center px-5 py-12">
      <Card className="rise w-full max-w-md p-8 sm:p-10">
        <LogoMark className="size-12" />
        <h1 className="mt-6 text-3xl font-bold tracking-tight">Code Quality Lab</h1>
        <p className="mt-2 text-lg text-ink-soft">
          Cari code smell, hitung technical debt, dan cek keamanan proyek kelompok dari link repo GitHub.
        </p>

        {error && (
          <p role="alert" className="mt-6 rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">
            Gagal masuk lewat GitHub. Coba sekali lagi; kalau masih gagal, hubungi asisten.
          </p>
        )}

        <form action={signInWithGitHub} className="mt-8">
          <button type="submit" className={`${primaryButton} w-full`}>
            <GitHubIcon />
            Masuk dengan GitHub
          </button>
        </form>
        <p className="mt-4 text-sm text-ink-soft">
          Pakai akun GitHub yang sama dengan repo kelompok. Sistem membaca nama, foto profil, dan email GitHub kamu.
        </p>
      </Card>
    </main>
  );
}
