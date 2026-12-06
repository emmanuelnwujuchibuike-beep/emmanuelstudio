// Part 02 database & security verification against the real Supabase project.
//
//   npm run test:brand
//
// Uses NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and
// SUPABASE_SECRET_KEY from .env.local. Creates two TEMPORARY users (one
// plain, one admin) and test files, and removes them all at the end. Any
// brand_settings rows that existed before are restored exactly.
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const publishable = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();
const secret = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
if (!url || !publishable || !secret) {
  console.error("Missing Supabase variables in .env.local.");
  process.exit(1);
}

const BUCKET = "brand-assets";
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, secret, opts);
const anon = createClient(url, publishable, opts);

const results = [];
const check = (name, pass, detail = "") => {
  results.push({ name, pass });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

// 1x1 transparent PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

const created = { users: [], paths: [], snapshot: null, auditFloor: 0 };

async function makeUser(label) {
  const email = `brand-verify-${label}-${randomUUID().slice(0, 8)}@example.com`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw new Error(`createUser(${label}): ${error.message}`);
  created.users.push(data.user.id);
  const client = createClient(url, publishable, opts);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw new Error(`signIn(${label}): ${signInError.message}`);
  return { id: data.user.id, client };
}

async function main() {
  // ---------------------------------------------------------------- schema
  const snap = await service.from("brand_settings").select("*");
  check("Migration: brand_settings table exists", !snap.error, snap.error?.message);
  if (snap.error) return;
  created.snapshot = snap.data;
  const auditMax = await service.from("brand_settings_audit").select("id").order("id", { ascending: false }).limit(1);
  check("Migration: brand_settings_audit table exists", !auditMax.error, auditMax.error?.message);
  created.auditFloor = auditMax.data?.[0]?.id ?? 0;
  const admins = await service.from("admin_users").select("user_id", { count: "exact", head: true });
  check("Migration: admin_users table exists", !admins.error, admins.error?.message);

  const bucket = await service.storage.getBucket(BUCKET);
  check(
    "Storage: brand-assets bucket is public, 5 MB, images only",
    !bucket.error &&
      bucket.data.public === true &&
      bucket.data.file_size_limit === 5242880 &&
      !bucket.data.allowed_mime_types?.includes("application/pdf"),
    bucket.error?.message,
  );

  // Start from a clean slate for the test; restored in cleanup.
  await service.from("brand_settings").delete().not("id", "is", null);

  // ------------------------------------------------------- default identity
  const none = await anon.from("brand_settings").select("*").eq("published", true);
  check("Default: no published row → app falls back to built-in identity", !none.error && none.data.length === 0);

  // ---------------------------------------------------- anonymous visitors
  const anonInsert = await anon.from("brand_settings").insert({ brand_name: "Hacked", published: true });
  check("Security: anonymous insert is rejected", !!anonInsert.error, anonInsert.error?.code);
  const anonRpc = await anon.rpc("publish_brand_settings");
  check("Security: anonymous publish is rejected", !!anonRpc.error, anonRpc.error?.code);
  const anonUpload = await anon.storage.from(BUCKET).upload(`logo/${randomUUID()}.png`, PNG, { contentType: "image/png" });
  check("Security: anonymous upload is rejected", !!anonUpload.error, anonUpload.error?.message);
  const anonAdmins = await anon.from("admin_users").select("*");
  check("Security: anonymous users cannot list administrators", !anonAdmins.error && anonAdmins.data.length === 0);

  // --------------------------------------------- signed-in, non-admin user
  const member = await makeUser("member");
  const memberIsAdmin = await member.client.rpc("is_admin");
  check("Auth: is_admin() is false for a normal user", memberIsAdmin.data === false);
  const memberInsert = await member.client.from("brand_settings").insert({ brand_name: "Not allowed" });
  check("Security: non-admin insert is rejected", !!memberInsert.error, memberInsert.error?.code);
  const memberRpc = await member.client.rpc("publish_brand_settings");
  check("Security: non-admin publish is rejected (42501)", memberRpc.error?.code === "42501", memberRpc.error?.code);
  const memberUpload = await member.client.storage
    .from(BUCKET)
    .upload(`logo/${randomUUID()}.png`, PNG, { contentType: "image/png" });
  check("Security: non-admin upload is rejected", !!memberUpload.error, memberUpload.error?.message);
  const memberSelfGrant = await member.client.from("admin_users").insert({ user_id: member.id });
  check("Security: users cannot grant themselves admin", !!memberSelfGrant.error, memberSelfGrant.error?.code);

  // ------------------------------------------------------------ admin user
  const admin = await makeUser("admin");
  const grant = await service.from("admin_users").insert({ user_id: admin.id, note: "temporary verification" });
  check("Setup: temporary admin granted via service role", !grant.error, grant.error?.message);
  const adminIsAdmin = await admin.client.rpc("is_admin");
  check("Auth: is_admin() is true for an administrator", adminIsAdmin.data === true);

  const draft = await admin.client
    .from("brand_settings")
    .upsert({ brand_name: "Verification Studio", tagline: "Draft tagline", published: false }, { onConflict: "published" })
    .select()
    .single();
  check("Admin: can save a draft", !draft.error, draft.error?.message);
  check("Database: updated_by is set from the session", draft.data?.updated_by === admin.id);

  const hiddenDraft = await anon.from("brand_settings").select("*");
  check("Security: drafts are invisible to the public", !hiddenDraft.error && hiddenDraft.data.length === 0);
  const memberDraft = await member.client.from("brand_settings").select("*");
  check("Security: drafts are invisible to signed-in non-admins", !memberDraft.error && memberDraft.data.length === 0);
  const adminDraft = await admin.client.from("brand_settings").select("*").eq("published", false);
  check("Admin: can read the draft", !adminDraft.error && adminDraft.data.length === 1);

  const second = await service.from("brand_settings").insert({ brand_name: "Second draft", published: false });
  check("Constraint: only one draft row can exist", second.error?.code === "23505", second.error?.code);

  const bad = await admin.client
    .from("brand_settings")
    .upsert({ brand_name: "X", logo_url: "javascript:alert(1)", published: false }, { onConflict: "published" });
  check("Constraint: database rejects non-https asset URLs", !!bad.error, bad.error?.code);

  const published = await admin.client.rpc("publish_brand_settings");
  check("Admin: publish_brand_settings() publishes the draft", !published.error && published.data?.published === true, published.error?.message);

  const live = await anon.from("brand_settings").select("brand_name, tagline").eq("published", true).single();
  check("Retrieval: public sees the published brand name", live.data?.brand_name === "Verification Studio", live.error?.message);

  const rename = await admin.client
    .from("brand_settings")
    .upsert({ brand_name: "EC Studios", tagline: "Renamed", published: false }, { onConflict: "published" });
  await admin.client.rpc("publish_brand_settings");
  const renamed = await anon.from("brand_settings").select("brand_name").eq("published", true).single();
  check("Update: renaming + republishing replaces the live name", !rename.error && renamed.data?.brand_name === "EC Studios");
  const publishedCount = await service.from("brand_settings").select("id", { count: "exact", head: true }).eq("published", true);
  check("Constraint: exactly one published identity", publishedCount.count === 1);

  // ---------------------------------------------------------------- storage
  const path = `logo/verify-${randomUUID()}.png`;
  const signed = await admin.client.storage.from(BUCKET).createSignedUploadUrl(path);
  check("Storage: admin can create a signed upload URL", !signed.error, signed.error?.message);
  if (!signed.error) {
    const put = await fetch(signed.data.signedUrl, {
      method: "PUT",
      headers: { "content-type": "image/png", "x-upsert": "false", apikey: publishable },
      body: PNG,
    });
    created.paths.push(path);
    check("Storage: signed upload (same request the browser makes) succeeds", put.ok, `${put.status}`);
    const publicUrl = admin.client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    const got = await fetch(publicUrl);
    check("Storage: uploaded asset is publicly readable", got.ok && got.headers.get("content-type") === "image/png", `${got.status}`);
  }

  const textPath = `logo/verify-${randomUUID()}.txt`;
  const textUpload = await admin.client.storage.from(BUCKET).upload(textPath, Buffer.from("not an image"), { contentType: "text/plain" });
  if (!textUpload.error) created.paths.push(textPath);
  check("Storage: non-image file type is rejected by the bucket", !!textUpload.error, textUpload.error?.message);

  const bigPath = `og/verify-${randomUUID()}.png`;
  const bigUpload = await admin.client.storage.from(BUCKET).upload(bigPath, Buffer.alloc(5 * 1024 * 1024 + 1024), { contentType: "image/png" });
  if (!bigUpload.error) created.paths.push(bigPath);
  check("Storage: file over 5 MB is rejected by the bucket", !!bigUpload.error, bigUpload.error?.message);

  // ------------------------------------------------------------------ audit
  const audit = await admin.client.from("brand_settings_audit").select("*").gt("id", created.auditFloor).order("id");
  const byAdmin = audit.data?.filter((r) => r.actor === admin.id) ?? [];
  check("Audit: brand changes are logged with the acting admin", byAdmin.length >= 3, `${byAdmin.length} entries`);
  check(
    "Audit: changed fields are recorded",
    byAdmin.some((r) => r.changed_fields.includes("brand_name")),
  );
  const memberAudit = await member.client.from("brand_settings_audit").select("*");
  check("Security: non-admins cannot read the audit log", !memberAudit.error && memberAudit.data.length === 0);
  const forge = await admin.client.from("brand_settings_audit").insert({ brand_settings_id: randomUUID(), action: "insert", published: true });
  check("Security: audit log cannot be written directly", !!forge.error, forge.error?.code);
}

/** Deletes a temporary user; retries once and reports loudly if it fails. */
async function removeUser(service, id) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const { error } = await service.auth.admin.deleteUser(id);
    if (!error) return true;
    if (attempt === 2) console.error(`CLEANUP FAILED: could not delete temporary user ${id}: ${error.message}. Delete it in Authentication → Users.`);
    else await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

async function cleanup() {
  if (created.paths.length) await service.storage.from(BUCKET).remove(created.paths);
  if (created.snapshot) {
    await service.from("brand_settings").delete().not("id", "is", null);
    // Insert published first is irrelevant: the unique index is per state.
    if (created.snapshot.length) await service.from("brand_settings").insert(created.snapshot);
    await service.from("brand_settings_audit").delete().gt("id", created.auditFloor);
  }
  for (const id of created.users) if (!(await removeUser(service, id))) process.exitCode = 1;
}

try {
  await main();
} catch (error) {
  check("Unexpected error", false, error instanceof Error ? error.message : String(error));
} finally {
  await cleanup();
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed. Temporary users, files and test rows removed.`);
  process.exit(failed || process.exitCode ? 1 : 0);
}
