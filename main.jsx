import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { MapContainer, TileLayer, Marker, useMap, Polyline, Circle } from "react-leaflet";
import L from "leaflet";
import {
  Navigation, Search, LocateFixed, MapPin, Car, Footprints, Bike,
  BusFront, Download, Layers, Menu, X, Compass, Wifi, WifiOff,
  Route, Clock3, Info, ChevronDown
} from "lucide-react";
import "leaflet/dist/leaflet.css";
import "./style.css";

const DEFAULT_CENTER = [31.6904, -106.4245]; // Vista inicial; el usuario puede buscar cualquier lugar.
const MODES = [
  { id: "driving", label: "Auto", icon: Car, profile: "driving" },
  { id: "walking", label: "A pie", icon: Footprints, profile: "foot" },
  { id: "cycling", label: "Bicicleta", icon: Bike, profile: "bike" },
  { id: "transit", label: "Transporte", icon: BusFront, profile: null }
];

const pinIcon = L.divIcon({
  className: "nexo-pin-wrap",
  html: '<div class="nexo-pin"><span></span></div>',
  iconSize: [26, 34],
  iconAnchor: [13, 30]
});

function Recenter({ position }) {
  const map = useMap();
  useEffect(() => { if (position) map.flyTo(position, 15, { duration: 1 }); }, [position, map]);
  return null;
}

function MapClickHandler({ onPick }) {
  const map = useMap();
  useEffect(() => {
    const handle = (event) => onPick([event.latlng.lat, event.latlng.lng]);
    map.on("click", handle);
    return () => map.off("click", handle);
  }, [map, onPick]);
  return null;
}

function App() {
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [position, setPosition] = useState(null);
  const [destination, setDestination] = useState(null);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("driving");
  const [routeLine, setRouteLine] = useState([]);
  const [routeInfo, setRouteInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("Selecciona un destino tocando el mapa.");
  const [menuOpen, setMenuOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const selectedMode = useMemo(() => MODES.find((item) => item.id === mode), [mode]);

  function locateMe() {
    if (!navigator.geolocation) {
      setNotice("Este dispositivo no ofrece geolocalización desde el navegador.");
      return;
    }
    setNotice("Buscando tu ubicación…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = [coords.latitude, coords.longitude];
        setPosition(point);
        setCenter(point);
        setNotice("Ubicación encontrada.");
      },
      (error) => setNotice(error.code === 1
        ? "Permite el acceso a la ubicación para usar esta función."
        : "No se pudo obtener la ubicación. Comprueba el GPS e inténtalo de nuevo."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  }

  async function searchPlace(event) {
    event?.preventDefault();
    const term = query.trim();
    if (!term) return;
    if (!online) {
      setNotice("La búsqueda de lugares necesita conexión a Internet.");
      return;
    }
    setBusy(true);
    setNotice("Buscando lugar…");
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(term)}`, {
        headers: { "Accept": "application/json" }
      });
      if (!response.ok) throw new Error("search");
      const results = await response.json();
      if (!results.length) {
        setNotice("No encontramos ese lugar. Prueba con otra búsqueda.");
      } else {
        const point = [Number(results[0].lat), Number(results[0].lon)];
        setCenter(point);
        setDestination(point);
        setRouteLine([]);
        setRouteInfo("");
        setNotice(results[0].display_name);
      }
    } catch {
      setNotice("No se pudo completar la búsqueda. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function buildRoute() {
    if (!position) {
      setNotice("Primero pulsa el botón de ubicación para fijar tu punto de partida.");
      return;
    }
    if (!destination) {
      setNotice("Busca un lugar o toca el mapa para elegir tu destino.");
      return;
    }
    if (mode === "transit") {
      setRouteLine([]);
      setRouteInfo("");
      setNotice("La planificación de transporte público aún no está conectada. Se añadirá en una siguiente etapa.");
      return;
    }
    if (!online) {
      setNotice("El cálculo de rutas aún necesita Internet. La navegación y las rutas offline están en desarrollo.");
      return;
    }
    setBusy(true);
    setNotice("Calculando ruta…");
    try {
      const profile = selectedMode.profile;
      const url = `https://router.project-osrm.org/route/v1/${profile}/${position[1]},${position[0]};${destination[1]},${destination[0]}?overview=full&geometries=geojson`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("route");
      const data = await response.json();
      if (data.code !== "Ok" || !data.routes?.length) throw new Error("route");
      const route = data.routes[0];
      setRouteLine(route.geometry.coordinates.map(([lng, lat]) => [lat, lng]));
      const km = (route.distance / 1000).toFixed(1);
      const mins = Math.round(route.duration / 60);
      setRouteInfo(`${km} km · aprox. ${mins} min`);
      setNotice("Ruta calculada. Mantén presente que esta versión requiere conexión.");
    } catch {
      setNotice("No se pudo calcular la ruta para este medio. Prueba otra opción.");
    } finally {
      setBusy(false);
    }
  }

  function pickDestination(point) {
    setDestination(point);
    setRouteLine([]);
    setRouteInfo("");
    setNotice("Destino seleccionado. Pulsa “Trazar ruta” cuando hayas fijado tu ubicación.");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => { setCenter(DEFAULT_CENTER); setDestination(null); setRouteLine([]); }} aria-label="Inicio NEXO MAPS">
          <span className="brand-mark"><Navigation size={20} /></span>
          <span><strong>NEXO</strong><small>MAPS</small></span>
        </button>
        <div className={`connection ${online ? "is-online" : "is-offline"}`}>
          {online ? <Wifi size={15} /> : <WifiOff size={15} />}
          <span>{online ? "En línea" : "Sin conexión"}</span>
        </div>
        <button className="icon-button menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Abrir menú">
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      <main className="workspace">
        <section className="map-area">
          <MapContainer center={center} zoom={12} zoomControl={false} className="map">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Recenter position={center} />
            <MapClickHandler onPick={pickDestination} />
            {position && <><Circle center={position} radius={35} pathOptions={{ color: "#21d6a0", fillColor: "#21d6a0", fillOpacity: 0.18 }} /><Marker position={position} icon={pinIcon} /></>}
            {destination && <Marker position={destination} />}
            {routeLine.length > 0 && <Polyline positions={routeLine} pathOptions={{ color: "#16bd91", weight: 6, opacity: 0.9 }} />}
          </MapContainer>
          <button className="locate-fab" onClick={locateMe} title="Mi ubicación"><LocateFixed size={21} /></button>
          <div className="map-hint"><MapPin size={14} /> Toca el mapa para elegir destino</div>
          {menuOpen && <div className="map-menu">
            <div className="menu-heading">NEXO MAPS <span>v0.1</span></div>
            <p>Tu proyecto de mapas está en construcción.</p>
            <div className="menu-status"><Layers size={16} /> Mapas descargables: próxima etapa</div>
            <div className="menu-status"><Download size={16} /> Descargas por región: próximas etapas</div>
          </div>}
        </section>

        <aside className="side-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">EXPLORA SIN LÍMITES</div>
              <h1>¿A dónde vamos?</h1>
              <p>Busca un lugar y prepara tu recorrido.</p>
            </div>
            <div className="compass"><Compass size={25} /></div>
          </div>

          <form className="search-box" onSubmit={searchPlace}>
            <Search size={19} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar ciudad, dirección o lugar…" aria-label="Buscar lugar" />
            <button type="submit" disabled={busy} aria-label="Buscar"><Navigation size={17} /></button>
          </form>

          <div className="section-label">MEDIO DE TRANSPORTE</div>
          <div className="mode-grid">
            {MODES.map(({ id, label, icon: Icon }) => (
              <button key={id} className={`mode-option ${mode === id ? "active" : ""}`} onClick={() => { setMode(id); setRouteLine([]); setRouteInfo(""); }}>
                <Icon size={20} /><span>{label}</span>
              </button>
            ))}
          </div>

          <div className="route-card">
            <div className="route-card-top">
              <div className="route-icon"><Route size={18} /></div>
              <div><strong>Tu recorrido</strong><small>{selectedMode.label}</small></div>
              <ChevronDown size={17} className="muted-icon" />
            </div>
            <div className="route-point"><span className="dot start"></span><div><small>DESDE</small><strong>{position ? `${position[0].toFixed(4)}, ${position[1].toFixed(4)}` : "Mi ubicación (sin fijar)"}</strong></div></div>
            <div className="route-connector"></div>
            <div className="route-point"><span className="dot end"></span><div><small>HASTA</small><strong>{destination ? `${destination[0].toFixed(4)}, ${destination[1].toFixed(4)}` : "Elige un destino en el mapa"}</strong></div></div>
            {routeInfo && <div className="route-info"><Clock3 size={16} /> {routeInfo}</div>}
            <button className="primary-button" onClick={buildRoute} disabled={busy}>
              <Route size={18} /> {busy ? "Procesando…" : "Trazar ruta"}
            </button>
          </div>

          <div className="notice"><Info size={17} /><span>{notice}</span></div>

          <div className="offline-card">
            <div className="offline-icon"><Download size={19} /></div>
            <div className="offline-copy"><strong>Mapas sin conexión</strong><p>Estamos preparando la descarga de regiones para que puedas viajar sin datos.</p><span className="coming-soon">PRÓXIMAMENTE</span></div>
          </div>
          <div className="panel-footer">NEXO MAPS <span>·</span> Construyendo nuevas rutas</div>
        </aside>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
