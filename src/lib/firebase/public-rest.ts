import { MOCK_LOTS, type LotItem } from "@/lib/mock-data";

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

export interface PublicPlatformConfig {
  app_name: string;
  location: string;
  support_phone: string;
  support_email: string;
}

function getFirestoreRestBase(): string | null {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) return null;
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
}

function decodeValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return val.doubleValue;
  if ("booleanValue" in val) return val.booleanValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    return (val.arrayValue?.values || []).map((v) => decodeValue(v));
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeDocument<T>(doc: FirestoreDocument): T & { id: string } {
  const id = doc.name ? doc.name.split("/").pop() || "" : "";
  const out: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = decodeValue(v);
  }
  return out as T & { id: string };
}

function mergePublicLots(remoteLots: LotItem[]): LotItem[] {
  const remoteById = new Map(remoteLots.map((lot) => [lot.id, lot]));
  const mockIds = new Set(MOCK_LOTS.map((lot) => lot.id));

  const extraRemoteLots = remoteLots.filter((lot) => !mockIds.has(lot.id));
  const mergedBaseLots = MOCK_LOTS.map(
    (mockLot) => remoteById.get(mockLot.id) ?? mockLot
  );

  return [...extraRemoteLots, ...mergedBaseLots].filter(
    (lot) => lot.status !== ("rascunho" as string)
  );
}

/** Fetches public non-draft lots directly via Firestore REST API without loading Firebase JS SDK. */
export async function fetchPublicLotsRest(): Promise<LotItem[] | null> {
  const base = getFirestoreRestBase();
  if (!base) return null;

  try {
    const res = await fetch(`${base}:runQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "lots" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "status" },
              op: "IN",
              value: {
                arrayValue: {
                  values: [
                    { stringValue: "aberto" },
                    { stringValue: "em_curso" },
                    { stringValue: "concluido" },
                  ],
                },
              },
            },
          },
        },
      }),
    });

    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ document?: FirestoreDocument }>;
    const docs = rows
      .map((r) => r.document)
      .filter((d): d is FirestoreDocument => Boolean(d?.fields));

    if (docs.length === 0) return null;
    const remoteLots = docs.map((d) => decodeDocument<LotItem>(d));
    return mergePublicLots(remoteLots);
  } catch {
    return null;
  }
}

/** Fetches a single lot document via Firestore REST API. */
export async function fetchPublicLotByIdRest(
  lotId: string
): Promise<LotItem | null> {
  const base = getFirestoreRestBase();
  if (!base) return null;

  try {
    const res = await fetch(`${base}/lots/${encodeURIComponent(lotId)}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const doc = (await res.json()) as FirestoreDocument;
    if (!doc.fields) return null;
    return decodeDocument<LotItem>(doc);
  } catch {
    return null;
  }
}

let cachedConfigPromise: Promise<PublicPlatformConfig | null> | null = null;

/** Fetches public platform configuration via Firestore REST API once per session. */
export function fetchPublicPlatformConfigRest(): Promise<PublicPlatformConfig | null> {
  if (cachedConfigPromise) return cachedConfigPromise;

  const base = getFirestoreRestBase();
  if (!base) return Promise.resolve(null);

  cachedConfigPromise = fetch(`${base}/lot_results/_platform_config`, {
    cache: "no-store",
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const doc = (await res.json()) as FirestoreDocument;
      if (!doc.fields) return null;
      return decodeDocument<PublicPlatformConfig>(doc);
    })
    .catch(() => null);

  return cachedConfigPromise;
}
