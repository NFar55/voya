"use client";

import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Tooltip, Polyline, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet's default marker icons loading issue in Next.js/Webpack environments
delete (L.Icon.Default.prototype as unknown as { _getIconUrl: unknown })._getIconUrl;

interface Activity {
  id: string;
  timeOfDay: "morning" | "afternoon" | "evening";
  timeLabel: string;
  title: string;
  description: string;
  imageUrl: string;
  rating: string;
  cost: string;
  duration: string;
  type: string;
  tags: string[];
  lat: number;
  lng: number;
}

interface MapComponentProps {
  activities: Activity[];
  activeDay: number;
  selectedActivityId: string | null;
  onSelectActivity: (id: string) => void;
  onMapBackgroundClick: () => void;
  hoveredActivityId: string | null;
  setHoveredActivityId: (id: string | null) => void;
}

// Clears the current pin selection when the user clicks empty map background
function MapBackgroundClick({ onClick }: { onClick: () => void }) {
  useMapEvents({
    click: () => onClick(),
  });
  return null;
}

// Continuous mouse-anchored zoom — replaces Leaflet's stepped wheel handler.
// Each wheel tick nudges a target zoom; an rAF loop eases the live zoom toward it
// via setZoomAround so the point under the cursor stays pinned, Google-Maps-style.
function SmoothWheelZoom({ sensitivity = 0.0015 }: { sensitivity?: number }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    let targetZoom = map.getZoom();
    let rafId: number | null = null;
    let mouseLatLng: L.LatLng | null = null;

    const step = () => {
      const currentZoom = map.getZoom();
      const diff = targetZoom - currentZoom;

      // Settle and stop once we're within a hair of target
      if (Math.abs(diff) < 0.005) {
        rafId = null;
        return;
      }

      const nextZoom = currentZoom + diff * 0.2;

      if (mouseLatLng) {
        map.setZoomAround(mouseLatLng, nextZoom, { animate: false });
      } else {
        map.setZoom(nextZoom, { animate: false });
      }

      rafId = requestAnimationFrame(step);
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();

      // Resync target with the live zoom if idle — keeps us in sync after
      // external zoom changes like fitBounds on day switch.
      if (rafId === null) {
        targetZoom = map.getZoom();
      }

      mouseLatLng = map.containerPointToLatLng(map.mouseEventToContainerPoint(e));

      const delta = -e.deltaY * sensitivity;
      targetZoom = Math.max(
        map.getMinZoom(),
        Math.min(map.getMaxZoom(), targetZoom + delta)
      );

      if (rafId === null) {
        rafId = requestAnimationFrame(step);
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      container.removeEventListener("wheel", handleWheel);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [map, sensitivity]);

  return null;
}

// Auto-fit bounds only when the user changes day — preserves manual zoom/pan otherwise
function ChangeView({ activities, activeDay }: { activities: Activity[]; activeDay: number }) {
  const map = useMap();

  useEffect(() => {
    if (!activities || activities.length === 0) return;

    const bounds = L.latLngBounds(activities.map((act) => [act.lat, act.lng]));

    map.fitBounds(bounds, {
      paddingTopLeft: [300, 100],
      paddingBottomRight: [50, 50],
      maxZoom: 14,
      animate: true,
      duration: 0.8,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDay, map]);

  return null;
}

// Generate the custom terracotta circular numbered marker icon
const createCustomMarkerIcon = (number: number, isSelected: boolean) => {
  const variant = isSelected
    ? `
      background: #8B5E3C;
      color: white;
      border: 3px solid white;
      box-shadow: 0 0 0 2px #8B5E3C, 0 8px 20px rgba(139, 94, 60, 0.45), 0 2px 6px rgba(139, 94, 60, 0.25);
      transform: scale(1.3);
      z-index: 1000;
    `
    : `
      background: white;
      color: #8B5E3C;
      border: 2px solid #DECCB5;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    `;

  return L.divIcon({
    className: "custom-leaflet-marker",
    html: `<div style="
      width: 32px;
      height: 32px;
      border-radius: 50%;
      font-family: sans-serif;
      font-size: 12px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      transform-origin: center center;
      transition: all 0.3s ease;
      ${variant}
    ">${number}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

export default function MapComponent({
  activities,
  activeDay,
  selectedActivityId,
  onSelectActivity,
  onMapBackgroundClick,
  hoveredActivityId,
  setHoveredActivityId,
}: MapComponentProps) {
  return (
    <div className="w-full h-full relative" style={{ minHeight: "400px" }}>
      {/* Target custom CSS overrides to strip out standard Leaflet Tooltip styling */}
      <style>{`
        .leaflet-tooltip-custom {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .leaflet-tooltip-custom::before {
          display: none !important;
        }
        .leaflet-container {
          width: 100%;
          height: 100%;
          background-color: #FDFBF7 !important;
        }
      `}</style>

      <MapContainer
        center={[40.6333, 14.6029]}
        zoom={11}
        minZoom={1}
        maxZoom={19}
        scrollWheelZoom={false}
        zoomSnap={0}
        zoomAnimation={true}
        zoomAnimationThreshold={8}
        className="w-full h-full z-10"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Re-fits bounds only when activeDay changes */}
        <ChangeView activities={activities} activeDay={activeDay} />

        {/* Clears the selected pin when the user clicks the empty map */}
        <MapBackgroundClick onClick={onMapBackgroundClick} />

        {/* Custom mouse-anchored continuous zoom (replaces Leaflet's stepped wheel) */}
        <SmoothWheelZoom />

        {/* Dynamic terracotta route line */}
        {activities.length > 0 && (
          <Polyline
            positions={activities.map((act) => [act.lat, act.lng])}
            color="#8B5E3C"
            weight={3}
            dashArray="6,6"
            opacity={0.8}
          />
        )}

        {/* Numbered Pins */}
        {activities.map((act, index) => {
          const isSelected = selectedActivityId === act.id;
          const isHovered = hoveredActivityId === act.id;

          return (
            <Marker
              key={act.id}
              position={[act.lat, act.lng]}
              icon={createCustomMarkerIcon(index + 1, isSelected)}
              eventHandlers={{
                mouseover: () => setHoveredActivityId(act.id),
                mouseout: () => setHoveredActivityId(null),
                click: () => onSelectActivity(act.id),
              }}
            >
              {(isHovered || isSelected) && (
                <Tooltip
                  direction="top"
                  offset={[0, -20]}
                  opacity={1}
                  permanent={true}
                  className="leaflet-tooltip-custom"
                >
                  <div className="relative px-3 py-2 rounded-xl bg-white border-2 border-[#8B5E3C] shadow-md text-[#2D2A26] pointer-events-none transition-all duration-300 ease-out z-50">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-serif font-semibold text-xs text-[#2D2A26] leading-tight">
                        {act.title}
                      </span>
                      <span className="font-sans font-semibold text-[10px] text-[#8B5E3C] tracking-wider uppercase leading-none mt-0.5">
                        {act.timeLabel}
                      </span>
                    </div>
                    {/* Pointing arrow matching the terracotta border and white body */}
                    <div 
                      className="w-2 h-2 bg-white border-r-2 border-b-2 border-[#8B5E3C] rotate-45 absolute" 
                      style={{
                        top: "100%",
                        left: "50%",
                        transform: "translateX(-50%) translateY(-50%) rotate(45deg)",
                      }}
                    />
                  </div>
                </Tooltip>
              )}
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
