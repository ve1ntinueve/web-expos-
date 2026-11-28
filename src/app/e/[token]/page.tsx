import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { fetchEstate, fetchEstateImages, createActivity } from "@/lib/onoffice";
import ExposeMap from "@/components/ExposeMap";

export const dynamic = "force-dynamic";

async function logView(token: string, estateId: string, addressId: string) {
  await supabase.from("expose_views").insert({ token });
  try {
    await createActivity(addressId, estateId, "Interessent hat das Web-Expose geöffnet.");
  } catch (err) {
    console.error("onOffice Aktivität (View) fehlgeschlagen:", err);
  }
}

export default async function ExposePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const { data: link } = await supabase
    .from("expose_links")
    .select("*")
    .eq("token", token)
    .eq("revoked", false)
    .single();

  if (!link) {
    notFound();
  }

  const estate = await fetchEstate(link.estate_id);
  const images = await fetchEstateImages(link.estate_id).catch(() => []);

  // Nicht blockierend - das Rendern soll nicht an einem onOffice-Fehler scheitern.
  logView(token, link.estate_id, link.address_id).catch(() => {});

  const f = estate.fields;
  const lat = Number(f.breitengrad ?? 0);
  const lng = Number(f.laengengrad ?? 0);
  const title = String(f.objekttitel ?? "Immobilien-Exposé");
  const address = [f.strasse, f.hausnummer, f.plz, f.ort].filter(Boolean).join(" ");

  return (
    <main className="mx-auto max-w-5xl p-6 space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">{title}</h1>
        {address && <p className="text-gray-600">{address}</p>}
        {link.recipient_label && (
          <p className="text-sm text-gray-400">Erstellt für: {link.recipient_label}</p>
        )}
      </header>

      {images.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {images.slice(0, 6).map((img) => {
            const url = String(img.elements?.url ?? "");
            return url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={img.id} src={url} alt={title} className="rounded-lg object-cover h-40 w-full" />
            ) : null;
          })}
        </div>
      )}

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        {f.kaufpreis ? <Fact label="Kaufpreis" value={`${f.kaufpreis} €`} /> : null}
        {f.kaltmiete ? <Fact label="Kaltmiete" value={`${f.kaltmiete} €`} /> : null}
        {f.wohnflaeche ? <Fact label="Wohnfläche" value={`${f.wohnflaeche} m²`} /> : null}
        {f.grundstuecksflaeche ? (
          <Fact label="Grundstück" value={`${f.grundstuecksflaeche} m²`} />
        ) : null}
        {f.zimmer ? <Fact label="Zimmer" value={String(f.zimmer)} /> : null}
        {f.baujahr ? <Fact label="Baujahr" value={String(f.baujahr)} /> : null}
      </section>

      {Boolean(f.objektbeschreibung) && (
        <section className="prose max-w-none whitespace-pre-line">
          {String(f.objektbeschreibung)}
        </section>
      )}

      {lat && lng ? (
        <section>
          <h2 className="text-xl font-medium mb-3">Lage &amp; Umgebung</h2>
          <ExposeMap token={token} lat={lat} lng={lng} />
        </section>
      ) : (
        <p className="text-sm text-gray-400">
          Keine Koordinaten im Objekt hinterlegt - Karte kann nicht angezeigt werden.
        </p>
      )}
    </main>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-gray-400">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}
