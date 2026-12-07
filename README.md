# Astrodiagramma

Astrodiagramma is an astronomy desktop prototype built with Electron, HTML, CSS, and JavaScript. It stores an observer's location and field of view, loads a celestial-object catalog, and requests weather forecasts for the observer's coordinates.

The application is a work in progress. The sky canvas currently draws a placeholder background and star; catalog-based sky rendering and the settings and weather interfaces are not yet complete.

## Getting started

Install Node.js and npm, then run the following from the project directory:

```sh
npm install
npm start
```

The app is intended to run on macOS and Linux. It opens a desktop window; a separate web server is not required. Quit and restart the app after changing `electron.cjs` or `preload.cjs`.

On first launch, enter a name, username, field-of-view radius, and latitude and longitude. Leave both coordinate fields blank, or enter zero for both, to estimate your location using [ipapi.co](https://ipapi.co/). This sends your public IP address to the service and may produce an imprecise location. You can enter coordinates manually instead.

## Settings and weather

During development, the app reads and writes `resources/configs/user_state.json`. To show the setup form again, set `exists` to `false` in that file and reload the app. This file may contain your name and location; review it before sharing or committing it.

When the main view opens, the app requests a forecast from the [National Weather Service API](https://www.weather.gov/documentation/services-web-api) using the saved coordinates. It stores the response in `resources/database/weather_forecast.json` and caches it in the exported `weather` object in `scripts/weather.js`. Requests require an internet connection and NWS forecast coverage, which is primarily in the United States and its territories. Weather errors are logged without preventing the main view from opening; the saved forecast is not currently loaded as an offline fallback.

In a packaged app, settings and forecast files are stored in Electron's user-data directory rather than the project directory. Packaging and distribution are not yet configured in this repository.

## Build a celestial catalog

`dpy.py` uses Python 3.10 or newer and the standard library to combine OpenNGC and HYG data into a magnitude-filtered catalog. By default it downloads the source CSVs. For example, to generate the JSON file used by the app:

```sh
python3 dpy.py --max-mag 12 --out resources/database/sky_mag12.json
```

Use `--out catalog.sqlite` to produce SQLite instead. The script replaces an existing SQLite output file. Local source paths can be supplied with `--ngc`, `--addendum`, and `--hyg`; run `python3 dpy.py --help` for the full options. Generating a catalog requires access to the source data and may take time.

## Project layout

- `electron.cjs` — desktop window, filesystem operations, and network requests.
- `preload.cjs` — bridge between the page and Electron's main process.
- `index.html`, `templates/`, and `styles/` — interface markup and styling.
- `scripts/` — setup, user state, canvas, catalog, and weather code.
- `resources/configs/` — development settings.
- `resources/database/` — celestial catalog and generated weather forecast.
- `resources/assets/` — weather icons.
- `dpy.py` — OpenNGC and HYG catalog builder.

## License

The project is licensed under the [MIT License](LICENSE). Consult the original data providers for the terms and attribution requirements of their datasets.
