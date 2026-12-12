/**
 * Saugumo testai prieš tikrą (vietinę) Supabase aplinką.
 * Tikrinama RLS, stulpelių teisės, RPC ir Storage politikos – ne frontend.
 *
 *   npm run db:start && npm run test:security
 */
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SECRET = process.env.SUPABASE_SECRET_KEY;
if (!URL || !ANON || !SECRET) throw new Error("Trūksta aplinkos kintamųjų (.env.local)");
if (!/127\.0\.0\.1|localhost/.test(URL)) throw new Error("Saugumo testai leidžiami tik vietinėje aplinkoje.");

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(URL, SECRET, opts);
const anon = createClient(URL, ANON, opts);

const run = randomUUID().slice(0, 8);
const PASSWORD = "Testas12345";
const created = [];

async function makeUser(label, { role = "teacher", status = "active", metadata = {} } = {}) {
  const email = `sec-${label}-${run}@pagalba.test`;
  const { data, error } = await service.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: `Testas ${label}`, ...metadata },
    app_metadata: { initial_status: status },
  });
  if (error) throw error;
  created.push(data.user.id);
  if (role === "admin") await service.from("profiles").update({ role: "admin" }).eq("id", data.user.id);
  const client = createClient(URL, ANON, opts);
  const { error: e2 } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (e2) throw e2;
  return { id: data.user.id, email, client };
}

let A, B, admin, suspended;
let requestA, fileA, noteA, objectPathA;

before(async () => {
  A = await makeUser("a");
  B = await makeUser("b");
  admin = await makeUser("admin", { role: "admin" });
  suspended = await makeUser("susp");

  // Mokytojas A sukuria užklausą ir įkelia failą į savo aplanką.
  const { data: req, error } = await A.client
    .from("requests")
    .insert({ user_id: A.id, title: "Slapta A užklausa", category: "computer", description: "Testas" })
    .select("id")
    .single();
  if (error) throw error;
  requestA = req.id;

  objectPathA = `${A.id}/${randomUUID()}/dainos-failas.mp3`;
  const up = await A.client.storage.from("request-files").upload(objectPathA, new Blob([new Uint8Array(2048)], { type: "audio/mpeg" }), { contentType: "audio/mpeg" });
  if (up.error) throw up.error;
  const { data: f, error: fe } = await A.client
    .from("request_files")
    .insert({ request_id: requestA, uploaded_by: A.id, file_name: "daina.mp3", storage_path: objectPathA, file_type: "audio/mpeg", file_size: 2048, file_category: "original" })
    .select("id")
    .single();
  if (fe) throw fe;
  fileA = f.id;

  const { data: n, error: ne } = await admin.client.from("internal_notes").insert({ request_id: requestA, admin_id: admin.id, note: "Vidinė pastaba" }).select("id").single();
  if (ne) throw ne;
  noteA = n.id;

  // Paskutinį naudotoją sustabdome jau prisijungusį.
  await service.from("profiles").update({ account_status: "suspended" }).eq("id", suspended.id);
});

after(async () => {
  if (requestA) await service.from("requests").delete().eq("id", requestA);
  await service.storage.from("request-files").remove([objectPathA]).catch(() => {});
  for (const id of created) await service.auth.admin.deleteUser(id).catch(() => {});
});

describe("Anoniminis lankytojas", () => {
  test("nemato jokių užklausų, profilių, failų ar pastabų", async () => {
    for (const table of ["requests", "profiles", "request_files", "internal_notes", "messages", "notifications", "invitations", "deliverables"]) {
      const { data } = await anon.from(table).select("*").limit(5);
      assert.equal((data ?? []).length, 0, `anon mato ${table}`);
    }
  });
  test("negali užsiregistruoti tiesiogiai per Supabase Auth (registracija tik per serverį)", async () => {
    const { data, error } = await anon.auth.signUp({ email: `hack-${run}@pagalba.test`, password: PASSWORD, options: { data: { role: "admin" } } });
    assert.ok(error || !data.user, "viešas signUp turi būti išjungtas");
  });
  test("negali keisti nustatymų", async () => {
    const { data } = await anon.from("app_settings").update({ platform_name: "Įsilaužta" }).eq("id", 1).select();
    assert.equal((data ?? []).length, 0);
  });
});

describe("Rolės", () => {
  test("rolė iš user_metadata ignoruojama – naujas naudotojas visada mokytojas", async () => {
    const u = await makeUser("meta", { metadata: { role: "admin" } });
    const { data } = await service.from("profiles").select("role").eq("id", u.id).single();
    assert.equal(data.role, "teacher");
  });
  test("paskyra, sukurta su initial_status=pending, lieka nepatvirtinta", async () => {
    const u = await makeUser("pending", { status: "pending" });
    const { data } = await service.from("profiles").select("account_status").eq("id", u.id).single();
    assert.equal(data.account_status, "pending");
    const { error } = await u.client.from("requests").insert({ user_id: u.id, title: "x", category: "other", description: "x" });
    assert.ok(error, "nepatvirtintas mokytojas neturi galėti kurti užklausų");
  });
  test("mokytojas negali pasikeisti savo rolės ar paskyros būsenos", async () => {
    const r1 = await A.client.from("profiles").update({ role: "admin" }).eq("id", A.id);
    const r2 = await A.client.from("profiles").update({ account_status: "active" }).eq("id", A.id);
    assert.ok(r1.error, "role update turėjo būti atmestas");
    assert.ok(r2.error, "account_status update turėjo būti atmestas");
    const { data } = await service.from("profiles").select("role").eq("id", A.id).single();
    assert.equal(data.role, "teacher");
  });
  test("mokytojas negali kviesti administratoriaus RPC", async () => {
    const { error } = await A.client.rpc("admin_set_account_status", { p_user_id: B.id, p_status: "suspended" });
    assert.ok(error);
    const { data } = await service.from("profiles").select("account_status").eq("id", B.id).single();
    assert.equal(data.account_status, "active");
  });
  test("mokytojas negali kviesti tik serveriui skirtų funkcijų", async () => {
    const { error } = await A.client.rpc("check_rate_limit", { p_key: "x", p_max: 1, p_window_seconds: 60 });
    assert.ok(error);
  });
  test("mokytojas mato tik savo profilį", async () => {
    const { data } = await A.client.from("profiles").select("id");
    assert.deepEqual(data.map((p) => p.id), [A.id]);
  });
});

describe("Užklausų izoliacija", () => {
  test("mokytojas B nemato mokytojo A užklausos, failų ir žinučių", async () => {
    assert.equal((await B.client.from("requests").select("id").eq("id", requestA)).data.length, 0);
    assert.equal((await B.client.from("request_files").select("id").eq("id", fileA)).data.length, 0);
    assert.equal((await B.client.from("messages").select("id").eq("request_id", requestA)).data.length, 0);
  });
  test("mokytojas B negali rašyti žinučių ar pridėti failų prie A užklausos", async () => {
    const m = await B.client.from("messages").insert({ request_id: requestA, sender_id: B.id, message: "labas" });
    assert.ok(m.error);
    const f = await B.client.from("request_files").insert({ request_id: requestA, uploaded_by: B.id, file_name: "x.pdf", storage_path: `${B.id}/x/x.pdf`, file_type: "application/pdf", file_size: 1, file_category: "additional" });
    assert.ok(f.error);
  });
  test("mokytojas negali sukurti užklausos kito vardu", async () => {
    const { error } = await B.client.from("requests").insert({ user_id: A.id, title: "Netikra", category: "other", description: "x" });
    assert.ok(error);
  });
  test("mokytojas negali pats pakeisti būsenos ar ištrinti užklausos", async () => {
    const { data } = await A.client.from("requests").update({ status: "completed" }).eq("id", requestA).select();
    assert.equal((data ?? []).length, 0);
    await A.client.from("requests").delete().eq("id", requestA);
    const { data: still } = await service.from("requests").select("status").eq("id", requestA).single();
    assert.equal(still.status, "new");
  });
  test("mokytojas negali įterpti priėmimo/pakeitimų žinutės apeidamas RPC", async () => {
    const { error } = await A.client.from("messages").insert({ request_id: requestA, sender_id: A.id, message: "ok", kind: "acceptance" });
    assert.ok(error);
  });
  test("mokytojas negali priimti darbo, kai jis dar neparuoštas", async () => {
    const { error } = await A.client.rpc("teacher_accept_request", { p_request_id: requestA, p_message: "" });
    assert.ok(error);
  });
  test("mokytojas B negali atšaukti A užklausos per RPC", async () => {
    const { error } = await B.client.rpc("teacher_cancel_request", { p_request_id: requestA, p_reason: "" });
    assert.ok(error);
    const { data } = await service.from("requests").select("status").eq("id", requestA).single();
    assert.equal(data.status, "new");
  });
  test("administratorius mato visas užklausas", async () => {
    assert.equal((await admin.client.from("requests").select("id").eq("id", requestA)).data.length, 1);
  });
  test("sustabdytas mokytojas negali matyti ar kurti užklausų", async () => {
    const ins = await suspended.client.from("requests").insert({ user_id: suspended.id, title: "x", category: "other", description: "x" });
    assert.ok(ins.error);
  });
});

describe("Vidinės pastabos ir istorija", () => {
  test("mokytojas nemato vidinių pastabų net savo užklausoje", async () => {
    const { data } = await A.client.from("internal_notes").select("*").eq("request_id", requestA);
    assert.equal((data ?? []).length, 0);
    const byId = await A.client.from("internal_notes").select("*").eq("id", noteA);
    assert.equal((byId.data ?? []).length, 0);
  });
  test("mokytojas negali rašyti vidinių pastabų", async () => {
    const { error } = await A.client.from("internal_notes").insert({ request_id: requestA, admin_id: A.id, note: "x" });
    assert.ok(error);
  });
  test("mokytojas nemato vidinių istorijos įrašų", async () => {
    const { data } = await A.client.from("request_activity").select("visibility").eq("request_id", requestA);
    assert.ok(data.every((r) => r.visibility === "public"));
    const { data: all } = await admin.client.from("request_activity").select("visibility").eq("request_id", requestA);
    assert.ok(all.some((r) => r.visibility === "internal"), "turi būti vidinis įrašas (pastaba)");
  });
  test("pranešimai matomi tik gavėjui", async () => {
    const { data } = await B.client.from("notifications").select("user_id");
    assert.ok(data.every((n) => n.user_id === B.id));
  });
});

describe("Failų saugykla", () => {
  test("segmentai privatūs", async () => {
    const { data } = await service.storage.listBuckets();
    for (const b of data.filter((b) => ["request-files", "deliverables"].includes(b.id))) assert.equal(b.public, false);
    const res = await fetch(`${URL}/storage/v1/object/public/request-files/${objectPathA}`);
    assert.notEqual(res.status, 200);
  });
  test("net savininkas negali tiesiogiai atsisiųsti – tik per serverio pasirašytą nuorodą", async () => {
    const own = await A.client.storage.from("request-files").download(objectPathA);
    assert.ok(own.error);
    const other = await B.client.storage.from("request-files").createSignedUrl(objectPathA, 60);
    assert.ok(other.error);
  });
  test("mokytojas negali įkelti į kito naudotojo aplanką", async () => {
    const { error } = await B.client.storage.from("request-files").upload(`${A.id}/${randomUUID()}/x.mp3`, new Blob([new Uint8Array(10)]), { contentType: "audio/mpeg" });
    assert.ok(error);
  });
  test("mokytojas negali įkelti į rezultatų segmentą", async () => {
    const { error } = await A.client.storage.from("deliverables").upload(`${requestA}/${randomUUID()}/x.mp3`, new Blob([new Uint8Array(10)]), { contentType: "audio/mpeg" });
    assert.ok(error);
  });
  test("neleistini failų tipai atmetami saugyklos lygiu", async () => {
    const { error } = await A.client.storage
      .from("request-files")
      .upload(`${A.id}/${randomUUID()}/virusas.exe`, new Blob([new Uint8Array(10)]), { contentType: "application/x-msdownload" });
    assert.ok(error);
  });
  test("mokytojas negali perrašyti ar ištrinti saugyklos objektų", async () => {
    const upd = await A.client.storage.from("request-files").update(objectPathA, new Blob([new Uint8Array(5)], { type: "audio/mpeg" }), { contentType: "audio/mpeg" });
    assert.ok(upd.error);
    await B.client.storage.from("request-files").remove([objectPathA]);
    const { data } = await service.storage.from("request-files").download(objectPathA);
    assert.ok(data, "objektas turi išlikti");
  });
  test("mokytojas negali registruoti rezultatų", async () => {
    const { error } = await A.client.from("deliverables").insert({ request_id: requestA, uploaded_by: A.id, file_name: "x.mp3", storage_path: `${requestA}/x/x.mp3`, file_type: "audio/mpeg", file_size: 1, version_number: 1 });
    assert.ok(error);
  });
});

// ---------------------------------------------------------------------------
// Audito regresijos (docs/audit/SECURITY-AUDIT.md): tiesioginiai PostgREST
// iškvietimai negali apeiti serverio veiksmų patikrų.
// ---------------------------------------------------------------------------
describe("Audito regresijos – failų įrašai ir ribotuvas", () => {
  async function upload(user, name, bytes = new Uint8Array(64), type = "audio/mpeg") {
    const path = `${user.id}/${randomUUID()}/${name}`;
    const { error } = await user.client.storage.from("request-files").upload(path, new Blob([bytes], { type }), { contentType: type });
    if (error) throw error;
    return path;
  }

  test("SEC-01: neleidžiamas failo plėtinys (.exe) atmetamas net apeinant serverį", async () => {
    const path = await upload(A, "saskaita.pdf", new Uint8Array([0x4d, 0x5a, 0x90, 0]), "application/pdf");
    const { error } = await A.client.from("request_files").insert({ request_id: requestA, uploaded_by: A.id, file_name: "saskaita.exe", storage_path: path, file_category: "additional" });
    assert.ok(error, "turi būti atmesta");
  });

  test("SEC-01: neegzistuojančio objekto registruoti negalima", async () => {
    const { error } = await A.client.from("request_files").insert({ request_id: requestA, uploaded_by: A.id, file_name: "nera.mp3", storage_path: `${A.id}/${randomUUID()}/nera.mp3`, file_category: "additional" });
    assert.ok(error);
  });

  test("SEC-01: dydis ir tipas imami iš saugyklos, ne iš kliento", async () => {
    const path = await upload(A, "tikras.mp3", new Uint8Array(4096));
    const { data, error } = await A.client
      .from("request_files")
      .insert({ request_id: requestA, uploaded_by: A.id, file_name: "tikras.mp3", storage_path: path, file_type: "application/x-msdownload", file_size: 1, file_category: "additional" })
      .select("file_size, file_type")
      .single();
    assert.equal(error, null);
    assert.equal(Number(data.file_size), 4096);
    assert.equal(data.file_type, "audio/mpeg");
  });

  test("SEC-01: priedo negalima susieti su kitos užklausos žinute", async () => {
    const { data: reqB } = await B.client.from("requests").insert({ user_id: B.id, title: "B užklausa", category: "other" }).select("id").single();
    const { data: msgA } = await A.client.from("messages").insert({ request_id: requestA, sender_id: A.id, message: "A žinutė" }).select("id").single();
    const path = await upload(B, "b.mp3");
    const { error } = await B.client.from("request_files").insert({ request_id: reqB.id, message_id: msgA.id, uploaded_by: B.id, file_name: "b.mp3", storage_path: path, file_category: "message" });
    assert.ok(error);
  });

  test("SEC-01: kito naudotojo objekto negalima priskirti (net administratoriui per savo sesiją)", async () => {
    const path = await upload(A, "a-objektas.mp3");
    const { error } = await admin.client.from("request_files").insert({ request_id: requestA, uploaded_by: admin.id, file_name: "a.mp3", storage_path: path, file_category: "additional" });
    assert.ok(error);
  });

  test("SEC-05: created_at negalima suklastoti", async () => {
    const links = await A.client.from("request_links").insert({ request_id: requestA, url: "https://example.com", created_by: A.id, created_at: "2000-01-01T00:00:00Z" });
    assert.ok(links.error);
    const files = await A.client.from("request_files").insert({ request_id: requestA, uploaded_by: A.id, file_name: "x.mp3", storage_path: await upload(A, "x.mp3"), file_category: "additional", created_at: "2000-01-01T00:00:00Z" });
    assert.ok(files.error);
  });

  test("SEC-07: ribotuvas atominis – lygiagrečiai neviršijama riba", async () => {
    const key = `audit-parallel-${run}`;
    const results = await Promise.all(Array.from({ length: 12 }, () => service.rpc("check_rate_limit", { p_key: key, p_max: 3, p_window_seconds: 60 })));
    assert.equal(results.filter((r) => r.data === true).length, 3);
  });
});
