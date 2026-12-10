export async function getSunTimes(lat, lng) {
    return await window.api.getSunTimes(lat, lng);
}