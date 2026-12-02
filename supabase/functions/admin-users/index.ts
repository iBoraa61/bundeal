import { createClient } from "jsr:@supabase/supabase-js@2";

const headers = {
  "content-type": "application/json",
  "cache-control": "no-store"
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!authHeader || !supabaseUrl || !anonKey || !serviceKey) return json({ error: "unavailable" }, 503);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } }
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: "auth" }, 401);

  const { data: roles, error: roleError } = await userClient
    .from("user_roles")
    .select("role")
    .eq("user_id", userData.user.id)
    .eq("role", "superadmin");
  if (roleError || !roles || !roles.length) return json({ error: "superadmin" }, 403);

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const displayName = typeof body.display_name === "string" ? body.display_name.trim().slice(0, 80) : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "email" }, 400);

  const service = createClient(supabaseUrl, serviceKey);
  const redirectTo = "https://bundeal.de/reset-password.html";

  if (body.action === "invite") {
    const { error } = await service.auth.admin.inviteUserByEmail(email, {
      data: displayName ? { display_name: displayName } : {},
      redirectTo
    });
    if (error) return json({ error: "invite" }, 400);
    return json({ ok: true });
  }

  if (body.action === "reset") {
    const response = await fetch(supabaseUrl + "/auth/v1/recover", {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: "Bearer " + anonKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, redirect_to: redirectTo })
    });
    if (!response.ok) return json({ error: "reset" }, 400);
    return json({ ok: true });
  }

  return json({ error: "action" }, 400);
});
