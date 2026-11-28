import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ secret?: string }>;
}) {
  const { secret } = await searchParams;
  if (!secret || secret !== process.env.DASHBOARD_SECRET) {
    return (
      <main className="p-8">
        <p className="text-gray-500">
          Zugriff verweigert. Diese Seite mit <code>?secret=DEIN_DASHBOARD_SECRET</code> aufrufen.
        </p>
      </main>
    );
  }

  const { data: links } = await supabase
    .from("expose_links")
    .select("*")
    .order("created_at", { ascending: false });

  const { data: views } = await supabase.from("expose_views").select("token");
  const { data: filters } = await supabase
    .from("filter_events")
    .select("token, filter_category, filter_value, action");

  const viewCounts: Record<string, number> = {};
  (views ?? []).forEach((v) => {
    viewCounts[v.token] = (viewCounts[v.token] ?? 0) + 1;
  });

  const filterCounts: Record<string, number> = {};
  (filters ?? [])
    .filter((f) => f.action === "add")
    .forEach((f) => {
      filterCounts[f.filter_value] = (filterCounts[f.filter_value] ?? 0) + 1;
    });

  const topFilters = Object.entries(filterCounts).sort((a, b) => b[1] - a[1]);

  return (
    <main className="mx-auto max-w-4xl p-8 space-y-8">
      <h1 className="text-2xl font-semibold">Web-Exposé Dashboard</h1>

      <section>
        <h2 className="font-medium mb-3">Exposés</h2>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left text-gray-500 border-b">
              <th className="py-2">Empfänger</th>
              <th>Objekt-ID</th>
              <th>Views</th>
              <th>Erstellt</th>
              <th>Link</th>
            </tr>
          </thead>
          <tbody>
            {(links ?? []).map((l) => (
              <tr key={l.id} className="border-b">
                <td className="py-2">{l.recipient_label ?? "–"}</td>
                <td>{l.estate_id}</td>
                <td>{viewCounts[l.token] ?? 0}</td>
                <td>{new Date(l.created_at).toLocaleDateString("de-DE")}</td>
                <td>
                  <code>/e/{l.token}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="font-medium mb-3">Meistgenutzte Filter (über alle Exposés)</h2>
        <ul className="text-sm space-y-1">
          {topFilters.map(([label, count]) => (
            <li key={label} className="flex justify-between border-b py-1">
              <span>{label}</span>
              <span className="text-gray-500">{count}×</span>
            </li>
          ))}
          {topFilters.length === 0 && <li className="text-gray-400">Noch keine Daten.</li>}
        </ul>
      </section>
    </main>
  );
}
