import assert from "node:assert/strict";
import { PROFILE_DEFAULTS as P } from "./profile";
import { profileSchema } from "./schemas";
import { personLd } from "./jsonld";

const parsed = profileSchema.parse(P);
assert.equal(parsed.fullName, "Olatunde Lukman");
const all = JSON.stringify(P).toLowerCase();
for (const banned of ["oye-ekiti", "political science", "federal university", "b.sc", "degree", "graduat"]) assert.ok(!all.includes(banned), `forbidden text: ${banned}`);
assert.ok(/not proof/i.test(P.learningDisclaimer));
assert.equal(P.learning.length, 6); assert.equal(P.community.resources.length, 7);
for (const c of [...P.learning, P.community]) for (const r of c.resources) assert.ok(/^https:\/\//.test(r.url), r.url);
assert.equal(P.books.length, 1); assert.equal(P.books[0].links.length, 3);
assert.ok(P.links.every((l) => /^https:\/\//.test(l.url)));
// schema: sameAs excludes third-party media mentions; no ProfilePage; Person id fixed
const ld = personLd(P) as { "@graph": Record<string, unknown>[] };
const person = ld["@graph"][0] as { "@id": string; sameAs: string[]; jobTitle: string; alternateName: string };
assert.ok(person["@id"].endsWith("/#olatunde-lukman")); assert.equal(person.jobTitle, "Technical Development Coordinator"); assert.equal(person.alternateName, "Lukado");
assert.ok(!person.sameAs.some((u) => u.includes("webhitlist"))); assert.equal(person.sameAs.length, 8);
assert.ok(!JSON.stringify(ld).includes("ProfilePage"));
assert.equal((ld["@graph"][1] as { "@type": string })["@type"], "Book");
// validation rejects a non-https link and a foreign image host
assert.ok(!profileSchema.safeParse({ ...P, links: [{ ...P.links[0], url: "javascript:alert(1)" }] }).success);
assert.ok(!profileSchema.safeParse({ ...P, photos: [{ src: "https://evil.example/x.jpg", alt: "", caption: "" }] }).success);
console.log("profile tests passed");
