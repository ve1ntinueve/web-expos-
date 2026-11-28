import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { createActivity } from "@/lib/onoffice";

// Wird vom Filter-Widget auf der Karte bei jedem Klick aufgerufen.
export async function POST(req: NextRequest) {
  const { token, category, value, action } = await req.json();

  if (!token || !category || !value || !action) {
    return NextResponse.json({ error: "Felder fehlen" }, { status: 400 });
  }

  const { data: link, error: linkError } = await supabase
    .from("expose_links")
    .select("*")
    .eq("token", token)
    .eq("revoked", false)
    .single();

  if (linkError || !link) {
    return NextResponse.json({ error: "Link ungültig" }, { status: 404 });
  }

  await supabase.from("filter_events").insert({
    token,
    filter_category: category,
    filter_value: value,
    action,
  });

  // onOffice-Rückschreibung best-effort - ein Fehler hier soll das Tracking
  // in Supabase nicht blockieren (z.B. wenn API-Zugangsdaten noch fehlen).
  try {
    const verb = action === "add" ? "aktiviert" : "deaktiviert";
    await createActivity(
      link.address_id,
      link.estate_id,
      `Interessent hat im Web-Expose den Filter "${category}: ${value}" ${verb}.`
    );
  } catch (err) {
    console.error("onOffice Aktivität fehlgeschlagen:", err);
  }

  return NextResponse.json({ ok: true });
}
