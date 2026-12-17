import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function GisMap({ problems = [], alerts = [], onSelectProblem }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Initialize map centered around New Delhi / NCR coordinates
      const map = L.map(mapContainerRef.current).setView([28.6250, 77.2100], 11);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      mapInstanceRef.current = map;
      layerGroupRef.current = L.layerGroup().addTo(map);
    }

    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;
    layerGroup.clearLayers();

    // Custom colored pin generator
    const createCustomIcon = (color, label) => {
      return L.divIcon({
        className: 'custom-map-marker',
        html: `
          <div style="
            background-color: ${color};
            width: 28px;
            height: 28px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 2px solid white;
            box-shadow: 0 4px 6px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <span style="transform: rotate(45deg); color: white; font-size: 11px; font-weight: bold;">${label}</span>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
        popupAnchor: [0, -28]
      });
    };

    // Add Problems to Map
    problems.forEach((prob) => {
      if (!prob.latitude || !prob.longitude) return;

      const isCritical = prob.urgency === 'Critical';
      const isHigh = prob.urgency === 'High';
      const color = isCritical ? '#ef4444' : isHigh ? '#f97316' : '#3b82f6';
      const label = isCritical ? '!' : 'P';

      const marker = L.marker([prob.latitude, prob.longitude], {
        icon: createCustomIcon(color, label)
      });

      const popupContent = `
        <div style="font-family: sans-serif; min-width: 220px; padding: 4px;">
          <div style="font-size: 10px; font-weight: bold; text-transform: uppercase; color: ${color}; margin-bottom: 2px;">
            ${prob.urgency} Priority • ${prob.category}
          </div>
          <h4 style="font-size: 13px; font-weight: bold; margin: 0 0 4px 0; color: #1e293b;">
            ${prob.title}
          </h4>
          <p style="font-size: 11px; color: #64748b; margin: 0 0 6px 0;">
            📍 ${prob.location_name}
          </p>
          <div style="display: flex; justify-content: space-between; font-size: 10px; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 4px;">
            <span>Status: <b>${prob.status}</b></span>
            <span>👍 ${prob.upvotes || 0} votes</span>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);
      marker.on('click', () => {
        if (onSelectProblem) onSelectProblem(prob);
      });
      layerGroup.addLayer(marker);
    });

    // Add Active Emergency Alerts (Circles + Pulse Marker)
    alerts.forEach((alert) => {
      if (!alert.latitude || !alert.longitude) return;

      // Hazard Zone Circle
      const circle = L.circle([alert.latitude, alert.longitude], {
        color: '#dc2626',
        fillColor: '#f87171',
        fillOpacity: 0.25,
        radius: 2500
      });

      circle.bindPopup(`
        <div style="font-family: sans-serif; padding: 4px;">
          <b style="color: #dc2626; font-size: 12px;">🚨 ${alert.severity} HAZARD ZONE</b>
          <p style="font-size: 11px; margin: 4px 0 0 0;">${alert.title}</p>
          <small style="color: #64748b;">${alert.region}</small>
        </div>
      `);
      layerGroup.addLayer(circle);

      const alertMarker = L.marker([alert.latitude, alert.longitude], {
        icon: createCustomIcon('#dc2626', '🚨')
      });
      alertMarker.bindPopup(`<b>${alert.title}</b><br/>${alert.description}`);
      layerGroup.addLayer(alertMarker);
    });

  }, [problems, alerts, onSelectProblem]);

  return (
    <div className="relative w-full h-full min-h-[420px] rounded-xl overflow-hidden shadow-inner border border-slate-200">
      <div ref={mapContainerRef} className="w-full h-full min-h-[420px]" />
      
      {/* Map Legend Overlay */}
      <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-md border border-slate-200 text-xs z-[1000] flex flex-col gap-1.5">
        <div className="font-semibold text-slate-700 border-b pb-1">GIS Map Legend</div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-500 inline-block"></span>
          <span>Critical Problem</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-orange-500 inline-block"></span>
          <span>High Priority</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-blue-500 inline-block"></span>
          <span>Moderate Priority</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-600 border border-red-300 inline-block"></span>
          <span>Hazard Risk Zone</span>
        </div>
      </div>
    </div>
  );
}
