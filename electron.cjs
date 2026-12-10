const { app, BrowserWindow, ipcMain } = require('electron');
const SunCalc = require('suncalc');
const fs = require('node:fs/promises');
const path = require('node:path');

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
        },
    });

    win.loadFile(path.join(__dirname, 'index.html'));
    win.webContents.openDevTools();
}

app.whenReady().then(() => {
    const dataDir = app.getPath('userData');
    const defaultsFile = path.join(__dirname, 'resources', 'configs', 'user_state.json');
    const defaultsDB = path.join(__dirname, 'resources', 'database', 'sky_mag12.json');
    const weatherFile = app.isPackaged ? path.join(dataDir, 'weather_forecast.json') : path.join(__dirname, 'resources', 'database', 'weather_forecast.json');
    const weatherSymbolsLocation = app.isPackaged ? dataDir : path.join(__dirname, 'resources', 'assets');

    // During development, keep the editable project file as the source of truth.
    // Packaged apps use a writable user-data file instead of the app bundle.
    const settingsFile = app.isPackaged ? path.join(dataDir, 'user_state.json') : defaultsFile;
    const databaseFile = app.isPackaged ? path.join(dataDir, 'sky_mag12.json') : defaultsDB;

    ipcMain.handle('moonPosition:get', async (_event, date, lat, lng) => {
        try {
            return await SunCalc.getMoonPosition(date, lat, lng);
        } catch (error) {
            console.log('Error loading moon alt and az.');
            return null;
        }
    });

    ipcMain.handle('suntime:get', async (_event, date, lat, lng) => {
        try {
            const times = SunCalc.getTimes(date, lat, lng);
            return { sunrise: times.sunrise, sunset: times.sunset };
        } catch (error) {
            console.log(`Error loading sun times.`);
            return null;
        }
    });

    ipcMain.handle('settings:load', async () => {
        try {
            return JSON.parse(await fs.readFile(settingsFile, 'utf8'));
        } catch(err) {
            if (err.code !== 'ENOENT' || !app.isPackaged) throw err;
            return JSON.parse(await fs.readFile(defaultsFile, 'utf8'));
        }
    });
    ipcMain.handle('weather-symbol:load', async (_event, fname) => {
        try {
            const fullPath = path.join(weatherSymbolsLocation, fname);
            return await fs.Promise.readFile(fullPath, 'utf8');
        } catch(err) {
            throw new Error(`Unable to load image ${fullPath}:`);
        }
    });
    ipcMain.handle('location:lookup', async () => {
        try {
            const response = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(15000) });
            if (!response.ok) throw new Error(`Location service returned HTTP ${response.status}`);
            const data = await response.json();
            if (data.error) throw new Error(data.reason || 'Location service could not determine your location');
            const { latitude, longitude } = data;
            if (typeof latitude !== 'number' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
                typeof longitude !== 'number' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
                throw new Error('Location service returned invalid coordinates');
            }
            return { latitude, longitude };
        } catch (err) {
            if (err.name === 'TimeoutError' || err.name === 'AbortError') {
                throw new Error('Location lookup timed out. Enter coordinates manually.');
            }
            throw new Error(`Location lookup failed: ${err.message}. Enter coordinates manually.`);
        }
    });
    ipcMain.handle('weather:fetch', async (_event, latitude, longitude) => {
        if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
            !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
            throw new Error('Invalid coordinates for weather forecast');
        }
        async function getNws(url) {
            const parsed = new URL(url);
            if (parsed.protocol !== 'https:' || parsed.hostname !== 'api.weather.gov' || parsed.port) {
                throw new Error('Weather service returned an invalid forecast URL');
            }
            const response = await fetch(parsed.href, {
                headers: { 'User-Agent': 'Astrodiagramma (https://github.com/stovetop-z/Astrodiagramma)', Accept: 'application/geo+json' },
                signal: AbortSignal.timeout(15000),
            });
            if (!response.ok) {
                if (response.status === 404) throw new Error('National Weather Service forecast unavailable for these coordinates');
                throw new Error(`National Weather Service returned HTTP ${response.status}`);
            }
            return response.json();
        }
        const points = await getNws(`https://api.weather.gov/points/${latitude.toFixed(4)},${longitude.toFixed(4)}`);
        if (!points.properties?.forecast || !points.properties?.forecastHourly) {
            throw new Error('National Weather Service did not provide forecast links');
        }
        const [daily, hourly] = await Promise.all([
            getNws(points.properties.forecast), getNws(points.properties.forecastHourly),
        ]);
        if (!Array.isArray(daily.properties?.periods) || daily.properties.periods.length === 0 ||
            !Array.isArray(hourly.properties?.periods) || hourly.properties.periods.length === 0) {
            throw new Error('National Weather Service returned an incomplete forecast');
        }
        const forecast = {
            provider: 'National Weather Service',
            coordinates: { latitude, longitude },
            fetchedAt: new Date().toISOString(),
            daily: daily.properties,
            hourly: hourly.properties,
        };
        await fs.mkdir(path.dirname(weatherFile), { recursive: true });
        await fs.writeFile(weatherFile, JSON.stringify(forecast, null, 2), 'utf8');
        return forecast;
    });
    ipcMain.handle('db:load', async () => {
        try {
            return JSON.parse(await fs.readFile(databaseFile, 'utf8'));
        } catch(err) {
            if(err.code !== 'ENOENT' || !app.isPackaged) throw err;
            return JSON.parse(await fs.readFile(defaultsDB, 'utf8'));
        }
    });

    ipcMain.handle('setup:load', () => {
        const template = path.join(__dirname, 'templates', 'setup.html');
        return fs.readFile(template, 'utf8');
    });
    ipcMain.handle('body:load', () => {
        const template = path.join(__dirname, 'templates', 'body.html');
        return fs.readFile(template, 'utf8');
    });
    ipcMain.handle('settings-page:load', () => {
        const template = path.join(__dirname, 'templates', 'settings.html');
        return fs.readFile(template, 'utf8');
    });
    ipcMain.handle('ouranos:load', () => {
        const template = path.join(__dirname, 'templates', 'ouranos.html');
        return fs.readFile(template, 'utf8');
    });
    ipcMain.handle('user-snapshot:load', () => {
        const template = path.join(__dirname, 'templates', 'user-snapshot.html');
        return fs.readFile(template, 'utf8');
    });

    ipcMain.handle('settings:save', async (_event, settings) => {
        await fs.mkdir(path.dirname(settingsFile), { recursive: true });
        await fs.writeFile(settingsFile, JSON.stringify(settings, null, 2), 'utf8');
    });

    createWindow();
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
