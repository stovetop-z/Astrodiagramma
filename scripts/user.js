export const user = {
    name: 'empty',
    exists: false,
    username: 'empty',
    coordinates: { latitude: 0.0, longitude: 0.0 },
    database: 'resources/database/sky_mag12.json',
    fovRadius: 45,
    date: new Date(),

    async loadLocation() {
        this.coordinates = await window.api.lookupLocation();
    },

    async setUser() {
        const settings = await window.api.loadSettings();
        console.log(settings.userCoordinates);
        this.name = settings.name;
        this.exists = settings.exists;
        this.username = settings.username;
        this.coordinates.latitude = parseFloat(settings.userCoordinates.latitude);
        this.coordinates.longitude = parseFloat(settings.userCoordinates.longitude);
        this.database = settings.database;
        this.fovRadius = settings.fovRadius;
    },

    async saveUserSettings() {
        await window.api.saveSettings({
            name: this.name,
            exists: this.exists,
            username: this.username,
            userCoordinates: this.coordinates,
            database: this.database,
            fovRadius: this.fovRadius,
        });
    },
};
