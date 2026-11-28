export default function Home() {
  return (
    <main className="mx-auto max-w-2xl p-10 space-y-4">
      <h1 className="text-2xl font-semibold">Web-Exposé</h1>
      <p className="text-gray-600">
        Interne Testanwendung. Exposé-Links werden über{" "}
        <code>POST /api/admin/create-link</code> erzeugt und sind dann unter{" "}
        <code>/e/[token]</code> erreichbar. Die aggregierte Übersicht liegt unter{" "}
        <code>/dashboard?secret=...</code>.
      </p>
    </main>
  );
}
