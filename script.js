import { initAutocomplete } from "./autocomplete.js";
import { fetchLandmark, clearLandmark } from "./landmark.js";

const bgImg = document.querySelector(".bgImgDefault");
const submitBtn = document.querySelector(".submitBtn");
const tempSlider = document.querySelector("#tempSlider");
const citySelect = document.querySelector("#city");
const localTimeContainer = document.querySelector(".localtimeContainer");
const currentDayTempImg = document.querySelector(".currentDayTempImg");
const currentDayTempText = document.querySelector(".currentDayTempText");
const currentDayMaxTempText = document.querySelector(".currentDayMaxTempText");
const currentDayMinTempText = document.querySelector(".currentDayMinTempText");
const day2Name = document.querySelector(".day2Name");
const day2TempImg = document.querySelector(".day2TempImg");
const day2TempText = document.querySelector(".day2TempText");
const day3Name = document.querySelector(".day3Name");
const day3TempImg = document.querySelector(".day3TempImg");
const day3TempText = document.querySelector(".day3TempText");

let weatherData = null;
let nextday, nextday2;

initAutocomplete(citySelect, () => {
  clearVars();
  getTemp();
});

async function getTemp() {
  try {
    const weatherApi =
      "https://api.weatherapi.com/v1/forecast.json?key=b69280c1a0ad4c0a94b21722241405&days=3&q=";
    const response = await fetch(weatherApi + citySelect.value, {
      mode: "cors",
    });
    if (!response.ok) throw new Error("Network response was not ok.");
    const data = await response.json();
    weatherData = data;

    const localDate = new Date(data.location.localtime);
    const weekday = localDate.getDay();
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    nextday = days[(weekday + 1) % 7];
    nextday2 = days[(weekday + 2) % 7];

    updateUI(data);
    fetchLandmark(citySelect.value);
  } catch (error) {
    console.error("Error fetching weather:", error);
  }
}

function updateUI(data) {
  document.querySelector(".infoWrapper").style.display = "flex";
  document.querySelector(".forecastWrapper").style.display = "flex";
  document.querySelector(".cityName").textContent = data.location.name;
  document.querySelector(".regionAndCountry").textContent =
    data.location.region + ", " + data.location.country;
  localTimeContainer.innerText = data.location.localtime;

  if (data.current.is_day === 1) {
    bgImg.classList.remove("bgImgDefault", "bgImgCold");
    bgImg.classList.add("bgImgHot");
  } else {
    bgImg.classList.remove("bgImgDefault", "bgImgHot");
    bgImg.classList.add("bgImgCold");
  }

  currentDayTempImg.src = "https:" + data.current.condition.icon;
  day2Name.textContent = nextday;
  day3Name.textContent = nextday2;
  day2TempImg.src = "https:" + data.forecast.forecastday[1].day.condition.icon;
  day3TempImg.src = "https:" + data.forecast.forecastday[2].day.condition.icon;
  toggleTemp(data);
}

function clearVars() {
  currentDayMaxTempText.innerText = "";
  currentDayMinTempText.innerText = "";
  currentDayTempText.innerText = "";
  localTimeContainer.innerText = "";
  clearLandmark();
}

function toggleTemp(data) {
  if (!data) return;
  if (tempSlider.checked) {
    currentDayTempText.textContent = data.current.temp_f + "°F";
    currentDayMaxTempText.textContent =
      "Max temp.: " + data.forecast.forecastday[0].day.maxtemp_f + "°F";
    currentDayMinTempText.textContent =
      "Min temp.: " + data.forecast.forecastday[0].day.mintemp_f + "°F";
    day2TempText.textContent =
      "Avg temp.: " + data.forecast.forecastday[1].day.avgtemp_f + "°F";
    day3TempText.textContent =
      "Avg temp.: " + data.forecast.forecastday[2].day.avgtemp_f + "°F";
  } else {
    currentDayTempText.textContent = data.current.temp_c + "°C";
    currentDayMaxTempText.textContent =
      "Max temp.: " + data.forecast.forecastday[0].day.maxtemp_c + "°C";
    currentDayMinTempText.textContent =
      "Min temp.: " + data.forecast.forecastday[0].day.mintemp_c + "°C";
    day2TempText.textContent =
      "Avg temp.: " + data.forecast.forecastday[1].day.avgtemp_c + "°C";
    day3TempText.textContent =
      "Avg temp.: " + data.forecast.forecastday[2].day.avgtemp_c + "°C";
  }
}

const form = document.querySelector("form");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  clearVars();
  getTemp();
});

submitBtn.addEventListener("click", (e) => {
  e.preventDefault();
  clearVars();
  getTemp();
});

tempSlider.addEventListener("change", () => toggleTemp(weatherData));
bgImg.classList.remove("bgImgCold", "bgImgHot");
