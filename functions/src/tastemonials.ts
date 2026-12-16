import * as crypto from "node:crypto";
import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { defineSecret } from "firebase-functions/params";
import * as admin from "firebase-admin";

const tastemonialsAdminPasscodeParam = defineSecret(
  "TASTEMONIALS_ADMIN_PASSCODE"
);

const COLLECTION_NAME = "siteContent";
const DOC_ID = "tastemonials";
const MAX_ITEMS = 50;
const TOKEN_TTL_SECONDS = 43200; // 12 hours

const PRODUCTION_ORIGINS = new Set([
  "https://loubites.ca",
  "https://www.loubites.ca",
  "https://lou-bites.web.app",
  "https://lou-bites.firebaseapp.com",
]);

const PREVIEW_CHANNEL_ORIGIN_PATTERN =
  /^https:\/\/lou-bites--[a-z0-9-]+\.web\.app$/;

const ALLOWED_ORIGINS = new Set([
  ...PRODUCTION_ORIGINS,
  "http://localhost:5000",
  "http://127.0.0.1:5000",
  "http://localhost:5050",
  "http://127.0.0.1:5050",
  "http://localhost:8765",
  "http://127.0.0.1:8765",
]);

export interface TastemonialItem {
  id: string;
  quote: string;
  quoteEs?: string;
  author: string;
  flavor?: string;
  published: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface TastemonialsDocument {
  version: 1;
  updatedAt: string;
  seeded?: boolean;
  items: TastemonialItem[];
}

export interface SanitizedTastemonialFields {
  quote: string;
  quoteEs?: string;
  author: string;
  flavor?: string;
  published: boolean;
}

const SEED_TIMESTAMP = "2026-12-01T00:00:00.000Z";

export const DEFAULT_TASTEMONIALS: TastemonialItem[] = [
  {
    id: "tm_seed_01",
    quote:
      "The Brown Butter Chocolate Chip is unreal — crisp caramelized edges, molten chocolate in the middle, and that flaky sea salt finishes every bite.",
    quoteEs:
      "La Brown Butter Chocolate Chip es increíble: bordes dorados y crocantes, centro suave lleno de chocolate y ese toque final de sal marina.",
    author: "Sarah M.",
    flavor: "Brown Butter Chocolate Chip",
    published: true,
    order: 0,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "tm_seed_02",
    quote:
      "I am diabetic and usually skip bakery desserts, but the No Sugar Added Double Chocolate tastes like a rich fudgy brownie without any weird aftertaste.",
    quoteEs:
      "Soy diabético y normalmente evito los postres de panadería, pero la Double Chocolate Sin Azúcar Añadida sabe a un brownie intenso y sin resabios.",
    author: "David K.",
    flavor: "Double Chocolate",
    published: true,
    order: 1,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "tm_seed_03",
    quote:
      "Brought a Build-Your-Own 6-Pack to a West End dinner party and every single cookie vanished in ten minutes. Warm, generous 5 oz cookies made with real butter.",
    quoteEs:
      "Llevé una caja de 6 galletas a una cena en el West End y desaparecieron en diez minutos. Enormes de 5 oz y hechas con mantequilla de verdad.",
    author: "Elena R.",
    flavor: "Cookie Monster",
    published: true,
    order: 2,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "tm_seed_04",
    quote:
      "That velvety pistachio cream swirl on the Pistachio Dream cookie is next level. Easily the best gourmet cookie in Vancouver right now.",
    quoteEs:
      "Ese remolino de crema de pistacho en la Pistachio Dream está a otro nivel. Sin duda la mejor galleta gourmet de Vancouver.",
    author: "Marcus T.",
    flavor: "Pistachio Dream",
    published: true,
    order: 3,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "tm_seed_05",
    quote:
      "Ordered the Oat & Date Chocolate Loaf and Roasted Yam Brownies for Sunday brunch — naturally sweet, super moist, and our gluten-free guests loved them.",
    quoteEs:
      "Pedimos el Oat & Date Chocolate Loaf y los Roasted Yam Brownies para el brunch del domingo: naturalmente dulces, húmedos y perfectos sin gluten.",
    author: "Priya S.",
    flavor: "Oat & Date Chocolate Loaf",
    published: true,
    order: 4,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];

export interface AuthRateLimitRecord {
  count?: number;
  windowStartMs?: number;
  lockedUntilMs?: number;
}

const RATE_LIMIT_COLLECTION = "securityRateLimits";
const AUTH_MAX_FAILURES = 5;
const AUTH_WINDOW_MS = 15 * 60 * 1000;

export function evaluateAuthRateLimit(
  record: AuthRateLimitRecord | null,
  nowMs = Date.now()
): { blocked: boolean; retryAfterSeconds: number } {
  if (!record) return { blocked: false, retryAfterSeconds: 0 };
  if (
    typeof record.lockedUntilMs === "number" &&
    record.lockedUntilMs > nowMs
  ) {
    return {
      blocked: true,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((record.lockedUntilMs - nowMs) / 1000)
      ),
    };
  }
  if (
    typeof record.windowStartMs === "number" &&
    nowMs - record.windowStartMs < AUTH_WINDOW_MS &&
    typeof record.count === "number" &&
    record.count >= AUTH_MAX_FAILURES
  ) {
    const remainingMs = record.windowStartMs + AUTH_WINDOW_MS - nowMs;
    return {
      blocked: true,
      retryAfterSeconds: Math.max(1, Math.ceil(remainingMs / 1000)),
    };
  }
  return { blocked: false, retryAfterSeconds: 0 };
}

function getAuthRateLimitDocId(
  req: { headers: Record<string, unknown>; ip?: string },
  pepper: string
): string {
  const forwarded = req.headers["x-forwarded-for"];
  const rawIp =
    typeof forwarded === "string" && forwarded.trim()
      ? forwarded.split(",")[0].trim()
      : req.ip || "unknown";
  const digest = crypto
    .createHash("sha256")
    .update(`${pepper}:${rawIp}`)
    .digest("hex");
  return `auth_${digest}`;
}

async function checkAuthRateLimit(
  docId: string
): Promise<{ blocked: boolean; retryAfterSeconds: number }> {
  if (isFirestoreUnavailableInEmulator()) {
    return { blocked: false, retryAfterSeconds: 0 };
  }
  const snap = await admin
    .firestore()
    .collection(RATE_LIMIT_COLLECTION)
    .doc(docId)
    .get();
  if (!snap.exists) return { blocked: false, retryAfterSeconds: 0 };
  return evaluateAuthRateLimit(
    snap.data() as AuthRateLimitRecord,
    Date.now()
  );
}

async function recordAuthFailure(
  docId: string
): Promise<{ blocked: boolean; retryAfterSeconds: number }> {
  if (isFirestoreUnavailableInEmulator()) {
    return { blocked: false, retryAfterSeconds: 0 };
  }
  const ref = admin.firestore().collection(RATE_LIMIT_COLLECTION).doc(docId);
  const nowMs = Date.now();
  return admin.firestore().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists ? (snap.data() as AuthRateLimitRecord) : null;
    const withinWindow =
      data &&
      typeof data.windowStartMs === "number" &&
      nowMs - data.windowStartMs < AUTH_WINDOW_MS;

    const nextCount = withinWindow && typeof data?.count === "number"
      ? data.count + 1
      : 1;
    const windowStartMs = withinWindow && data?.windowStartMs
      ? data.windowStartMs
      : nowMs;
    const lockedUntilMs =
      nextCount >= AUTH_MAX_FAILURES ? nowMs + AUTH_WINDOW_MS : 0;

    tx.set(ref, {
      count: nextCount,
      windowStartMs,
      lockedUntilMs,
      updatedAt: new Date(nowMs).toISOString(),
    });

    if (lockedUntilMs > nowMs) {
      return {
        blocked: true,
        retryAfterSeconds: Math.ceil(AUTH_WINDOW_MS / 1000),
      };
    }
    return { blocked: false, retryAfterSeconds: 0 };
  });
}

async function clearAuthRateLimit(docId: string): Promise<void> {
  if (isFirestoreUnavailableInEmulator()) return;
  await admin
    .firestore()
    .collection(RATE_LIMIT_COLLECTION)
    .doc(docId)
    .delete()
    .catch(() => {});
}

export function getAdminPasscode(): string {
  try {
    return (
      process.env.TASTEMONIALS_ADMIN_PASSCODE ||
      tastemonialsAdminPasscodeParam.value() ||
      ""
    ).trim();
  } catch {
    return (process.env.TASTEMONIALS_ADMIN_PASSCODE || "").trim();
  }
}

export function verifyPasscode(candidate: string, expected: string): boolean {
  if (
    typeof candidate !== "string" ||
    typeof expected !== "string" ||
    !candidate.trim() ||
    !expected.trim()
  ) {
    return false;
  }
  const digestA = crypto.createHash("sha256").update(candidate.trim()).digest();
  const digestB = crypto.createHash("sha256").update(expected.trim()).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function createAdminToken(
  secret: string,
  nowMs = Date.now()
): string {
  const iat = Math.floor(nowMs / 1000);
  const exp = iat + TOKEN_TTL_SECONDS;
  const payloadB64 = Buffer.from(JSON.stringify({ iat, exp }), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifyAdminToken(
  token: string,
  secret: string,
  nowMs = Date.now()
): boolean {
  if (
    typeof token !== "string" ||
    typeof secret !== "string" ||
    !token.trim() ||
    !secret.trim()
  ) {
    return false;
  }
  const parts = token.trim().split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest();
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(sigB64, "base64url");
  } catch {
    return false;
  }
  if (actualSig.length !== expectedSig.length) return false;
  if (!crypto.timingSafeEqual(actualSig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { exp?: unknown };
    const nowSec = Math.floor(nowMs / 1000);
    return (
      typeof parsed.exp === "number" &&
      Number.isFinite(parsed.exp) &&
      parsed.exp > nowSec
    );
  } catch {
    return false;
  }
}

/**
 * Formats an attribution into `Firstname L.` (or single name if no initial supplied).
 */
export function formatAuthorName(
  rawFirstOrAuthor: unknown,
  rawLastInitial?: unknown
): string | null {
  if (typeof rawFirstOrAuthor !== "string") return null;
  const cleanedPrimary = rawFirstOrAuthor
    .replace(/\s+/g, " ")
    .trim();
  if (!cleanedPrimary) return null;

  if (typeof rawLastInitial === "string" && rawLastInitial.trim()) {
    const first = cleanedPrimary.replace(/\.+$/, "").trim();
    const initialLetters = rawLastInitial.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, "");
    if (first.length < 2 || first.length > 40 || !initialLetters) {
      return null;
    }
    const formatted = `${first} ${initialLetters[0].toUpperCase()}.`;
    return formatted.length <= 50 ? formatted : null;
  }

  // Single string input: handle "Sarah Miller", "Sarah M", "Sarah M.", "Sarah.M", or "Sarah"
  const tokens = cleanedPrimary
    .replace(/\./g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);

  if (tokens.length === 0) return null;
  if (tokens.length === 1) {
    const single = tokens[0];
    return single.length >= 2 && single.length <= 40 ? single : null;
  }

  const first = tokens[0];
  const lastToken = tokens[tokens.length - 1];
  const initialMatch = lastToken.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/);
  if (first.length < 2 || first.length > 40 || !initialMatch) return null;
  const formatted = `${first} ${initialMatch[0].toUpperCase()}.`;
  return formatted.length <= 50 ? formatted : null;
}

export function sanitizeTastemonialInput(
  raw: unknown
): { ok: true; value: SanitizedTastemonialFields } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const obj = raw as Record<string, unknown>;

  const quote = typeof obj.quote === "string" ? obj.quote.trim() : "";
  if (quote.length < 5 || quote.length > 360) {
    return {
      ok: false,
      error: "English quote must be between 5 and 360 characters.",
    };
  }

  const quoteEsRaw = typeof obj.quoteEs === "string" ? obj.quoteEs.trim() : "";
  if (quoteEsRaw.length > 360) {
    return {
      ok: false,
      error: "Spanish quote must be 360 characters or fewer.",
    };
  }

  const author = formatAuthorName(
    obj.firstName !== undefined ? obj.firstName : obj.author,
    obj.lastInitial
  );
  if (!author) {
    return {
      ok: false,
      error:
        "Author must include a valid first name (and optional last initial).",
    };
  }

  const flavorRaw = typeof obj.flavor === "string" ? obj.flavor.trim() : "";
  if (flavorRaw.length > 80) {
    return {
      ok: false,
      error: "Flavor name must be 80 characters or fewer.",
    };
  }

  const published =
    typeof obj.published === "boolean" ? obj.published : true;

  return {
    ok: true,
    value: {
      quote,
      ...(quoteEsRaw ? { quoteEs: quoteEsRaw } : {}),
      author,
      ...(flavorRaw ? { flavor: flavorRaw } : {}),
      published,
    },
  };
}

function normalizeStoredItems(rawItems: unknown): TastemonialItem[] {
  if (!Array.isArray(rawItems)) return [];
  const out: TastemonialItem[] = [];
  for (const entry of rawItems) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const sanitized = sanitizeTastemonialInput(obj);
    if (!sanitized.ok) continue;
    const id =
      typeof obj.id === "string" && /^[A-Za-z0-9_-]{3,40}$/.test(obj.id)
        ? obj.id
        : `tm_${crypto.randomBytes(6).toString("hex")}`;
    const createdAt =
      typeof obj.createdAt === "string" && obj.createdAt.trim()
        ? obj.createdAt
        : SEED_TIMESTAMP;
    const updatedAt =
      typeof obj.updatedAt === "string" && obj.updatedAt.trim()
        ? obj.updatedAt
        : createdAt;

    out.push({
      id,
      ...sanitized.value,
      order: out.length,
      createdAt,
      updatedAt,
    });
    if (out.length >= MAX_ITEMS) break;
  }
  return out;
}

function isAllowedOrigin(origin: string): boolean {
  if (
    ALLOWED_ORIGINS.has(origin) ||
    PREVIEW_CHANNEL_ORIGIN_PATTERN.test(origin)
  ) {
    return true;
  }
  if (process.env.FUNCTIONS_EMULATOR === "true") {
    try {
      const parsed = new URL(origin);
      return (
        parsed.protocol === "http:" &&
        (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
      );
    } catch {
      return false;
    }
  }
  return false;
}

function applyCors(
  req: { headers: Record<string, unknown> },
  res: { setHeader: (name: string, value: string) => void }
): void {
  const origin =
    typeof req.headers.origin === "string" ? req.headers.origin : "";
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
}

function isFirestoreUnavailableInEmulator(): boolean {
  return (
    process.env.FUNCTIONS_EMULATOR === "true" &&
    !process.env.FIRESTORE_EMULATOR_HOST
  );
}

function getBearerToken(req: { headers: Record<string, unknown> }): string {
  const auth = req.headers.authorization;
  if (typeof auth !== "string") return "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : "";
}

function extractSubPath(rawPath: string): string {
  const withoutQuery = rawPath.split("?")[0] || "/";
  const stripped = withoutQuery.replace(/^\/api\/tastemonials\/?/i, "/");
  return stripped.startsWith("/") ? stripped : `/${stripped}`;
}

async function readTastemonialsDoc(): Promise<TastemonialsDocument> {
  if (isFirestoreUnavailableInEmulator()) {
    return {
      version: 1,
      updatedAt: SEED_TIMESTAMP,
      seeded: true,
      items: DEFAULT_TASTEMONIALS.map((i) => ({ ...i })),
    };
  }

  const snap = await admin
    .firestore()
    .collection(COLLECTION_NAME)
    .doc(DOC_ID)
    .get();

  if (!snap.exists) {
    return {
      version: 1,
      updatedAt: SEED_TIMESTAMP,
      seeded: true,
      items: DEFAULT_TASTEMONIALS.map((i) => ({ ...i })),
    };
  }

  const data = snap.data() || {};
  return {
    version: 1,
    updatedAt:
      typeof data.updatedAt === "string"
        ? data.updatedAt
        : new Date().toISOString(),
    seeded: false,
    items: normalizeStoredItems(data.items),
  };
}

async function mutateTastemonialsDoc<T>(
  mutator: (currentItems: TastemonialItem[], nowIso: string) => {
    items: TastemonialItem[];
    result: T;
  }
): Promise<{ document: TastemonialsDocument; result: T }> {
  const db = admin.firestore();
  const docRef = db.collection(COLLECTION_NAME).doc(DOC_ID);
  const nowIso = new Date().toISOString();

  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    const baseItems = snap.exists
      ? normalizeStoredItems(snap.data()?.items)
      : DEFAULT_TASTEMONIALS.map((i) => ({ ...i }));

    const mutated = mutator(baseItems, nowIso);
    const reindexed = mutated.items.slice(0, MAX_ITEMS).map((item, idx) => ({
      ...item,
      order: idx,
    }));

    tx.set(docRef, {
      version: 1,
      updatedAt: nowIso,
      items: reindexed,
    });

    return {
      document: {
        version: 1 as const,
        updatedAt: nowIso,
        seeded: false,
        items: reindexed,
      },
      result: mutated.result,
    };
  });

  return result;
}

export const tastemonialsApi = onRequest(
  {
    region: "us-central1",
    cpu: "gcf_gen1",
    timeoutSeconds: 30,
    maxInstances: 10,
    secrets: [tastemonialsAdminPasscodeParam],
  },
  async (req, res) => {
    applyCors(req, res);
    if (req.method === "OPTIONS") {
      res.status(204).send("");
      return;
    }

    const subPath = extractSubPath(req.path || "/");

    try {
      // POST /auth -> exchange passcode for 12-hour HMAC bearer token
      if (req.method === "POST" && subPath === "/auth") {
        const expected = getAdminPasscode();
        if (!expected) {
          res.status(503).json({
            error: "Admin passcode is not configured on the server yet.",
          });
          return;
        }
        const rateLimitDocId = getAuthRateLimitDocId(req, expected);
        const rateStatus = await checkAuthRateLimit(rateLimitDocId);
        if (rateStatus.blocked) {
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("Retry-After", String(rateStatus.retryAfterSeconds));
          res.status(429).json({
            error: "Too many failed attempts. Please try again later.",
          });
          return;
        }

        const body =
          req.body && typeof req.body === "object"
            ? (req.body as Record<string, unknown>)
            : {};
        const candidate =
          typeof body.passcode === "string" ? body.passcode : "";

        if (!verifyPasscode(candidate, expected)) {
          const failureOutcome = await recordAuthFailure(rateLimitDocId);
          await new Promise((resolve) => setTimeout(resolve, 350));
          res.setHeader("Cache-Control", "no-store");
          if (failureOutcome.blocked) {
            res.setHeader(
              "Retry-After",
              String(failureOutcome.retryAfterSeconds)
            );
            res.status(429).json({
              error: "Too many failed attempts. Please try again later.",
            });
            return;
          }
          res.status(401).json({ error: "Invalid passcode." });
          return;
        }

        await clearAuthRateLimit(rateLimitDocId);
        const token = createAdminToken(expected);
        res.setHeader("Cache-Control", "no-store");
        res.status(200).json({
          ok: true,
          token,
          expiresInSeconds: TOKEN_TTL_SECONDS,
        });
        return;
      }

      // GET / -> public published tasty-monials JSON (or full list for authenticated admin)
      if (req.method === "GET" && (subPath === "/" || subPath === "")) {
        const includeDrafts =
          req.query.all === "1" || req.query.includeDrafts === "true";

        if (includeDrafts) {
          const expected = getAdminPasscode();
          const token = getBearerToken(req);
          if (!expected || !verifyAdminToken(token, expected)) {
            res.setHeader("Cache-Control", "no-store");
            res.status(401).json({ error: "Admin authentication required." });
            return;
          }
          const doc = await readTastemonialsDoc();
          res.setHeader("Cache-Control", "no-store");
          res.status(200).json(doc);
          return;
        }

        const doc = await readTastemonialsDoc();
        res.setHeader(
          "Cache-Control",
          "public, max-age=60, stale-while-revalidate=300"
        );
        res.status(200).json({
          version: doc.version,
          updatedAt: doc.updatedAt,
          seeded: Boolean(doc.seeded),
          items: doc.items.filter((item) => item.published),
        });
        return;
      }

      // All write operations require valid admin bearer token
      const expected = getAdminPasscode();
      const token = getBearerToken(req);
      if (!expected) {
        res.status(503).json({
          error: "Admin passcode is not configured on the server yet.",
        });
        return;
      }
      if (!verifyAdminToken(token, expected)) {
        res.setHeader("Cache-Control", "no-store");
        res.status(401).json({ error: "Admin session expired or invalid." });
        return;
      }

      if (isFirestoreUnavailableInEmulator()) {
        res.status(503).json({
          error:
            "Firestore emulator is not running; start emulate:full to persist admin writes.",
        });
        return;
      }

      res.setHeader("Cache-Control", "no-store");

      // POST / -> create a new tasty-monial
      if (req.method === "POST" && (subPath === "/" || subPath === "")) {
        const sanitized = sanitizeTastemonialInput(req.body);
        if (!sanitized.ok) {
          res.status(400).json({ error: sanitized.error });
          return;
        }

        const outcome = await mutateTastemonialsDoc((items, nowIso) => {
          if (items.length >= MAX_ITEMS) {
            throw new Error(`MAX_ITEMS_REACHED`);
          }
          const created: TastemonialItem = {
            id: `tm_${crypto.randomBytes(6).toString("hex")}`,
            ...sanitized.value,
            order: items.length,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          return {
            items: [...items, created],
            result: created,
          };
        }).catch((err: unknown) => {
          if (err instanceof Error && err.message === "MAX_ITEMS_REACHED") {
            return null;
          }
          throw err;
        });

        if (!outcome) {
          res.status(400).json({
            error: `Maximum of ${MAX_ITEMS} tasty-monials reached.`,
          });
          return;
        }

        res.status(201).json({
          item: outcome.result,
          document: outcome.document,
        });
        return;
      }

      // PUT /bulk -> replace or reorder full array
      if (req.method === "PUT" && subPath === "/bulk") {
        const body =
          req.body && typeof req.body === "object"
            ? (req.body as Record<string, unknown>)
            : {};
        if (!Array.isArray(body.items)) {
          res.status(400).json({ error: "Expected an `items` array." });
          return;
        }
        if (body.items.length > MAX_ITEMS) {
          res.status(400).json({
            error: `Maximum of ${MAX_ITEMS} tasty-monials allowed.`,
          });
          return;
        }

        const validated: Array<{
          id?: string;
          createdAt?: string;
          fields: SanitizedTastemonialFields;
        }> = [];
        for (let i = 0; i < body.items.length; i += 1) {
          const rawEntry = body.items[i];
          const resCheck = sanitizeTastemonialInput(rawEntry);
          if (!resCheck.ok) {
            res.status(400).json({
              error: `Item ${i + 1}: ${resCheck.error}`,
            });
            return;
          }
          const obj = rawEntry as Record<string, unknown>;
          const id =
            typeof obj.id === "string" && /^[A-Za-z0-9_-]{3,40}$/.test(obj.id)
              ? obj.id
              : undefined;
          const createdAt =
            typeof obj.createdAt === "string" && obj.createdAt.trim()
              ? obj.createdAt
              : undefined;
          validated.push({ id, createdAt, fields: resCheck.value });
        }

        const outcome = await mutateTastemonialsDoc((existing, nowIso) => {
          const existingMap = new Map(existing.map((i) => [i.id, i]));
          const nextItems: TastemonialItem[] = validated.map((entry, idx) => {
            const prev = entry.id ? existingMap.get(entry.id) : undefined;
            const id = entry.id || `tm_${crypto.randomBytes(6).toString("hex")}`;
            return {
              id,
              ...entry.fields,
              order: idx,
              createdAt: prev?.createdAt || entry.createdAt || nowIso,
              updatedAt: nowIso,
            };
          });
          return { items: nextItems, result: nextItems.length };
        });

        res.status(200).json({ document: outcome.document });
        return;
      }

      // PUT /:id -> update existing item (supports partial updates like { published })
      const idMatch = subPath.match(/^\/([A-Za-z0-9_-]{3,40})$/);
      if (req.method === "PUT" && idMatch) {
        const targetId = idMatch[1];
        const body =
          req.body && typeof req.body === "object"
            ? (req.body as Record<string, unknown>)
            : {};

        const outcome = await mutateTastemonialsDoc((items, nowIso) => {
          const idx = items.findIndex((i) => i.id === targetId);
          if (idx === -1) {
            return { items, result: null as TastemonialItem | null };
          }
          const existing = items[idx];
          const mergedCandidate = {
            quote: body.quote !== undefined ? body.quote : existing.quote,
            quoteEs:
              body.quoteEs !== undefined
                ? body.quoteEs
                : existing.quoteEs || "",
            ...(body.firstName !== undefined
              ? {
                  firstName: body.firstName,
                  lastInitial: body.lastInitial,
                }
              : {
                  author:
                    body.author !== undefined ? body.author : existing.author,
                }),
            flavor:
              body.flavor !== undefined ? body.flavor : existing.flavor || "",
            published:
              body.published !== undefined
                ? body.published
                : existing.published,
          };

          const sanitized = sanitizeTastemonialInput(mergedCandidate);
          if (!sanitized.ok) {
            throw new Error(`VALIDATION:${sanitized.error}`);
          }

          const updated: TastemonialItem = {
            id: existing.id,
            ...sanitized.value,
            order: idx,
            createdAt: existing.createdAt,
            updatedAt: nowIso,
          };
          const next = [...items];
          next[idx] = updated;
          return { items: next, result: updated };
        }).catch((err: unknown) => {
          if (err instanceof Error && err.message.startsWith("VALIDATION:")) {
            return {
              validationError: err.message.slice("VALIDATION:".length),
            };
          }
          throw err;
        });

        if ("validationError" in outcome) {
          res.status(400).json({ error: outcome.validationError });
          return;
        }
        if (!outcome.result) {
          res.status(404).json({ error: "Tasty-monial not found." });
          return;
        }

        res.status(200).json({
          item: outcome.result,
          document: outcome.document,
        });
        return;
      }

      // DELETE /:id -> remove existing item
      if (req.method === "DELETE" && idMatch) {
        const targetId = idMatch[1];
        const outcome = await mutateTastemonialsDoc((items) => {
          const idx = items.findIndex((i) => i.id === targetId);
          if (idx === -1) {
            return { items, result: false };
          }
          const next = items.filter((i) => i.id !== targetId);
          return { items: next, result: true };
        });

        if (!outcome.result) {
          res.status(404).json({ error: "Tasty-monial not found." });
          return;
        }

        res.status(200).json({
          deletedId: targetId,
          document: outcome.document,
        });
        return;
      }

      res.status(404).json({ error: "Route not found." });
    } catch (err: unknown) {
      logger.error("tastemonialsApi error:", err);
      res.status(500).json({ error: "Internal server error." });
    }
  }
);
