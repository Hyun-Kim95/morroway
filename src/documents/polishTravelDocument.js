const { buildTravelDocumentPolishPrompt } = require("../ai/planner/promptTravelDocument");

async function polishItineraryContents(itineraryRows, llmClient) {
  if (!llmClient || !Array.isArray(itineraryRows) || itineraryRows.length === 0) {
    return { rows: itineraryRows, polished: false };
  }
  const prompt = buildTravelDocumentPolishPrompt(itineraryRows);
  const llmResult = await llmClient.completeJson(prompt);
  const contents = llmResult.parsed && Array.isArray(llmResult.parsed.contents) ? llmResult.parsed.contents : null;
  if (!contents || contents.length !== itineraryRows.length) {
    return { rows: itineraryRows, polished: false };
  }
  const rows = itineraryRows.map((row, i) => ({
    ...row,
    content: typeof contents[i] === "string" && contents[i].trim() ? contents[i].trim() : row.content,
  }));
  return { rows, polished: true, latencyMs: llmResult.latencyMs };
}

module.exports = { polishItineraryContents };
