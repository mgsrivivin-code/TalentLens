import assert from "node:assert/strict";
import { test } from "node:test";
import { parseResumeText } from "../src/services/resumeParser.js";
import { findPhone, redactContacts } from "../src/utils/text.js";
import { body } from "./fixtures.js";

const contact = "asha.verma@example.com | +91 98765 43210";
const parse = (...head: string[]) => parseResumeText([...head, ...body].join("\n"));

for (const [label, head, expected] of [
  ["plain name", ["Asha Verma", contact], "Asha Verma"],
  ["all capitals", ["ASHA VERMA", contact], "ASHA VERMA"],
  ["city above the name", ["Hyderabad, India", "Asha Verma", contact], "Asha Verma"],
  ["headline above the name", ["Data Science Enthusiast", "Asha Verma", contact], "Asha Verma"],
  ["name on the contact line", ["Asha Verma | asha.verma@example.com | 9876543210"], "Asha Verma"],
  ["accented letters", ["José Núñez", "jose.nunez@example.com"], "José Núñez"],
  ["surname that is also a job word", ["Asha Lead", "asha.lead@example.com"], "Asha Lead"],
  ["explicit label", ["Name: Asha Verma"], "Asha Verma"],
] as const) {
  test(`name: ${label}`, () => assert.equal(parse(...head).resume.name, expected));
}

test("name: never guesses from a slogan, heading or project title", () => {
  assert.equal(parse(contact, "Quick Learner", "Team Player").resume.name, "");
  assert.equal(parse(contact).resume.name, "");
});

test("phone formats", () => {
  for (const phone of ["+91 98765 43210", "98765 43210", "+91-9876543210", "9876543210", "(040) 2345 6789"]) {
    assert.equal(findPhone(phone), phone);
  }
  assert.equal(findPhone("2022 - 2026"), "");
});

test("sections", () => {
  const { resume } = parse("Asha Verma", contact);
  assert.match(resume.degree, /^B\.Tech/);
  assert.equal(resume.branch, "Computer Science and Engineering");
  assert.equal(resume.cgpa, 8.4);
  assert.equal(resume.graduationYear, 2026);
  assert.deepEqual(resume.skills, ["JavaScript", "TypeScript", "React", "Node.js", "MongoDB"]);
  assert.equal(resume.projects.length, 1);
  assert.deepEqual(resume.certifications, ["AWS Cloud Practitioner"]);
});

test("contact details are removed before AI calls", () => {
  const out = redactContacts(`Asha Verma ${contact} linkedin.com/in/asha 2022 - 2026`, "Asha Verma");
  assert.doesNotMatch(out, /Asha|example\.com|98765|linkedin\.com/);
  assert.match(out, /2022 - 2026/);
});
