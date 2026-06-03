function buildTravelDocumentPolishPrompt(itineraryRows, retryHint) {
  const lines = (itineraryRows || []).map((row, i) => `${i}: ${row.content || ""}`).join("\n");
  const system = `You polish Korean travel itinerary "content" fields only.
Return valid JSON: { "contents": ["...", "..."] } — same array length as input.
No markdown. No new destinations or business names. Keep times unchanged.`;
  const user = [`Input lines (index: content):`, lines, `Return JSON with "contents" array of polished strings.`];
  if (retryHint) user.push(`Fix: ${retryHint}`);
  return { system, user: user.join("\n") };
}

module.exports = { buildTravelDocumentPolishPrompt };
