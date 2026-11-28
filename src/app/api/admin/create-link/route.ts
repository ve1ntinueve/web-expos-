import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { generateToken } from "@/lib/token";

// Legt einen neuen personalisierten Expose-Link an.
// Aufruf (z.B. mit curl oder Postman):
// POST /api/admin/create-link
// Header: x-admin-secret: <ADMIN_SECRET>
// Body: { "estateId": "123", "addressId": "456", "recipientLabel": "Familie Schmidt" }
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-admin-secret");
  if (!secret || secret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { estateId, addressId, recipientLabel } = await req.json();
  if (!estateId || !addressId) {
    return NextResponse.json({ error: "estateId und addressId sind erforderlich" }, { status: 400 });
  }

  const token = generateToken();

  const { error } = await supabase.from("expose_links").insert({
    token,
    estate_id: String(estateId),
    address_id: String(addressId),
    recipient_label: recipientLabel ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const base = process.env.APP_BASE_URL ?? "http://localhost:3000";
  return NextResponse.json({ token, url: `${base}/e/${token}` });
}
