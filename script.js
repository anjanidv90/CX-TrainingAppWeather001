/* ========================================
   WEATHER APP JAVASCRIPT
   Modern Weather Application Script
   ======================================== */

// ========== API Configuration ==========
// Using wttr.in API - Free weather API, no API key required!
const API_BASE_URL = 'https://wttr.in';

// ========== DOM Elements ==========
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const weatherCard = document.getElementById('weatherCard');
const errorContainer = document.getElementById('errorContainer');
const errorMessage = document.getElementById('errorMessage');
const loadingSpinner = document.getElementById('loadingSpinner');
const defaultMessage = document.getElementById('defaultMessage');

// Weather display elements
const cityName = document.getElementById('cityName');
const date = document.getElementById('date');
const temperature = document.getElementById('temperature');
const weatherCondition = document.getElementById('weatherCondition');
const weatherIcon = document.getElementById('weatherIcon');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('windSpeed');
const feelsLike = document.getElementById('feelsLike');
const pressure = document.getElementById('pressure');

// ========== Event Listeners ==========
/**
 * Attach event listeners to search button and input field
 */
function initializeEventListeners() {
    // Search button click
    searchBtn.addEventListener('click', handleSearch);

    // Enter key press in search input
    searchInput.addEventListener('keypress', (event) => {
        if (event.key === 'Enter') {
            handleSearch();
        }
    });

    // Clear error on input focus
    searchInput.addEventListener('focus', () => {
        hideError();
    });
}

// ========== Search Handler ==========
/**
 * Handle search when user clicks search button or presses Enter
 * Validates input and initiates weather fetch
 */
async function handleSearch() {
    const cityInput = searchInput.value.trim();

    // Validate empty input
    if (!cityInput) {
        showError('Please enter a city name');
        return;
    }

    // Fetch weather data
    await fetchWeatherData(cityInput);
}

// ========== Fetch Weather Data ==========
/**
 * Fetch weather data from wttr.in API
 * Uses async/await with proper error handling
 * @param {string} city - The city name to fetch weather for
 */
async function fetchWeatherData(city) {
    try {
        // Show loading state
        showLoadingSpinner();
        hideError();
        hideWeatherCard();

        // Build API URL - wttr.in is free and doesn't require an API key
        const url = `${API_BASE_URL}/${encodeURIComponent(city)}?format=j1`;

        // Fetch data from API
        const response = await fetch(url);

        // Check if response is successful
        if (!response.ok) {
            throw new Error(`City "${city}" not found. Please check the spelling and try again.`);
        }

        // Parse JSON response
        const weatherData = await response.json();

        // Validate response data - check for required properties
        if (!weatherData) {
            throw new Error('No data received from API');
        }

        // Check if we have current condition data
        if (!weatherData.current_condition || !Array.isArray(weatherData.current_condition) || weatherData.current_condition.length === 0) {
            throw new Error('Invalid weather data: current condition not found');
        }

        // Check if we have location data
        if (!weatherData.nearest_area || !Array.isArray(weatherData.nearest_area) || weatherData.nearest_area.length === 0) {
            throw new Error('Invalid weather data: location not found');
        }

        // Update UI with weather data
        updateWeatherUI(weatherData, city);

        // Update background based on weather condition
        updateBackgroundTheme(weatherData);

        // Clear search input on success
        searchInput.value = '';

    } catch (error) {
        // Handle errors
        console.error('Fetch error:', error);
        handleError(error);
    } finally {
        // Always hide loading spinner
        hideLoadingSpinner();
    }
}

// ========== Update Weather UI ==========
/**
 * Update the weather card with fetched data from wttr.in
 * @param {object} data - Weather data from wttr.in API
 * @param {string} cityName_input - City name from user input
 */
function updateWeatherUI(data, cityName_input) {
    try {
        // Extract current weather data from wttr.in response with safe access
        const current = data.current_condition?.[0];
        const nearest = data.nearest_area?.[0];
        
        // Validate we have the required data
        if (!current) {
            throw new Error('Weather condition data is missing');
        }
        
        if (!nearest) {
            throw new Error('Location data is missing');
        }

        // Extract location data safely
        const location = nearest.areaName?.[0]?.value || cityName_input;
        const country = nearest.country?.[0]?.value || 'Unknown';
        
        // Get temperature values with fallbacks
        const temp = current.temp_C || current.temperature || 0;
        const feelsLikeTemp = current.FeelsLikeC || temp;
        const humid = current.humidity || 0;
        const press = current.pressure || 0;
        const desc = current.weatherDesc?.[0]?.value || 'No description';
        const windKph = current.windspeedKmph || 0;
        
        // Convert wind speed from km/h to m/s (divide by 3.6)
        const windMs = (windKph / 3.6).toFixed(1);
        
        // Get weather icon from wttr.in
        const weatherIcon_url = current.weatherIconUrl?.[0]?.value || 'https://cdn.worldweatheronline.com/images/wsymbols01_png_64/na.png';

        // Update city name and country
        cityName.textContent = `${location}, ${country}`;

        // Update date
        const dateObj = new Date();
        date.textContent = dateObj.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        // Update temperature
        temperature.textContent = Math.round(temp);

        // Update weather condition
        weatherCondition.textContent = desc;

        // Update weather icon from wttr.in
        weatherIcon.src = weatherIcon_url;
        weatherIcon.alt = desc;
        weatherIcon.onerror = function() {
            // Fallback icon if the URL fails
            this.src = 'https://cdn.worldweatheronline.com/images/wsymbols01_png_64/na.png';
        };

        // Update humidity
        humidity.textContent = `${humid}%`;

        // Update wind speed
        windSpeed.textContent = `${windMs} m/s`;

        // Update feels like temperature
        feelsLike.textContent = `${Math.round(feelsLikeTemp)}°C`;

        // Update pressure
        pressure.textContent = `${press} hPa`;

        // Show weather card and hide default message
        showWeatherCard();
        hideDefaultMessage();

    } catch (error) {
        console.error('UI Update error:', error);
        handleError(new Error(`Failed to display weather: ${error.message}`));
    }
}

// ========== Background Theme Update ==========
/**
 * Update body background based on weather condition and time
 * @param {object} data - Weather data from wttr.in API
 */
function updateBackgroundTheme(data) {
    try {
        const current = data.current_condition?.[0];
        const nearest = data.nearest_area?.[0];
        
        if (!current || !nearest) {
            console.warn('Cannot update background: missing weather or location data');
            document.body.classList.add('cloudy');
            return;
        }

        const desc = (current.weatherDesc?.[0]?.value || 'cloudy').toLowerCase();
        const astronomy = nearest.astronomy?.[0];
        
        // Set default day theme (assume it's day time if astronomy data is missing)
        let isNight = false;
        
        if (astronomy) {
            try {
                // Parse time strings from wttr.in (format: "12:34 PM")
                const sunriseStr = astronomy.sunrise || '06:00 AM';
                const sunsetStr = astronomy.sunset || '06:00 PM';
                const now = new Date();
                const currentTime = now.getHours() * 60 + now.getMinutes(); // Convert to minutes for easier comparison
                
                // Simple time parsing (this is approximate)
                const sunriseHour = parseInt(sunriseStr.split(':')[0]);
                const sunsetHour = parseInt(sunsetStr.split(':')[0]);
                
                isNight = now.getHours() < sunriseHour || now.getHours() >= sunsetHour;
            } catch (e) {
                console.warn('Could not parse astronomy data:', e);
            }
        }

        // Remove all existing weather classes
        document.body.classList.remove('sunny', 'cloudy', 'rainy', 'snowy', 'night');

        // Add appropriate class based on weather description
        if (isNight) {
            document.body.classList.add('night');
        } else if (desc.includes('sunny') || desc.includes('clear')) {
            document.body.classList.add('sunny');
        } else if (desc.includes('cloud')) {
            document.body.classList.add('cloudy');
        } else if (desc.includes('rain') || desc.includes('drizzle')) {
            document.body.classList.add('rainy');
        } else if (desc.includes('snow')) {
            document.body.classList.add('snowy');
        } else {
            document.body.classList.add('cloudy');
        }
    } catch (error) {
        console.error('Background theme error:', error);
        document.body.classList.add('cloudy');
    }
}

// ========== Error Handling ==========
/**
 * Handle and display errors
 * @param {Error} error - The error object
 */
function handleError(error) {
    const errorMsg = error.message || 'An unexpected error occurred. Please try again.';
    console.error('❌ Weather App Error:', errorMsg);
    console.error('Full error:', error);
    showError(errorMsg);
    hideWeatherCard();
    showDefaultMessage();
}

// ========== UI Helper Functions ==========

/**
 * Show loading spinner
 */
function showLoadingSpinner() {
    loadingSpinner.classList.remove('hidden');
}

/**
 * Hide loading spinner
 */
function hideLoadingSpinner() {
    loadingSpinner.classList.add('hidden');
}

/**
 * Show error message
 * @param {string} message - Error message to display
 */
function showError(message) {
    errorMessage.textContent = message;
    errorContainer.classList.remove('hidden');
}

/**
 * Hide error message
 */
function hideError() {
    errorContainer.classList.add('hidden');
}

/**
 * Show weather card
 */
function showWeatherCard() {
    weatherCard.classList.remove('hidden');
}

/**
 * Hide weather card
 */
function hideWeatherCard() {
    weatherCard.classList.add('hidden');
}

/**
 * Show default message
 */
function showDefaultMessage() {
    defaultMessage.classList.remove('hidden');
}

/**
 * Hide default message
 */
function hideDefaultMessage() {
    defaultMessage.classList.add('hidden');
}

// ========== Initialize Application ==========
/**
 * Initialize the weather application
 * Run when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', () => {
    // Initialize event listeners
    initializeEventListeners();

    // Focus on search input for better UX
    searchInput.focus();

    // Log initialization message
    console.log(
        '%cWeather App Ready! 🌤️',
        'color: #667eea; font-weight: bold; font-size: 16px;'
    );
    console.log(
        '%cUsing free wttr.in API - No API key required!',
        'color: #10b981; font-size: 12px;'
    );
    console.log(
        '%cTip: Open browser console (F12) to see detailed logs for debugging',
        'color: #f59e0b; font-size: 11px;'
    );
});

// ========== Additional Features ==========

/**
 * Allow fetching weather by coordinates (future enhancement)
 * @param {number} latitude
 * @param {number} longitude
 */
function getWeatherByCoordinates(latitude, longitude) {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`;
    // This function can be extended to support geolocation
}

/**
 * Format temperature for display
 * @param {number} temp - Temperature in Celsius
 * @returns {string} Formatted temperature
 */
function formatTemperature(temp) {
    return Math.round(temp);
}

/**
 * Format wind speed with proper units
 * @param {number} speed - Wind speed in m/s
 * @returns {string} Formatted wind speed
 */
function formatWindSpeed(speed) {
    return speed.toFixed(1);
}

// ========== Performance Optimization ==========

/**
 * Debounce search input to prevent excessive API calls
 * (Optional: Can be implemented if needed)
 */
function debounce(func, delay) {
    let timeoutId;
    return function (...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func(...args), delay);
    };
}

// ========== End of Script ==========
