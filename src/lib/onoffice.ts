import crypto from "crypto";

const API_URL = process.env.ONOFFICE_API_URL ?? "https://api.onoffice.de/api/latest/api.php";
const TOKEN = process.env.ONOFFICE_API_TOKEN ?? "";
const SECRET = process.env.ONOFFICE_API_SECRET ?? "";

export type OnOfficeAction = {
  actionid: string;
  resourceid?: string;
  identifier?: string;
  resourcetype: string;
  parameters: Record<string, unknown>;
};

/**
 * HMAC v2 signature per onOffice API docs (apidoc.onoffice.de/?p=787):
 * fields timestamp + token + resourcetype + actionid, concatenated with no
 * separator, HMAC-SHA256 with the API user's secret, base64-encoded.
 */
function signAction(timestamp: number, actionid: string, resourcetype: string): string {
  const fields = `${timestamp}${TOKEN}${resourcetype}${actionid}`;
  return crypto.createHmac("sha256", SECRET).update(fields).digest("base64");
}

export async function callOnOffice(actions: OnOfficeAction[]) {
  if (!TOKEN || !SECRET) {
    throw new Error(
      "onOffice API-Zugangsdaten fehlen (ONOFFICE_API_TOKEN / ONOFFICE_API_SECRET in .env.local setzen)"
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);

  const body = {
    token: TOKEN,
    request: {
      actions: actions.map((action, index) => ({
        actionid: action.actionid,
        resourceid: action.resourceid ?? "",
        identifier: action.identifier ?? String(index),
        resourcetype: action.resourcetype,
        timestamp,
        hmac: signAction(timestamp, action.actionid, action.resourcetype),
        hmac_version: 2,
        parameters: action.parameters,
      })),
    },
  };

  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`onOffice API HTTP ${res.status}`);
  }

  const json = await res.json();

  // Per-action errors sit inside response.results[n].status – the top-level
  // wrapper has no status field in the onOffice API.
  const results: Array<{ status?: { code?: number; message?: string } }> =
    json?.response?.results ?? [];
  for (const result of results) {
    const code = result?.status?.code ?? 200;
    if (code >= 300) {
      throw new Error(`onOffice API Aktionsfehler (${code}): ${result?.status?.message ?? ""}`);
    }
  }

  return json;
}

const READ = "urn:onoffice-de-ns:smart:2.5:smartml:action:read";
const CREATE = "urn:onoffice-de-ns:smart:2.5:smartml:action:create";

// Standardfelder fürs Expose - bei Bedarf einfach erweitern/kürzen.
export const ESTATE_FIELDS = [
  "objekttitel",
  "objektbeschreibung",
  "lage",
  "ausstatt_beschr",
  "kaufpreis",
  "kaltmiete",
  "nebenkosten",
  "wohnflaeche",
  "grundstuecksflaeche",
  "zimmer",
  "baujahr",
  "strasse",
  "hausnummer",
  "plz",
  "ort",
  "laengengrad",
  "breitengrad",
  "objekttyp",
  "vermarktungsart",
];

export async function fetchEstate(estateId: string) {
  const json = await callOnOffice([
    {
      actionid: READ,
      resourcetype: "estate",
      identifier: "estate",
      parameters: {
        data: ESTATE_FIELDS,
        filterid: 0,
        filter: { Id: [{ op: "=", val: estateId }] },
      },
    },
  ]);

  const record = json?.response?.results?.[0]?.data?.records?.[0];
  if (!record) {
    throw new Error("Objekt nicht gefunden");
  }
  return { id: record.id as string, fields: record.elements as Record<string, unknown> };
}

export async function fetchEstateImages(estateId: string) {
  const json = await callOnOffice([
    {
      actionid: READ,
      resourcetype: "estatefile",
      identifier: "estatefile",
      parameters: {
        estateid: estateId,
        categories: ["Titelbild", "Foto"],
        limit: 30,
      },
    },
  ]);
  const results = json?.response?.results?.[0]?.data?.records ?? [];
  return results as Array<{ id: string; elements: Record<string, unknown> }>;
}

/**
 * Legt eine Aktivität am Adressdatensatz an - z.B. "Expose angesehen" oder
 * eine Zusammenfassung der genutzten Filter.
 */
export async function createActivity(addressId: string, estateId: string, note: string) {
  await callOnOffice([
    {
      actionid: CREATE,
      resourcetype: "activity",
      identifier: "activity",
      parameters: {
        Textbaustein: 0,
        Bemerkung: note,
        activityDate: new Date().toISOString().slice(0, 10),
        relatedAddress: [addressId],
        relatedEstate: [estateId],
      },
    },
  ]);
}
