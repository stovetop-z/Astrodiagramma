export async function getWeather(latitude, longitude) {
    let loading = true;
    let forecast = null;
    let error = null;
    try {
        forecast = await window.api.fetchWeather(latitude, longitude);
        return forecast;
    } catch (err) {
        error = err.message;
        throw err;
    } finally {
        loading = false;
    }
}

async function queryDaily(daily) {
    const periods = daily.periods;
    const elevation = daily.elevation.value;

    periods.forEach(element => {
        const isDayTime = element.isDayTime;
        const startTime = element.startTime.match("([0-9]+(:[0-9]+)+)");
        const endTime = element.endTime.match("([0-9]+(:[0-9]+)+)");
        const temperature = element.temperature;
        const windSpeed = element.windSpeed;
        const windDir = element.windDirection;
        const probabilityOfPrecipitation = element.probabilityOfPrecipitation.value;
        const shortForecast = element.shortForecast;
        const icon = element.icon;
    });
}

async function queryHourly(hourly) {
    const periods = hourly.periods;
}

export async function queryForecast(forecast) {
    forecast.forEach(element => {
        switch (element.key) {
            case "daily": queryDaily(element.daily); break;
            case "hourly": queryHourly(element.hourly); break;
            default: console.log(element.key); break;
        }
    });
}