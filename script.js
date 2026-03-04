// ─── Imports ──────────────────────────────────────────────────────────────────

import { initAutocomplete } from "./autocomplete.js";
import { fetchLandmark, clearLandmark } from "./landmark.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const WEATHER_API_URL = "https://api.weatherapi.com/v1/forecast.json";
const WEATHER_API_KEY = "b69280c1a0ad4c0a94b21722241405";
const DAYS_OF_WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// ─── DOM References ───────────────────────────────────────────────────────────

const el = {
  bg:             document.querySelector(".bgImgDefault"),
  form:           document.querySelector("form"),
  tempSlider:     document.querySelector("#tempSlider"),
  cityInput:      document.querySelector("#city"),

  infoWrapper:    document.querySelector(".infoWrapper"),
  forecastWrapper:document.querySelector(".forecastWrapper"),

  cityName:       document.querySelector(".cityName"),
  regionCountry:  document.querySelector(".regionAndCountry"),
  localTime:      document.querySelector(".localtimeContainer"),

  currentIcon:    document.querySelector(".currentDayTempImg"),
  currentTemp:    document.querySelector(".currentDayTempText"),
  maxTemp:        document.querySelector(".currentDayMaxTempText"),
  minTemp:        document.querySelector(".currentDayMinTempText"),

  day2Name:       document.querySelector(".day2Name"),
  day2Icon:       document.querySelector(".day2TempImg"),
  day2Temp:       document.querySelector(".day2TempText"),

  day3Name:       document.querySelector(".day3Name"),
  day3Icon:       document.querySelector(".day3TempImg"),
  day3Temp:       document.querySelector(".day3TempText"),
};

// ─── State ────────────────────────────────────────────────────────────────────

let weatherData = null;

// ─── Init ─────────────────────────────────────────────────────────────────────

// Remove leftover background classes on first load
el.bg.classList.remove("bgImgCold", "bgImgHot");

// Wire up autocomplete — triggers a full search on city selection
initAutocomplete(el.cityInput, handleSearch);

// Prevent form submission from reloading the page
el.form.addEventListener("submit", (e) => {
  e.preventDefault();
  handleSearch();
});

// Re-render temperatures in the new unit whenever the toggle changes
el.tempSlider.addEventListener("change", () => renderTemperatures(weatherData));

// ─── Search Handler ───────────────────────────────────────────────────────────

function handleSearch() {
  const city = el.cityInput.value.trim();
  if (!city) return;

  resetUI();
  loadWeather(city);
}

// ─── Weather API ──────────────────────────────────────────────────────────────

async function loadWeather(city) {
  try {
    const url = `${WEATHER_API_URL}?key=${WEATHER_API_KEY}&days=3&q=${encodeURIComponent(city)}`;
    const response = await fetch(url, { mode: "cors" });

    if (!response.ok) throw new Error(`Weather API responded with status ${response.status}`);

    const data = await response.json();
    weatherData = data;

    renderWeather(data);
    fetchLandmark(city);
  } catch (error) {
    console.error("Failed to load weather data:", error);
  }
}

// ─── Rendering ────────────────────────────────────────────────────────────────

function renderWeather(data) {
  const { location, current, forecast } = data;

  // Derive the next two day names from the local time at the searched city
  const localDate = new Date(location.localtime);
  const todayIndex = localDate.getDay();
  el.day2Name.textContent = DAYS_OF_WEEK[(todayIndex + 1) % 7];
  el.day3Name.textContent = DAYS_OF_WEEK[(todayIndex + 2) % 7];

  // Location info
  el.cityName.textContent = location.name;
  el.regionCountry.textContent = `${location.region}, ${location.country}`;
  el.localTime.textContent = location.localtime;

  // Background reflects day/night at the searched city
  const isDay = current.is_day === 1;
  el.bg.classList.remove("bgImgDefault", "bgImgHot", "bgImgCold");
  el.bg.classList.add(isDay ? "bgImgHot" : "bgImgCold");

  // Weather icons
  el.currentIcon.src = `https:${current.condition.icon}`;
  el.day2Icon.src    = `https:${forecast.forecastday[1].day.condition.icon}`;
  el.day3Icon.src    = `https:${forecast.forecastday[2].day.condition.icon}`;

  // Show the panels
  el.infoWrapper.style.display = "flex";
  el.forecastWrapper.style.display = "flex";

  renderTemperatures(data);
}

function renderTemperatures(data) {
  if (!data) return;

  const { current, forecast } = data;
  const useFahrenheit = el.tempSlider.checked;
  const unit = useFahrenheit ? "°F" : "°C";

  // Pick the right temperature fields based on the toggle
  const currentTemp = useFahrenheit ? current.temp_f              : current.temp_c;
  const maxTemp     = useFahrenheit ? forecast.forecastday[0].day.maxtemp_f : forecast.forecastday[0].day.maxtemp_c;
  const minTemp     = useFahrenheit ? forecast.forecastday[0].day.mintemp_f : forecast.forecastday[0].day.mintemp_c;
  const day2Avg     = useFahrenheit ? forecast.forecastday[1].day.avgtemp_f : forecast.forecastday[1].day.avgtemp_c;
  const day3Avg     = useFahrenheit ? forecast.forecastday[2].day.avgtemp_f : forecast.forecastday[2].day.avgtemp_c;

  el.currentTemp.textContent = `${currentTemp}${unit}`;
  el.maxTemp.textContent     = `Max temp.: ${maxTemp}${unit}`;
  el.minTemp.textContent     = `Min temp.: ${minTemp}${unit}`;
  el.day2Temp.textContent    = `Avg temp.: ${day2Avg}${unit}`;
  el.day3Temp.textContent    = `Avg temp.: ${day3Avg}${unit}`;
}

// ─── UI Helpers ───────────────────────────────────────────────────────────────

// Clears all displayed data before a new search
function resetUI() {
  el.currentTemp.textContent = "";
  el.maxTemp.textContent     = "";
  el.minTemp.textContent     = "";
  el.localTime.textContent   = "";
  clearLandmark();
}
