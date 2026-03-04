// ─── Constants ────────────────────────────────────────────────────────────────

const WIKI_SEARCH_URL  = "https://en.wikipedia.org/w/api.php";
const WIKI_SUMMARY_URL = "https://en.wikipedia.org/api/rest_v1/page/summary";
const DESCRIPTION_SENTENCE_COUNT = 3;
const THUMBNAIL_WIDTH_PX = 600;

// ─── DOM References ───────────────────────────────────────────────────────────

const el = {
  section: document.querySelector(".landmarkSection"),
  loader:  document.querySelector(".landmarkLoader"),
  img:     document.querySelector(".landmarkImg"),
  name:    document.querySelector(".landmarkName"),
  desc:    document.querySelector(".landmarkDesc"),
};

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Fetches and displays the most notable landmark for the given city.
 * Shows a loading state while the request is in flight.
 *
 * @param {string} city - The city name typed by the user.
 */
export async function fetchLandmark(city) {
  showLoadingState();

  try {
    const pageTitle  = await searchLandmarkTitle(city);
    const summary    = await fetchWikipediaSummary(pageTitle);

    renderLandmark(summary);
  } catch (error) {
    console.error("Failed to load landmark:", error);
    renderError();
  }
}

/**
 * Hides the landmark section entirely (called before a new search).
 */
export function clearLandmark() {
  el.section.style.display = "none";
}

// ─── Data Fetching ────────────────────────────────────────────────────────────

/**
 * Searches Wikipedia for the top result matching "famous landmark <city>"
 * and returns the page title of that result.
 *
 * @param  {string} city
 * @returns {Promise<string>} Wikipedia page title
 */
async function searchLandmarkTitle(city) {
  const params = new URLSearchParams({
    action:   "query",
    list:     "search",
    srsearch: `famous landmark ${city}`,
    srlimit:  1,
    format:   "json",
    origin:   "*",
  });

  const response = await fetch(`${WIKI_SEARCH_URL}?${params}`);
  if (!response.ok) throw new Error(`Wikipedia search failed with status ${response.status}`);

  const data = await response.json();
  const topResult = data.query.search[0];

  if (!topResult) throw new Error(`No landmark found for "${city}"`);

  return topResult.title;
}

/**
 * Fetches the summary (title, extract, thumbnail) for a Wikipedia page.
 *
 * @param  {string} pageTitle
 * @returns {Promise<Object>} Wikipedia summary object
 */
async function fetchWikipediaSummary(pageTitle) {
  const encodedTitle = encodeURIComponent(pageTitle.replace(/ /g, "_"));
  const response = await fetch(`${WIKI_SUMMARY_URL}/${encodedTitle}`);

  if (!response.ok) throw new Error(`Wikipedia summary failed with status ${response.status}`);

  return response.json();
}

// ─── Rendering ────────────────────────────────────────────────────────────────

function showLoadingState() {
  el.section.style.display = "flex";
  el.loader.style.display  = "flex";
  el.img.style.display     = "none";
  el.name.textContent      = "";
  el.desc.textContent      = "";
}

function renderLandmark(summary) {
  el.loader.style.display = "none";
  el.name.textContent     = summary.title;
  el.desc.textContent     = extractFirstSentences(summary.extract, DESCRIPTION_SENTENCE_COUNT);

  if (summary.thumbnail?.source) {
    loadThumbnail(summary.thumbnail.source, summary.title);
  }
}

function renderError() {
  el.loader.style.display = "none";
  el.name.textContent     = "Landmark info unavailable";
  el.desc.textContent     = "Could not load landmark data for this location.";
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Loads the landmark image, preferring a higher-resolution version.
 * Falls back to the original thumbnail URL if the high-res load fails.
 *
 * @param {string} originalSrc - Thumbnail URL returned by Wikipedia.
 * @param {string} altText     - Alt text for the image element.
 */
function loadThumbnail(originalSrc, altText) {
  // Wikipedia thumbnails follow the pattern /NNpx-filename — swap in a wider size
  const highResSrc = originalSrc.replace(/\/\d+px-/, `/${THUMBNAIL_WIDTH_PX}px-`);

  el.img.alt     = altText;
  el.img.src     = highResSrc;
  el.img.style.display = "block";
  el.img.onerror = () => {
    // High-res version doesn't exist for this image — use the original
    el.img.src = originalSrc;
  };
}

/**
 * Splits a block of text into sentences and returns the first N joined together.
 *
 * @param  {string} text
 * @param  {number} count - How many sentences to keep.
 * @returns {string}
 */
function extractFirstSentences(text, count) {
  if (!text) return "";
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
  return sentences.slice(0, count).join(" ");
}
