// ─── Constants ────────────────────────────────────────────────────────────────

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_DELAY_MS = 300;
const MAX_RESULTS = 6;

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Attaches an autocomplete dropdown to a text input.
 *
 * @param {HTMLInputElement} inputEl  - The city search input element.
 * @param {Function}         onSelect - Called with no arguments when the user picks a city.
 */
export function initAutocomplete(inputEl, onSelect) {
  const dropdown = createDropdown(inputEl);

  let debounceTimer = null;

  // ── Event Listeners ────────────────────────────────────────────────────────

  inputEl.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const query = inputEl.value.trim();

    if (query.length < MIN_QUERY_LENGTH) {
      closeDropdown(dropdown);
      return;
    }

    debounceTimer = setTimeout(
      () => populateDropdown(query, dropdown, inputEl, onSelect),
      DEBOUNCE_DELAY_MS
    );
  });

  inputEl.addEventListener("keydown", (e) => {
    handleKeyboardNavigation(e, dropdown, inputEl, onSelect);
  });

  // Close dropdown when the user clicks anywhere outside the input area
  document.addEventListener("click", (e) => {
    if (!inputEl.parentNode.contains(e.target)) closeDropdown(dropdown);
  });
}

// ─── Dropdown Lifecycle ───────────────────────────────────────────────────────

function createDropdown(inputEl) {
  const ul = document.createElement("ul");
  ul.classList.add("autocompleteList");

  // The parent must be positioned so the dropdown can be absolutely placed
  inputEl.parentNode.style.position = "relative";
  inputEl.parentNode.appendChild(ul);

  return ul;
}

function closeDropdown(dropdown) {
  dropdown.innerHTML = "";
}

// ─── Data Fetching ────────────────────────────────────────────────────────────

async function populateDropdown(query, dropdown, inputEl, onSelect) {
  try {
    const places = await fetchCitySuggestions(query);
    const uniquePlaces = deduplicatePlaces(places);

    closeDropdown(dropdown);
    uniquePlaces.forEach((place) => {
      dropdown.appendChild(
        createDropdownItem(place, dropdown, inputEl, onSelect)
      );
    });
  } catch (err) {
    console.error("Autocomplete fetch failed:", err);
  }
}

async function fetchCitySuggestions(query) {
  const params = new URLSearchParams({
    q: query,
    featuretype: "city",
    limit: MAX_RESULTS,
    format: "json",
    addressdetails: 1,
  });

  const response = await fetch(`${NOMINATIM_URL}?${params}`, {
    headers: { "Accept-Language": "en" },
  });

  if (!response.ok)
    throw new Error(`Nominatim responded with status ${response.status}`);

  return response.json();
}

// ─── Data Helpers ─────────────────────────────────────────────────────────────

/**
 * Extracts a human-readable label and a plain city value from a Nominatim result.
 */
function parsePlaceData(place) {
  const city =
    place.address.city ||
    place.address.town ||
    place.address.village ||
    place.name;
  const state = place.address.state || "";
  const country = place.address.country || "";
  const label = [city, state, country].filter(Boolean).join(", ");

  return { city, label };
}

/**
 * Removes places that would produce duplicate dropdown labels.
 */
function deduplicatePlaces(places) {
  const seen = new Set();
  return places.reduce((unique, place) => {
    const { label } = parsePlaceData(place);
    if (!seen.has(label)) {
      seen.add(label);
      unique.push(place);
    }
    return unique;
  }, []);
}

// ─── Dropdown Item ────────────────────────────────────────────────────────────

function createDropdownItem(place, dropdown, inputEl, onSelect) {
  const { city, label } = parsePlaceData(place);

  const li = document.createElement("li");
  li.textContent = label;
  li.dataset.value = city;

  // mousedown fires before the input's blur event, keeping the dropdown open
  // long enough for the click to register before it would otherwise close
  li.addEventListener("mousedown", (e) => {
    e.preventDefault();
    inputEl.value = city;
    closeDropdown(dropdown);
    onSelect();
  });

  return li;
}

// ─── Keyboard Navigation ──────────────────────────────────────────────────────

function handleKeyboardNavigation(e, dropdown, inputEl, onSelect) {
  const items = [...dropdown.querySelectorAll("li")];
  const active = dropdown.querySelector("li.active");

  const keyActions = {
    ArrowDown: () => moveActiveItem(items, active, +1),
    ArrowUp: () => moveActiveItem(items, active, -1),
    Enter: () => selectActiveItem(active, dropdown, inputEl, onSelect),
    Escape: () => closeDropdown(dropdown),
  };

  const action = keyActions[e.key];
  if (action) {
    e.preventDefault();
    action();
  }
}

/**
 * Moves the highlighted item up or down, wrapping at the ends of the list.
 *
 * @param {HTMLElement[]} items     - All list items in the dropdown.
 * @param {HTMLElement|null} active - Currently highlighted item, if any.
 * @param {number} direction        - +1 for down, -1 for up.
 */
function moveActiveItem(items, active, direction) {
  if (!items.length) return;

  if (!active) {
    // Nothing highlighted yet — start from top or bottom
    const first = direction === 1 ? items[0] : items[items.length - 1];
    first.classList.add("active");
    return;
  }

  active.classList.remove("active");

  const currentIndex = items.indexOf(active);
  const nextIndex = (currentIndex + direction + items.length) % items.length;
  items[nextIndex].classList.add("active");
}

function selectActiveItem(active, dropdown, inputEl, onSelect) {
  if (!active) return;
  inputEl.value = active.dataset.value;
  closeDropdown(dropdown);
  onSelect();
}
