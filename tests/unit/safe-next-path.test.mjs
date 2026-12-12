/**
 * Vieneto testai: vidinio nukreipimo patikra (audito SEC-02).
 *   node --test tests/unit/
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "../../src/lib/auth-schemas.ts";

const ORIGIN = "https://pagalba.example";

test("leidžiami vidiniai keliai", () => {
  assert.equal(safeNextPath("/app/requests/1?x=1#y"), "/app/requests/1?x=1#y");
  assert.equal(safeNextPath("/reset-password"), "/reset-password");
});

test("atmetami išoriniai ir dviprasmiški adresai", () => {
  for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "/\r/evil.com", "\t//evil.com", "javascript:alert(1)", "", null, undefined]) {
    assert.equal(safeNextPath(bad), null, JSON.stringify(bad));
  }
});

test("joks priimtas kelias neveda į kitą domeną", () => {
  const samples = ["/%2F%2Fevil.com", "/%09/evil.com", "/./evil.com", "/../evil.com", "/app/../../evil.com", "/ /evil.com"];
  for (const s of samples) {
    const safe = safeNextPath(s);
    if (safe !== null) assert.equal(new URL(safe, ORIGIN).origin, ORIGIN, s);
  }
});
