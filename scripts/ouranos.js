export const ouranos = {
    somas: await window.api.loadSomas(),
    somasInFOV: {},
    fovRadius: 45,
    zenith: null,

    setZenith(zenith) {
        this.zenith = zenith;
    },

    setFOVRadius(fovRadius) {
        this.fovRadius = fovRadius;
    },

    queryFOV(magnitude) {
        // latitude = -90 to 90, longitude = -180 to 180
        this.somas.forEach(soma => {
            
        });
    }
};

export function resizeCanvas(canvas, ctx) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    // Match the internal pixel buffer to the displayed size
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    // Scale context so you can still draw using normal CSS pixels
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    draw(ctx, rect.width, rect.height);
}

export function draw(ctx, width, height) {
    // Sky background
    ctx.fillStyle = "#0b0f19";
    ctx.fillRect(0, 0, width, height);

    // Example crisp star in the center
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
}