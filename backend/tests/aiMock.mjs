// Test-only stand-in for Gemini, preloaded into the server process.
const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input);
  if (!url.includes("generativelanguage")) return real(input, init);
  const body = String(init?.body ?? "");
  if (body.includes("FORCE_QUOTA")) return new Response('{"error":{"code":429,"message":"quota"}}', { status: 429, headers: { "content-type": "application/json" } });
  if (body.includes("@example.com") || body.includes("98765")) return new Response('{"error":{"code":400,"message":"identifiers leaked"}}', { status: 400, headers: { "content-type": "application/json" } });
  const answer = body.includes("Find the applicant")
    ? { fullName: body.includes("Ravi Kumar") ? "Ravi Kumar" : "Invented Person" }
    : { matchScore: body.includes("STRONG") ? 9 : 7, matchedSkills: ["React"], missingSkills: ["Docker"], strengths: ["React work"],
        weaknesses: ["No Docker"], justification: "Test.", suggestions: ["Add evidence."], resumeChanges: ["Summary."], recommendation: "Recommended for an interview." };
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] }), { headers: { "content-type": "application/json" } });
};
