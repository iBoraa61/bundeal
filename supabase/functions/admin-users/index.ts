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
  const rawName = typeof body.name === "string"
    ? body.name.trim()
    : (typeof body.display_name === "string" ? body.display_name.trim() : "");
  const service = createClient(supabaseUrl, serviceKey);
  const redirectTo = "https://bundeal.de/reset-password.html";

  if (body.action === "delete") {
    const userId = typeof body.user_id === "string" ? body.user_id.trim() : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      return json({ ok: false, error: "user" });
    }
    if (userId === userData.user.id) return json({ ok: false, error: "self" });
    const { data: targetRoles, error: targetError } = await service
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "superadmin");
    if (targetError) return json({ ok: false, error: "delete" });
    if (targetRoles && targetRoles.length) return json({ ok: false, error: "superadmin" });
    const { error } = await service.auth.admin.deleteUser(userId);
    if (error) return json({ ok: false, error: "blocked" });
    await service.from("audit_logs").insert({
      actor_user_id: userData.user.id,
      actor_type: "admin",
      action: "managed_user_deleted",
      target_table: "profiles",
      target_id: userId,
      metadata: {}
    });
    return json({ ok: true });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "email" }, 400);

  if (body.action === "invite") {
    if (!/^[A-Za-z0-9_]{3,30}$/.test(rawName)) return json({ error: "name" }, 400);
    const { error } = await service.auth.admin.inviteUserByEmail(email, {
      data: { username: rawName.toLowerCase(), display_name: rawName },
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
