import "server-only";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} belum diisi. Lihat README bagian setup.`);
  }
  return value;
}

export const env = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL"),
  supabasePublishableKey: () => required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  supabaseSecretKey: () => required("SUPABASE_SECRET_KEY"),
  /** Fine-grained PAT: hanya repo scanner, izin Actions read & write. */
  githubDispatchToken: () => required("GITHUB_DISPATCH_TOKEN"),
  /** owner/nama-repo tempat workflow scan.yml berada. */
  scannerRepo: () => required("SCANNER_REPO"),
  scannerRef: () => process.env.SCANNER_REF || "main",
  callbackSecret: () => required("CALLBACK_SECRET"),
};
