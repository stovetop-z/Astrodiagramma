export const forecast = {
    sunrise: null,
    sunset: null,
    dailyWeather: null,
    hourlyWeather: null,
    elevation: null,
    idealHours: null,
    goodNights: null,

    findGoodNights() {

    },

    setForecast(suntimes, weather) {
        this.sunrise = suntimes?.sunrise;
        this.sunset = suntimes?.sunset;
        this.dailyWeather = weather.daily;
        this.hourlyWeather = weather.hourly;
        this.elevation = weather.elevation;
        
    },
};