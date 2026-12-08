// Pemetaan rule SonarQube → katalog code smell (Fowler / refactoring.guru).
// Rule dicocokkan berdasarkan nomornya (S138, S107, ...), jadi berlaku untuk
// PHP maupun JavaScript/TypeScript. Smell yang tidak bisa dideteksi SonarQube
// (Feature Envy, Shotgun Surgery, dll.) tetap harus dianalisis manual.

export type SmellCategory =
  | "Bloaters"
  | "Object-Orientation Abusers"
  | "Change Preventers"
  | "Dispensables"
  | "Couplers"
  | "Di luar katalog";

/** Kategori untuk rule SonarQube yang memang bukan code smell Fowler (HTML, CSS, penamaan, dll.). */
export const OUTSIDE_CATALOG: SmellCategory = "Di luar katalog";

export type Smell = {
  name: string;
  category: SmellCategory;
  url: string | null;
};

const guru = (slug: string) => `https://refactoring.guru/smells/${slug}`;

const SMELLS = {
  longMethod: { name: "Long Method", category: "Bloaters", url: guru("long-method") },
  largeClass: { name: "Large Class", category: "Bloaters", url: guru("large-class") },
  longParams: { name: "Long Parameter List", category: "Bloaters", url: guru("long-parameter-list") },
  primitive: { name: "Primitive Obsession", category: "Bloaters", url: guru("primitive-obsession") },
  switches: { name: "Switch Statements", category: "Object-Orientation Abusers", url: guru("switch-statements") },
  duplicate: { name: "Duplicate Code", category: "Dispensables", url: guru("duplicate-code") },
  deadCode: { name: "Dead Code", category: "Dispensables", url: guru("dead-code") },
  comments: { name: "Comments", category: "Dispensables", url: guru("comments") },
  dataClumps: { name: "Data Clumps", category: "Bloaters", url: guru("data-clumps") },
  temporaryField: { name: "Temporary Field", category: "Object-Orientation Abusers", url: guru("temporary-field") },
  refusedBequest: { name: "Refused Bequest", category: "Object-Orientation Abusers", url: guru("refused-bequest") },
  alternativeClasses: {
    name: "Alternative Classes with Different Interfaces",
    category: "Object-Orientation Abusers",
    url: guru("alternative-classes-with-different-interfaces"),
  },
  divergentChange: { name: "Divergent Change", category: "Change Preventers", url: guru("divergent-change") },
  shotgunSurgery: { name: "Shotgun Surgery", category: "Change Preventers", url: guru("shotgun-surgery") },
  lazyClass: { name: "Lazy Class", category: "Dispensables", url: guru("lazy-class") },
  dataClass: { name: "Data Class", category: "Dispensables", url: guru("data-class") },
  speculative: { name: "Speculative Generality", category: "Dispensables", url: guru("speculative-generality") },
  featureEnvy: { name: "Feature Envy", category: "Couplers", url: guru("feature-envy") },
  intimacy: { name: "Inappropriate Intimacy", category: "Couplers", url: guru("inappropriate-intimacy") },
  messageChains: { name: "Message Chains", category: "Couplers", url: guru("message-chains") },
  middleMan: { name: "Middle Man", category: "Couplers", url: guru("middle-man") },
} satisfies Record<string, Smell>;

/**
 * Kandidat dari analisis struktur PHP (scanner/php-smells): rule "kandidat:<smell>", dan dari riwayat git:
 * rule "git:<smell>". Heuristik, jadi ditampilkan sebagai kandidat yang perlu dicek, bukan temuan pasti.
 */
const CANDIDATE_SMELLS: Record<string, Smell> = {
  "primitive-obsession": SMELLS.primitive,
  "data-clumps": SMELLS.dataClumps,
  "switch-statements": SMELLS.switches,
  "temporary-field": SMELLS.temporaryField,
  "refused-bequest": SMELLS.refusedBequest,
  "alternative-classes": SMELLS.alternativeClasses,
  "divergent-change": SMELLS.divergentChange,
  "shotgun-surgery": SMELLS.shotgunSurgery,
  "lazy-class": SMELLS.lazyClass,
  "speculative-generality": SMELLS.speculative,
  "data-class": SMELLS.dataClass,
  "feature-envy": SMELLS.featureEnvy,
  "message-chains": SMELLS.messageChains,
  "middle-man": SMELLS.middleMan,
  "inappropriate-intimacy": SMELLS.intimacy,
};

export function isCandidate(rule: string): boolean {
  return rule.startsWith("kandidat:") || rule.startsWith("git:");
}

/** Asal kandidat, untuk label di baris temuan. */
export function candidateSource(rule: string): string {
  return rule.startsWith("git:") ? "riwayat git" : "struktur PHP";
}

// Rule di luar katalog Fowler tetap diberi nama jenisnya supaya jelas ini temuan apa.
const OUTSIDE = {
  html: { name: "HTML & aksesibilitas", category: OUTSIDE_CATALOG, url: null },
  css: { name: "CSS", category: OUTSIDE_CATALOG, url: null },
  naming: { name: "Konvensi penamaan", category: OUTSIDE_CATALOG, url: null },
  other: { name: "Aturan SonarQube lain", category: OUTSIDE_CATALOG, url: null },
} satisfies Record<string, Smell>;

const RULE_TO_SMELL: Record<string, Smell> = {
  // Long Method: fungsi terlalu panjang / terlalu rumit
  S138: SMELLS.longMethod, // function terlalu banyak baris
  S3776: SMELLS.longMethod, // cognitive complexity terlalu tinggi
  S1541: SMELLS.longMethod, // cyclomatic complexity terlalu tinggi
  S134: SMELLS.longMethod, // if/for/while bersarang terlalu dalam
  S1067: SMELLS.longMethod, // ekspresi boolean terlalu rumit
  S3358: SMELLS.longMethod, // ternary bersarang
  S2004: SMELLS.longMethod, // function bersarang terlalu dalam (JS)

  // Large Class
  S104: SMELLS.largeClass, // file terlalu banyak baris
  S1448: SMELLS.largeClass, // class terlalu banyak method
  S1820: SMELLS.largeClass, // class terlalu banyak field
  S1311: SMELLS.largeClass, // class terlalu rumit (PHP)

  // Long Parameter List
  S107: SMELLS.longParams,

  // Primitive Obsession
  S109: SMELLS.primitive, // magic number

  // Switch Statements
  S1479: SMELLS.switches, // switch terlalu banyak case

  // Duplicate Code
  S1192: SMELLS.duplicate, // string literal diulang-ulang
  S4144: SMELLS.duplicate, // dua fungsi isinya identik
  S1871: SMELLS.duplicate, // dua cabang if/switch isinya identik
  S3923: SMELLS.duplicate, // semua cabang if/switch isinya sama
  S1862: SMELLS.duplicate, // kondisi if/else if yang sama diulang

  // Dead Code
  S1172: SMELLS.deadCode, // parameter tidak dipakai
  S1144: SMELLS.deadCode, // method private tidak dipakai
  S1068: SMELLS.deadCode, // field private tidak dipakai
  S1481: SMELLS.deadCode, // variabel lokal tidak dipakai
  S1854: SMELLS.deadCode, // assignment yang tidak pernah dibaca
  S1128: SMELLS.deadCode, // import tidak dipakai
  S1763: SMELLS.deadCode, // kode setelah return/throw tidak pernah jalan
  S3626: SMELLS.deadCode, // return/continue yang tidak perlu
  S1116: SMELLS.deadCode, // statement kosong (;;)
  S108: SMELLS.deadCode, // blok kosong
  S1186: SMELLS.deadCode, // function kosong
  S4165: SMELLS.deadCode, // assignment yang tidak mengubah apa pun

  // Comments
  S125: SMELLS.comments, // kode yang di-comment
  S1135: SMELLS.comments, // komentar TODO
  S1134: SMELLS.comments, // komentar FIXME
};

// Aturan penamaan (nama class/function/variabel tidak sesuai konvensi).
const NAMING_RULES = new Set(["S100", "S101", "S114", "S115", "S116", "S117", "S1542"]);

export function smellForRule(rule: string): Smell {
  const [language, number = language] = rule.split(":");
  // Rule HTML/CSS punya penomoran sendiri, jadi jangan dicocokkan ke tabel PHP/JS.
  const lang = language.toLowerCase();
  if (lang === "kandidat" || lang === "git") return CANDIDATE_SMELLS[number] ?? OUTSIDE.other;
  if (lang === "web") return OUTSIDE.html;
  if (lang === "css") return OUTSIDE.css;
  if (NAMING_RULES.has(number)) return OUTSIDE.naming;
  return RULE_TO_SMELL[number] ?? OUTSIDE.other;
}

/** Smell yang tidak terdeteksi otomatis. Ditampilkan sebagai pengingat analisis manual. */
export const MANUAL_SMELLS: Smell[] = [
  SMELLS.dataClumps,
  SMELLS.temporaryField,
  SMELLS.refusedBequest,
  SMELLS.divergentChange,
  SMELLS.shotgunSurgery,
  SMELLS.lazyClass,
  SMELLS.dataClass,
  SMELLS.speculative,
  SMELLS.featureEnvy,
  SMELLS.intimacy,
  SMELLS.messageChains,
  SMELLS.middleMan,
];

/** Menit → "1 jam 25 mnt" (1 hari kerja SonarQube = 8 jam). */
export function formatMinutes(total: number | null | undefined): string {
  if (total == null) return "–";
  if (total < 60) return `${total} mnt`;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours < 8) return minutes ? `${hours} jam ${minutes} mnt` : `${hours} jam`;
  const days = Math.floor(hours / 8);
  const restHours = hours % 8;
  return [`${days} hari`, restHours ? `${restHours} jam` : "", !restHours && minutes ? `${minutes} mnt` : ""]
    .filter(Boolean)
    .join(" ");
}
