// config/wild-wolves.ts
// Fuente única de verdad para Wild Wolves EDOMEX (Generación 2027)
// Mensajería con presupuesto $0: únicamente enlaces wa.me (sin APIs de pago).

export type BranchKey =
  | "EL_TENAYO"
  | "EDEN_JUVENTINO_ROSAS"
  | "CAMPOS_REVOLUCION";

export interface BranchConfig {
  key: BranchKey;
  slug: string;
  name: string;
  shortName: string;
  city: string;
  address: string;
  reference: string;
  isOutdoor: boolean;
  enabled: boolean;
  trialDates: readonly string[];
  mapsUrl: string | null;
}

// Tarifas centralizadas (alineadas con public.plans en Supabase)
export const DROP_IN_PRICE_MXN = 60;
export const PER_CLASS_MONTHLY_MXN = 40;
export const MONTHLY_CLASSES = 12;
export const MONTHLY_PRICE_MXN = PER_CLASS_MONTHLY_MXN * MONTHLY_CLASSES; // 480
export const FAMILY_DISCOUNT_PCT = 10;
export const PAYMENT_DUE_DAYS_BEFORE_MONTH = 5;

// WhatsApp Business oficial (reemplaza cualquier 5522427769 o número previo)
export const WHATSAPP_BUSINESS_E164 = "527202819563";
export const WHATSAPP_BUSINESS_DISPLAY = "52 720 281 9563";

// QR real (renderizar con react-qr-code; prohibido usar el QR base64 de Stitch)
export const QR_TARGET_URL = "https://wild-wolves-academy.vercel.app";

// Logo oficial intacto (solo lectura; prohibido usar image_1.png de Stitch)
// NOTA: el archivo original subido en Turno 1 es JPEG (528,433 bytes,
// SHA-256: 878ECC30FF8BD73724B8DA94A1C2F6E5034B54E4910CE58D390F809E8114A9FB).
export const OFFICIAL_LOGO_PATH = "/brand/wild-wolves-edomex-logo.png" as const;

export const BRANCHES: Record<BranchKey, BranchConfig> = {
  EL_TENAYO: {
    key: "EL_TENAYO",
    slug: "el-tenayo",
    name: "Sede El Tenayo",
    shortName: "El Tenayo",
    city: "Tlalnepantla de Baz, Edo. Méx.",
    address: "Av. Alfredo del Mazo Vélez, C.P. 54140, El Tenayo",
    reference: 'Canchas junto a Clínica Veterinaria "Huellitas" (DIF)',
    isOutdoor: true,
    enabled: true,
    trialDates: ["2027-01-18", "2027-01-20", "2027-01-22"],
    mapsUrl: null,
  },
  EDEN_JUVENTINO_ROSAS: {
    key: "EDEN_JUVENTINO_ROSAS",
    slug: "eden-juventino-rosas",
    name: "Sede Edén Juventino Rosas",
    shortName: "Edén",
    city: "Ciudad de México",
    address: "Por confirmar al autorizar permisos",
    reference: "Pendiente de confirmación de permisos",
    isOutdoor: true,
    enabled: false,
    trialDates: [],
    mapsUrl: null,
  },
  CAMPOS_REVOLUCION: {
    key: "CAMPOS_REVOLUCION",
    slug: "campos-revolucion",
    name: "Sede Campos Revolución",
    shortName: "Campos Revolución",
    city: "Ciudad de México",
    address: "Por confirmar al autorizar permisos",
    reference: "Pendiente de confirmación de permisos",
    isOutdoor: true,
    enabled: false,
    trialDates: [],
    mapsUrl: null,
  },
} as const;

export const ACTIVE_BRANCH_KEYS = (Object.keys(BRANCHES) as BranchKey[]).filter(
  (key) => BRANCHES[key].enabled
);

export const WILD_WOLVES = {
  name: "Wild Wolves EDOMEX",
  tagline: "De cero a experto — Conviértete en el jugador que quieres ser",
  activeBranch: BRANCHES.EL_TENAYO,
  branches: BRANCHES,
  schedule: "Lunes, Miércoles y Viernes",
  trialDates: BRANCHES.EL_TENAYO.trialDates,
  trialDatesText: "Lunes 18, miércoles 20 y viernes 22 de enero de 2027",
  pricing: {
    dropInMxn: DROP_IN_PRICE_MXN,
    perClassMxn: PER_CLASS_MONTHLY_MXN,
    monthlyClasses: MONTHLY_CLASSES,
    monthlyMxn: MONTHLY_PRICE_MXN,
    familyDiscountPct: FAMILY_DISCOUNT_PCT,
    dueDaysBeforeMonth: PAYMENT_DUE_DAYS_BEFORE_MONTH,
  },
  whatsapp: {
    display: WHATSAPP_BUSINESS_DISPLAY,
    e164: WHATSAPP_BUSINESS_E164,
    baseUrl: `https://wa.me/${WHATSAPP_BUSINESS_E164}`,
  },
  qrTargetUrl: QR_TARGET_URL,
  logoPath: OFFICIAL_LOGO_PATH,
  colors: {
    navy: "#0F172A",
    surface: "#1E293B",
    elevated: "#334155",
    orange: "#F97316",
    gold: "#F59E0B",
  },
} as const;

/** Genera enlace wa.me gratuito ($0 MXN) con mensaje codificado. */
export function buildWhatsAppUrl(message?: string): string {
  const base = WILD_WOLVES.whatsapp.baseUrl;
  if (!message || !message.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}
