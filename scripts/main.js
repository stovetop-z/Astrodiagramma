import { resizeCanvas } from './ouranos.js';
import { user } from './user.js';
import { getWeather } from './weather.js';
import { getSunTimes } from './sun.js';

const container = document.getElementById('body');

async function showMain() {
    const [body, ouranos, snapshot] = await Promise.all([
        window.api.loadBody(), window.api.loadOuranos(), window.api.loadUserSnapshot(),
    ]);
    container.innerHTML = body;
    const canvasContainer = document.getElementById('canvas');
    canvasContainer.innerHTML = ouranos;

    const detailedInformation = document.getElementById("detailed-information");
    detailedInformation.innerHTML = snapshot;

    // Load snapshot
    const lat = document.getElementById("latitude");
    const lon = document.getElementById("longitude");
    const fR = document.getElementById("fovRadius");

    lat.textContent = `Latitude: ${user.coordinates.latitude}`;
    lon.textContent = `Longitude: ${user.coordinates.longitude}`;
    fR.textContent = `FOV Radius: ${user.fovRadius}`;

    // Load date window
    const dateWindow = document.getElementById("dates");

    dateWindow.textContent = `Forecasting for ${user.d}`

    const canvas = document.getElementById('ouranos');
    const ctx = canvas.getContext('2d');
    const resize = () => resizeCanvas(canvas, ctx);
    resize();
    window.addEventListener('resize', resize);
}

function firstTimeLogin(form) {
    return new Promise(async (resolve) => {
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            const button = document.querySelector('button[type=submit]');
            button.disabled = true;
            try {
                resolve(new FormData(form));
            } catch (error) {
                user.exists = false;
                button.disabled = false;
                console.error('Failed to complete setup:', error);
            }
        }, {once: true});
    });
}

function init() {
    user.setUser(); // pause
    console.log(`Init: user exists = ${user.exists}`);
}

async function main() {
    console.log(`Main: user exists: ${user.exists}`);
    if (user.exists === false) {
        // Load setup page
        container.innerHTML = await window.api.loadSetup();
        const errorMessage = document.getElementById('setup-error');
        const form = document.getElementById('setup');

        // Get form data after awaiting Promise
        const data = await firstTimeLogin(form);

        // After getting data, update user information/settings
        user.name = data.get('name').trim();
        user.username = data.get('username').trim();
        const latitude = data.get('latitude');
        const longitude = data.get('longitude');
        if ((latitude === '' && longitude === '') ||
            (latitude !== '' && longitude !== '' && Number(latitude) === 0 && Number(longitude) === 0)) {
            errorMessage.textContent = 'Detecting location… Please allow location access if prompted.';
            await user.loadLocation();
        } else if (latitude === '' || longitude === '') {
            throw new Error('Enter both coordinates, or leave both blank for automatic location.');
        } else {
            user.coordinates = { latitude: Number(latitude), longitude: Number(longitude) };
        }
        user.fovRadius = Number(data.get('fovRadius'));
        user.exists = true;

        // Save to JSON
        await user.saveUserSettings();  
    } 

    // Main page
    let weather_forecast = await getWeather(user.coordinates.latitude, user.coordinates.longitude);
    console.log(weather_forecast);
    await showMain();
}

init();
main().catch((error) => {
    console.log(`Failed to start app.`);
    throw new Error(error);
});