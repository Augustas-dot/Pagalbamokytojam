/**
 * Visos užklausų formų pasirinkimų reikšmės ir jų lietuviški pavadinimai.
 * Vienas šaltinis – naudojamas formose, validacijoje ir suvestinėse.
 */

function options<const T extends string>(entries: Record<T, string>) {
  const values = Object.keys(entries) as T[];
  return { values: values as [T, ...T[]], labels: entries };
}

// ---------------------------------------------------------------------------
// Muzikos redagavimas
// ---------------------------------------------------------------------------
export const MUSIC_WORK_TYPES = options({
  trim: "Muzikos karpymas",
  merge: "Muzikos sujungimas",
  vocal: "Vokalo pašalinimas arba sumažinimas",
  audio: "Garso kokybė ir garsumas",
  format: "Formato keitimas",
  other: "Kitas garso darbas",
});

export const MUSIC_WORK_TYPE_HINTS: Record<(typeof MUSIC_WORK_TYPES.values)[number], string> = {
  trim: "Nukirpti pradžią ar pabaigą, palikti fragmentą, sutrumpinti",
  merge: "Sujungti kelias dainas į vieną takelį",
  vocal: "Pašalinti dainininko balsą, paruošti minusinę versiją",
  audio: "Garsumas, sklandus išnykimas, triukšmo mažinimas",
  format: "Pvz., iš WAV į MP3",
  other: "Aprašysite patys",
};

export const TRIM_ACTIONS = options({
  cut_start: "Nukirpti muzikos pradžią",
  cut_end: "Nukirpti muzikos pabaigą",
  cut_section: "Iškirpti konkrečią dainos dalį",
  keep_fragment: "Palikti tik pasirinktą fragmentą",
  shorter_version: "Sukurti trumpesnę versiją",
  repeat_fragment: "Pakartoti tam tikrą fragmentą",
});

export const FADE_OPTIONS = options({
  none: "Nereikia",
  fade_in: "Sklandi pradžia",
  fade_out: "Sklandi pabaiga",
  both: "Sklandi pradžia ir pabaiga",
  unsure: "Nežinau – palieku jums",
});

export const MERGE_ACTIONS = options({
  two_songs: "Sujungti dvi dainas",
  three_plus: "Sujungti tris ar daugiau dainų",
  continuous: "Sukurti vientisą muzikinį takelį",
  transition: "Sukurti perėjimą tarp dainų",
  silence_gap: "Įdėti tylos tarpą",
  other: "Kitas sujungimo variantas",
});

export const YES_NO_UNSURE = options({
  yes: "Taip",
  no: "Ne",
  unsure: "Nežinau – palieku jums",
});

export const TRANSITION_EFFECTS = options({
  none: "Be efekto",
  crossfade: "Sklandus persiliejimas",
  fade_out_in: "Viena nutyla, kita pradeda",
  unsure: "Nežinau – palieku jums",
});

export const PLAY_FULL = options({
  yes: "Taip, kiekviena iki galo",
  no: "Ne, tik fragmentai",
  mixed: "Skirtingai (aprašysiu)",
});

export const VOCAL_MODES = options({
  remove: "Visiškai pašalinti pagrindinį vokalą",
  reduce: "Sumažinti vokalo garsumą",
  reduce_light: "Šiek tiek sumažinti vokalą",
  reduce_medium: "Vidutiniškai sumažinti vokalą",
  reduce_strong: "Stipriai sumažinti vokalą",
  soften: "Palikti vokalą, bet sumažinti jo dominavimą",
  isolate: "Išskirti vokalą į atskirą takelį",
  instrumental: "Paruošti instrumentinę versiją",
  acapella: "Paruošti acapella versiją",
});

export const VOCAL_MODE_HINTS: Record<(typeof VOCAL_MODES.values)[number], string> = {
  remove: "Minusinė versija – lieka tik muzika",
  reduce: "Pasirinksite stiprumą slankikliu",
  reduce_light: "Balsas girdisi, bet tyliau",
  reduce_medium: "Balsas aiškiai tylesnis",
  reduce_strong: "Balsas vos girdisi",
  soften: "Balsas lieka, muzika – ryškesnė",
  isolate: "Gausite atskirą balso takelį",
  instrumental: "Tik instrumentai, be dainavimo",
  acapella: "Tik balsas, be muzikos",
};

/** Režimai, kuriems rodomas vokalo sumažinimo stiprumo slankiklis. */
export const VOCAL_MODES_WITH_STRENGTH = new Set<string>(["reduce", "reduce_light", "reduce_medium", "reduce_strong", "soften"]);

export const VOCAL_STRENGTH_DEFAULTS: Partial<Record<(typeof VOCAL_MODES.values)[number], number>> = {
  reduce: 50,
  reduce_light: 25,
  reduce_medium: 50,
  reduce_strong: 80,
  soften: 30,
};

export function describeVocalStrength(value: number) {
  if (value <= 15) return "Vos pastebimai tyliau";
  if (value <= 35) return "Šiek tiek tyliau – balsas aiškiai girdisi";
  if (value <= 60) return "Vidutiniškai – balsas girdisi foniniu lygiu";
  if (value <= 85) return "Stipriai – balsas vos girdisi";
  return "Beveik visiškai pašalintas";
}

export const AUDIO_ACTIONS = options({
  louder: "Padidinti garsumą",
  quieter: "Sumažinti garsumą",
  match_levels: "Sulyginti kelių dainų garsumą",
  trim_silence: "Pašalinti tylą pradžioje ar pabaigoje",
  fade_out: "Sukurti sklandų garso išnykimą",
  fade_in: "Sukurti sklandų garso atsiradimą",
  quality: "Pakoreguoti garso kokybę",
  noise: "Sumažinti triukšmą",
  other: "Kita",
});

export const AUDIO_FORMATS = options({
  mp3: "MP3",
  wav: "WAV",
  m4a: "M4A",
  other: "Kitas formatas",
});

export const OUTPUT_FORMATS = options({
  mp3: "MP3 (tinka visur)",
  wav: "WAV (aukščiausia kokybė)",
  m4a: "M4A",
  any: "Nesvarbu",
  other: "Kitas",
});

export const OUTPUT_QUALITY = options({
  standard: "Įprasta",
  high: "Aukšta",
  max: "Maksimali",
});

export const OUTPUT_VERSIONS = options({
  single: "Viena galutinė versija",
  multiple: "Kelios versijos (pvz., su vokalu ir be)",
});

// ---------------------------------------------------------------------------
// Renginiai
// ---------------------------------------------------------------------------
export const EVENT_TYPES = options({
  celebration: "Šventė ar minėjimas",
  concert: "Koncertas",
  assembly: "Mokyklos susirinkimas",
  disco: "Diskoteka",
  sports: "Sporto renginys",
  conference: "Konferencija ar seminaras",
  graduation: "Išleistuvės ar baigimo šventė",
  other: "Kita",
});

export const EVENT_SERVICES = options({
  dj: "Reikalingas DJ",
  playback_only: "Reikalingas tik muzikos paleidimas",
  sound_operator: "Reikalingas garso operatorius",
  equipment: "Reikalinga garso aparatūros pagalba",
  mics: "Reikalinga mikrofonų kontrolė",
  playlist: "Reikia iš anksto paruošti grojaraštį",
  music_inserts: "Reikalinga pagalba su muzikiniais intarpais",
  tech_prep: "Reikia renginio techninio pasiruošimo",
});

export const EVENT_DURING = options({
  music_selection: "Muzikos parinkimas",
  scripted_playback: "Muzikos paleidimas pagal scenarijų",
  mic_control: "Mikrofonų valdymas",
  levels: "Garso lygio reguliavimas",
  background: "Foninės muzikos paleidimas",
  dj_program: "DJ programa",
  equipment_setup: "Garso aparatūros prijungimas",
  other: "Kita",
});

// ---------------------------------------------------------------------------
// Kompiuteriai ir technologijos
// ---------------------------------------------------------------------------
export const PROBLEM_TYPES = options({
  not_working: "Kompiuteris neveikia",
  slow: "Kompiuteris veikia lėtai",
  install_failed: "Nepavyksta įdiegti programos",
  install_update: "Reikia įdiegti arba atnaujinti programą",
  internet: "Problemos su internetu",
  projector: "Problemos su projektoriumi ar ekranu",
  sound: "Problemos su garsu",
  microphone: "Problemos su mikrofonu",
  printer: "Problemos su spausdintuvu",
  presentation: "Problemos su prezentacija",
  app_help: "Reikia pagalbos naudojantis programa",
  other: "Kita techninė problema",
});

export const DEVICE_TYPES = options({
  laptop: "Nešiojamasis kompiuteris",
  desktop: "Stacionarus kompiuteris",
  tablet: "Planšetė",
  phone: "Telefonas",
  projector: "Projektorius ar ekranas",
  board: "Interaktyvi lenta",
  printer: "Spausdintuvas",
  other: "Kita / nežinau",
});

export const OPERATING_SYSTEMS = options({
  windows: "Windows",
  macos: "macOS",
  chromeos: "ChromeOS",
  android: "Android",
  ios: "iOS / iPadOS",
  linux: "Linux",
  unknown: "Nežinau",
});

export const URGENCY = options({
  not_urgent: "Neskubu",
  this_week: "Šią savaitę",
  today: "Skubu – šiandien",
});

export const SUPPORT_MODES = options({
  in_person: "Reikia gyvos pagalbos vietoje",
  remote: "Užtenka nuotolinio paaiškinimo",
  either: "Tinka abu variantai",
});

// ---------------------------------------------------------------------------
// Programos ir skaitmeniniai įrankiai
// ---------------------------------------------------------------------------
export const SOFTWARE_APPS = options({
  powerpoint: "PowerPoint",
  canva: "Canva",
  word: "Word",
  excel: "Excel",
  google: "Google Docs / Skaidrės / Skaičiuoklės",
  teams: "Teams / Zoom",
  ediary: "Elektroninis dienynas",
  other: "Kita programa",
});

export const SOFTWARE_HELP_TYPES = options({
  learn: "Išmokti naudotis funkcija",
  fix: "Išspręsti iškilusią problemą",
  setup: "Įdiegti ar nustatyti programą",
  create: "Padėti sukurti darbą programoje",
  other: "Kita",
});

// ---------------------------------------------------------------------------
// Dokumentai ir prezentacijos
// ---------------------------------------------------------------------------
export const DOCUMENT_TASKS = options({
  powerpoint: "„PowerPoint“ prezentacijos tvarkymas",
  canva: "„Canva“ dizaino pagalba",
  word: "„Word“ dokumentų tvarkymas",
  excel: "„Excel“ lentelių pagalba",
  pdf: "PDF dokumentų tvarkymas",
  convert: "Failų konvertavimas",
  images: "Vaizdų apdorojimas",
  posters: "Plakatų ir informacinių maketų pagalba",
  other: "Kita",
});

export const DOCUMENT_OUTPUT_FORMATS = options({
  pptx: "PowerPoint (PPTX)",
  docx: "Word (DOCX)",
  pdf: "PDF",
  xlsx: "Excel (XLSX)",
  image: "Paveikslėlis (PNG / JPG)",
  canva: "Canva nuoroda",
  any: "Nesvarbu",
  other: "Kitas",
});
