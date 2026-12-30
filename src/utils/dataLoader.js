/**
 * Fetches and validates the assessment filings JSON dataset from /filings.json.
 * Never throws silently — returns a structured result with explicit error messages.
 */
export async function loadFilingsDataset(url = '/filings.json') {
  let response;
  try {
    response = await fetch(url, { cache: 'no-store' });
  } catch (err) {
    throw new Error(
      `Network error while loading ${url}. Ensure the file exists in public/filings.json and the dev server is running. (${err.message})`
    );
  }

  if (!response.ok) {
    throw new Error(
      `Failed to load ${url} (HTTP ${response.status} ${response.statusText}).`
    );
  }

  const rawText = await response.text();
  if (!rawText || !rawText.trim()) {
    throw new Error(`The dataset at ${url} is empty.`);
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    throw new Error(
      `The dataset at ${url} contains invalid JSON and could not be parsed. (${err.message})`
    );
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(
      `Unexpected dataset format in ${url}: expected a top-level JSON object with company and filings fields.`
    );
  }

  if (!Array.isArray(parsed.filings)) {
    throw new Error(
      `Unexpected dataset format in ${url}: expected "filings" to be an array.`
    );
  }

  return parsed;
}
