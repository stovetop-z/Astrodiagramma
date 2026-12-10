const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    getMooonPosition
    getSunTimes: (latitude, longitude) => ipcRenderer.invoke('suntime:get', latitude, longitude),
    loadSettings: () => ipcRenderer.invoke('settings:load'),
    lookupLocation: () => ipcRenderer.invoke('location:lookup'),
    loadWeatherSymbol: (fname) => ipcRenderer.invoke('weather-symbol:load', fname),
    fetchWeather: (latitude, longitude) => ipcRenderer.invoke('weather:fetch', latitude, longitude),
    loadSomas: () => ipcRenderer.invoke('db:load'),
    loadSetup: () => ipcRenderer.invoke('setup:load'),
    loadBody: () => ipcRenderer.invoke('body:load'),
    loadOuranos: () => ipcRenderer.invoke('ouranos:load'),
    loadUserSnapshot: () => ipcRenderer.invoke('user-snapshot:load'),
    loadSettingsPage: () => ipcRenderer.invoke('settings-page:load'),
    saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
});
