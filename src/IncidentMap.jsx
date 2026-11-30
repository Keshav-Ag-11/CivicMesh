import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { HeatLayer } from 'leaflet.heat';
import 'leaflet/dist/leaflet.css';
import './incident-map.css';

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const PRIORITY = { 1: 'Low', 2: 'Medium', 3: 'High' };

function groupIncidents(incidents) {
  const sites = new Map();
  for (const incident of incidents) {
    const { lat, lon } = incident;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;

    const key = lat + ',' + lon;
    const site = sites.get(key) ?? { point: [lat, lon], priority: 1, incidents: [] };
    const priority = Object.hasOwn(PRIORITY, incident.priority) ? Number(incident.priority) : 1;
    site.incidents.push(incident);
    site.priority = Math.max(site.priority, priority);
    sites.set(key, site);
  }
  return [...sites.values()];
}

function addPopupText(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function incidentMarker(site) {
  const count = site.incidents.length;
  const priority = PRIORITY[site.priority];
  const name = site.incidents[0].location;
  const label = name + ', ' + count + (count === 1 ? ' incident' : ' incidents') + ', highest priority ' + priority;
  const marker = L.marker(site.point, {
    icon: L.divIcon({
      className: 'incident-map-pin incident-map-priority-' + site.priority,
      html: count > 1 ? String(count) : '',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      popupAnchor: [0, -10],
    }),
    title: label,
    zIndexOffset: site.priority * 100,
  });
  marker.on('add', () => marker.getElement()?.setAttribute('aria-label', label));

  const popup = document.createElement('div');
  popup.className = 'incident-map-popup';
  addPopupText(popup, 'h3', name);
  addPopupText(popup, 'span', count + (count === 1 ? ' incident' : ' incidents') + ' at this point');
  const list = addPopupText(popup, 'ul', '');
  for (const incident of site.incidents.slice(0, 5)) {
    const item = addPopupText(list, 'li', '');
    addPopupText(item, 'strong', incident.description);
    addPopupText(item, 'span', incident.department + ' · ' + incident.status + ' · ' + incident.complaints + ' linked reports');
  }
  if (count > 5) addPopupText(popup, 'span', (count - 5) + ' more in the incident queue.');
  return marker.bindPopup(popup, { maxWidth: 290 });
}

function fitIncidents(map, sites) {
  if (sites.length) map.fitBounds(sites.map(site => site.point), { padding: [32, 32], maxZoom: 15, animate: false });
}

export default function IncidentMap({ incidents }) {
  const container = useRef(null);
  const instance = useRef(null);
  const framed = useRef(false);
  const [view, setView] = useState('pins');
  const [tileError, setTileError] = useState(false);
  const sites = useMemo(() => groupIncidents(incidents), [incidents]);
  const incidentCount = sites.reduce((count, site) => count + site.incidents.length, 0);

  useEffect(() => {
    const map = L.map(container.current, { scrollWheelZoom: false });
    instance.current = map;
    const tiles = L.tileLayer(TILE_URL, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      referrerPolicy: 'origin',
    });
    let failed = false;
    tiles.on('loading', () => { failed = false; });
    tiles.on('tileerror', () => {
      failed = true;
      setTileError(true);
    });
    tiles.on('load', () => setTileError(failed));
    tiles.addTo(map);
    map.attributionControl.setPrefix(false);

    return () => {
      tiles.off();
      map.remove();
      instance.current = null;
      framed.current = false;
    };
  }, []);

  useEffect(() => {
    const map = instance.current;
    if (!framed.current) {
      if (sites.length) {
        fitIncidents(map, sites);
        framed.current = true;
      } else {
        map.setView([12.9716, 77.5946], 12);
      }
    }
    if (!sites.length) return;

    const layer = view === 'pins' ? L.layerGroup(sites.map(incidentMarker)) : new HeatLayer(
      sites.map(site => [
        ...site.point,
        site.incidents.reduce((weight, incident) => weight + (Number(incident.priority) || 1) / 3, 0),
      ]),
      {
        radius: 25,
        blur: 19,
        maxZoom: 14,
        max: 2,
        minOpacity: 0.18,
        gradient: { 0.2: '#26856e', 0.5: '#f2c44f', 0.76: '#e98346', 1: '#a52c36' },
      },
    );
    layer.addTo(map);
    return () => layer.remove();
  }, [sites, view]);

  return <section className="incident-map-section" aria-labelledby="incident-map-title">
    <div className="incident-map-toolbar">
      <div>
        <h2 id="incident-map-title">Incident map</h2>
        <p role="status">{incidentCount} {incidentCount === 1 ? 'incident' : 'incidents'} with mapped locations</p>
      </div>
      <div className="incident-map-controls">
        <div className="incident-map-modes" role="group" aria-label="Map view">
          <button type="button" aria-pressed={view === 'pins'} onClick={() => setView('pins')}>Incident pins</button>
          <button type="button" aria-pressed={view === 'heat'} onClick={() => setView('heat')}>Heatmap</button>
        </div>
        <button type="button" disabled={!sites.length} onClick={() => fitIncidents(instance.current, sites)}>Fit to incidents</button>
      </div>
    </div>
    <div ref={container} className="incident-map-canvas" role="region" aria-label="Bengaluru incident map" />
    {tileError && <p className="incident-map-note" role="status">Some street tiles could not load. Incident locations and the queue are still available.</p>}
    {view === 'pins' ? <ul className="incident-map-legend" aria-label="Incident priority">
      {[1, 2, 3].map(priority => <li key={priority}><span className={'incident-map-priority-' + priority} />{PRIORITY[priority]}</li>)}
    </ul> : <p className="incident-map-note">Heat intensity increases where incidents overlap or have higher priority.</p>}
  </section>;
}
