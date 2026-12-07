// Shared in-memory forecast for other modules to read.
export const weather = {
    forecast: null,
    loading: false,
    error: null,
};

export async function getWeather(latitude, longitude) {
    weather.loading = true;
    weather.error = null;
    try {
        const forecast = await window.api.fetchWeather(latitude, longitude);
        weather.forecast = forecast;
        return forecast;
    } catch (error) {
        weather.error = error.message;
        throw error;
    } finally {
        weather.loading = false;
    }
}