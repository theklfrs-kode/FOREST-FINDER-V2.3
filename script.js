const CITY_GROUND = {
  lat: 52.9399391,
  lon: -1.1328568
};

const locateBtn = document.getElementById("locateBtn");
const compassBtn = document.getElementById("compassBtn");
const statusEl = document.getElementById("status");
const milesEl = document.getElementById("miles");
const yardsEl = document.getElementById("yards");
const directionText = document.getElementById("directionText");
const star = document.getElementById("star");

let latestBearing = null;
let latestHeading = null;
let compassEnabled = false;

function toRad(deg) {
  return deg * Math.PI / 180;
}

function toDeg(rad) {
  return rad * 180 / Math.PI;
}

function normalise(deg) {
  return (deg + 360) % 360;
}

function distanceMetres(lat1, lon1, lat2, lon2) {
  const R = 6371000;

  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);

  const dPhi = toRad(lat2 - lat1);
  const dLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) *
    Math.sin(dLambda / 2) * Math.sin(dLambda / 2);

  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function bearing(lat1, lon1, lat2, lon2) {
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);

  const lambda1 = toRad(lon1);
  const lambda2 = toRad(lon2);

  const y = Math.sin(lambda2 - lambda1) * Math.cos(phi2);

  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(lambda2 - lambda1);

  return normalise(toDeg(Math.atan2(y, x)));
}

function updateStar() {
  if (latestBearing === null) return;

  let angle = latestBearing;

  if (compassEnabled && latestHeading !== null) {
    angle = normalise(latestBearing - latestHeading);
  }

  star.style.transform =
    `translate(-50%, -50%) rotate(${angle}deg) translateY(-108px) rotate(${-angle}deg)`;
}

function updatePosition(position) {
  const lat = position.coords.latitude;
  const lon = position.coords.longitude;

  const metres = distanceMetres(lat, lon, CITY_GROUND.lat, CITY_GROUND.lon);

  const miles = metres / 1609.344;
  const yards = metres * 1.0936133;

  latestBearing = bearing(lat, lon, CITY_GROUND.lat, CITY_GROUND.lon);

  milesEl.textContent = miles < 10 ? miles.toFixed(2) : miles.toFixed(1);
  yardsEl.textContent = Math.round(yards).toLocaleString();

  updateStar();

  statusEl.textContent =
    `Bearing: ${Math.round(latestBearing)}°. GPS accuracy: about ${Math.round(position.coords.accuracy)} metres.`;

  updateDirectionMessage();
}

function updateDirectionMessage() {
  if (latestBearing === null || latestHeading === null) {
    directionText.textContent = "Turn to find the Ground";
    return;
  }

  const relative = normalise(latestBearing - latestHeading);

  let message = "The Ground is ahead";

  if (relative >= 20 && relative < 160) {
    message = "The Ground is to your right";
  } else if (relative >= 160 && relative <= 200) {
    message = "The Ground is behind you";
  } else if (relative > 200 && relative <= 340) {
    message = "The Ground is to your left";
  }

  directionText.textContent = message;
}

function orientationHandler(event) {
  let heading = null;

  if (typeof event.webkitCompassHeading === "number") {
    heading = event.webkitCompassHeading;
  } else if (typeof event.alpha === "number") {
    heading = 360 - event.alpha;
  }

  if (heading === null) return;

  latestHeading = normalise(heading);

  updateStar();
  updateDirectionMessage();
}

async function enableCompass() {
  if (!window.DeviceOrientationEvent) {
    statusEl.textContent = "Device orientation is not supported.";
    return;
  }

  try {
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      const permission = await DeviceOrientationEvent.requestPermission();

      if (permission !== "granted") {
        statusEl.textContent = "Compass permission denied.";
        return;
      }
    }

    compassEnabled = true;

    window.addEventListener("deviceorientation", orientationHandler, true);

    compassBtn.textContent = "LIVE COMPASS ENABLED";

    statusEl.textContent =
      "Turn your phone. The star points towards The City Ground.";

  } catch (err) {
    statusEl.textContent = "Compass could not be enabled.";
  }
}

function locate() {
  if (!navigator.geolocation) {
    statusEl.textContent = "Geolocation not supported.";
    return;
  }

  navigator.geolocation.watchPosition(updatePosition, () => {
    statusEl.textContent = "Could not get your location.";
  }, {
    enableHighAccuracy: true,
    maximumAge: 1000,
    timeout: 12000
  });
}

locateBtn.addEventListener("click", locate);
compassBtn.addEventListener("click", enableCompass);
