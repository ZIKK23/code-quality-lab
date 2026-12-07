import "server-only";
import { redirect } from "next/navigation";
import { demoProfile, isDemo } from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  github_login: string | null;
  name: string | null;
  avatar_url: string | null;
  role: "mahasiswa" | "asisten" | "dosen";
};

/** Profil pengguna yang login, atau null. */
export async function getCurrentProfile(): Promise<Profile | null> {
  if (isDemo()) return demoProfile;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, github_login, name, avatar_url, role")
    .eq("id", data.user.id)
    .single();

  return (profile as Profile | null) ?? null;
}

/** Seperti getCurrentProfile, tapi langsung ke /login kalau belum login. */
export async function requireProfile(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  return profile;
}
