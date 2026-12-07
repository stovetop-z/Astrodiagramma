export const units = {
    JD: 2451545.0,
    utc: Math.floor(Date.now() / 1000),
    d: utc - JD,
    T: d / 36525,

    normalizeHour(h){
        return h % 24;
    },

    degreeToHours(d) {
        return d / 15;
    },

    hoursToDegree(h) {
        return h * 15;
    },

    getUTC() {
        return Math.floor(Date.now() / 1000);
    },

    getGMST() {
        const d = this.getUTC - this.JD;
        const T = d / 36525;
        const gmst = 280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - T * T * T / 38710000;
        return gmst;
    },

    getLST(longitude) {
        return this.normalizeHour(this.getGMST() + this.degreeToHours(longitude));
    },

    getRA(longitude) {
        return this.hoursToDegree(this.getLST(longitude));
    },

    getRaDeclOfZenith(lat, lon) {
        const ra = this.getRA(lon);
        return ra, lat;
    }
};