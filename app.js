const info = document.getElementById("info");
const channelsList = document.getElementById("channels");
const player = document.getElementById("player");

let hls = null;

// Flask backend adresa.
// Ako sve pokreće Flask, ostavi prazno "".
// Tada će fetch ići na /api/channels.
// Ako frontend pokrećeš preko Live Server-a, a Flask je na 5000,
// promijeni u: "http://127.0.0.1:5000"
const API_BASE_URL = "";

// Kreiranje globusa
const globe = Globe()
  .globeImageUrl("//unpkg.com/three-globe/example/img/earth-blue-marble.jpg")
  .bumpImageUrl("//unpkg.com/three-globe/example/img/earth-topology.png")
  .backgroundImageUrl("//unpkg.com/three-globe/example/img/night-sky.png")
  (document.getElementById("globe"));


// Učitavanje država na globus
fetch("https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson")
  .then(response => response.json())
  .then(countries => {
    globe
      .polygonsData(countries.features)
      .polygonCapColor(() => "rgba(0, 150, 255, 0.25)")
      .polygonSideColor(() => "rgba(0, 100, 200, 0.15)")
      .polygonStrokeColor(() => "#111")
      .polygonAltitude(0.01)
      .onPolygonClick(country => {
        const countryName = country.properties.name;

        console.log("Kliknuta država:", countryName);
        console.log("Podaci države:", country.properties);

        loadChannels(countryName);
      });
  })
  .catch(error => {
    console.error("Greška pri učitavanju mape:", error);
    info.textContent = "Greška pri učitavanju mape.";
  });

async function loadChannels(countryName) {
  info.textContent = `Učitavam IPTV kanale za: ${countryName}`;
  channelsList.innerHTML = "";

  stopCurrentStream();

  try {
    const url = `${API_BASE_URL}/api/channels?country=${encodeURIComponent(countryName)}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Backend greška: ${response.status}`);
    }

    const data = await response.json();

    if (!data.channels || data.channels.length === 0) {
      info.textContent = `Nema dostupnih IPTV kanala za: ${countryName}`;
      return;
    }

    info.textContent = `${data.country || countryName}: pronađeno ${data.channels.length} kanala`;

    data.channels.forEach(channel => {
      const li = document.createElement("li");

      li.textContent = channel.name;
      li.style.cursor = "pointer";

      li.addEventListener("click", () => {
        playChannel(channel.url);
      });

      channelsList.appendChild(li);
    });

  } catch (error) {
    console.error("Greška pri dohvaćanju kanala:", error);

    info.textContent =
      "Ne mogu dohvatiti kanale. Provjeri je li Flask backend pokrenut.";
  }
}

function playChannel(url) {
  if (!url) {
    alert("Ovaj kanal nema stream URL.");
    return;
  }

  stopCurrentStream();

  if (player.canPlayType("application/vnd.apple.mpegurl")) {
    player.src = url;
    player.play();
    return;
  }

  if (Hls.isSupported()) {
    hls = new Hls();

    hls.loadSource(url);
    hls.attachMedia(player);

    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      player.play();
    });

    hls.on(Hls.Events.ERROR, (event, data) => {
      console.error("HLS greška:", data);
    });

    return;
  }

  alert("Tvoj browser ne podržava HLS stream.");
}

function stopCurrentStream() {
  if (hls) {
    hls.destroy();
    hls = null;
  }

  player.pause();
  player.removeAttribute("src");
  player.load();
}