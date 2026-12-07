import { resizeCanvas } from './ouranos.js';
import { user } from './user.js';
import { getWeather } from './weather.js';

const container = document.getElementById('body');

async function showMain(user) {
    getWeather(user.coordinates.latitude, user.coordinates.longitude)
        .catch((error) => console.error('Failed to load weather:', error));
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

    const canvas = document.getElementById('ouranos');
    const ctx = canvas.getContext('2d');
    const resize = () => resizeCanvas(canvas, ctx);
    resize();
    window.addEventListener('resize', resize);
}

async function start() {
    await user.setUser();
    if (user.exists) {
        if (user.coordinates.latitude === 0 && user.coordinates.longitude === 0) {
            await user.loadLocation();
            await user.saveUserSettings();
        }
        await showMain(user);
        return;
    }

    container.innerHTML = await window.api.loadSetup();
    const form = document.getElementById('setup');
    const errorMessage = document.getElementById('setup-error');
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        errorMessage.textContent = '';
        try {
            const data = new FormData(form);
            user.name = data.get('name').trim();
            user.username = data.get('username').trim();
            const latitude = data.get('latitude');
            const longitude = data.get('longitude');
            if ((latitude === '' && longitude === '') ||
                (latitude !== '' && longitude !== '' && Number(latitude) === 0 && Number(longitude) === 0)) {
                errorMessage.textContent = 'Estimating location from your IP address…';
                await user.loadLocation();
            } else if (latitude === '' || longitude === '') {
                throw new Error('Enter both coordinates, or leave both blank for automatic location.');
            } else {
                user.coordinates = { latitude: Number(latitude), longitude: Number(longitude) };
            }
            user.fovRadius = Number(data.get('fovRadius'));
            user.exists = true;
            await user.saveUserSettings();
            await showMain(user);
        } catch (error) {
            user.exists = false;
            errorMessage.textContent = `Could not complete setup: ${error.message}`;
            button.disabled = false;
            console.error('Failed to complete setup:', error);
        }
    });
}

start().catch((error) => {
    console.error('Failed to start app:', error);
    container.textContent = `Failed to start app: ${error.message}`;
});
