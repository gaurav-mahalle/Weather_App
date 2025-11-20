// Configuration
const CONFIG = {
    DEFAULT_LAT: 51.5074, // London
    DEFAULT_LON: -0.1278,
    GEOCODING_API: 'https://geocoding-api.open-meteo.com/v1/search',
    WEATHER_API: 'https://api.open-meteo.com/v1/forecast'
};

// DOM Elements
const elements = {
    map: document.getElementById('map-background'),
    searchInput: document.getElementById('search-input'),
    searchBtn: document.getElementById('search-btn'),
    cityName: document.getElementById('city-name'),
    dateTime: document.getElementById('date-time'),
    temperature: document.getElementById('temperature'),
    condition: document.getElementById('condition'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('wind-speed'),
    feelsLike: document.getElementById('feels-like'),
    loading: document.getElementById('loading-indicator'),
    weatherInfo: document.getElementById('weather-info'),
    errorMsg: document.getElementById('error-message')
};

// Initialize Map
let map;

function initMap() {
    map = L.map('map-background', {
        zoomControl: false,
        attributionControl: false
    }).setView([CONFIG.DEFAULT_LAT, CONFIG.DEFAULT_LON], 13);

    // CartoDB Dark Matter Tiles for premium look
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);
}

// Weather Codes Mapping (WMO Code -> Description)
const weatherCodes = {
    0: 'Clear sky',
    1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Depositing rime fog',
    51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
    85: 'Slight snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail'
};

function getWeatherDescription(code) {
    return weatherCodes[code] || 'Unknown';
}

// Fetch Weather Data
async function fetchWeather(lat, lon, name) {
    showLoading(true);
    elements.errorMsg.classList.add('hidden');

    try {
        const url = `${CONFIG.WEATHER_API}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`;
        const response = await fetch(url);

        if (!response.ok) throw new Error('Weather data fetch failed');

        const data = await response.json();
        updateUI(data, name);
        updateMap(lat, lon);

    } catch (error) {
        console.error(error);
        elements.errorMsg.classList.remove('hidden');
        elements.errorMsg.textContent = "Failed to load weather data.";
    } finally {
        showLoading(false);
    }
}

// Search City
async function searchCity(query) {
    if (!query) return;

    showLoading(true);
    elements.errorMsg.classList.add('hidden');

    try {
        const url = `${CONFIG.GEOCODING_API}?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
        const response = await fetch(url);
        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error('City not found');
        }

        const result = data.results[0];
        fetchWeather(result.latitude, result.longitude, result.name);

    } catch (error) {
        console.error(error);
        elements.errorMsg.classList.remove('hidden');
        elements.errorMsg.textContent = "City not found. Please try again.";
        showLoading(false);
    }
}

// Update UI
function updateUI(data, cityName) {
    // Show weather info if hidden
    elements.weatherInfo.classList.remove('hidden');

    const current = data.current;

    elements.cityName.textContent = cityName;
    elements.temperature.textContent = Math.round(current.temperature_2m);
    elements.condition.textContent = getWeatherDescription(current.weather_code);
    elements.humidity.textContent = `${current.relative_humidity_2m}%`;
    elements.windSpeed.textContent = `${current.wind_speed_10m} km/h`;
    elements.feelsLike.textContent = `${Math.round(current.apparent_temperature)}°`;

    // Format Date
    const now = new Date();
    const options = { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' };
    elements.dateTime.textContent = now.toLocaleDateString('en-US', options);
}

// Update Map
function updateMap(lat, lon) {
    map.flyTo([lat, lon], 10, {
        animate: true,
        duration: 2
    });
}

// Helper: Loading State
function showLoading(isLoading) {
    if (isLoading) {
        elements.loading.classList.remove('hidden');
        elements.weatherInfo.style.opacity = '0.5';
    } else {
        elements.loading.classList.add('hidden');
        elements.weatherInfo.style.opacity = '1';
    }
}

// Event Listeners
elements.searchBtn.addEventListener('click', () => {
    searchCity(elements.searchInput.value);
});

elements.searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchCity(elements.searchInput.value);
    }
});

// Init
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    // Initial load removed as per user request
});
