
import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Property } from '../types';

interface MapViewProps {
  properties: Property[];
  onPropertyClick: (property: Property) => void;
  theme: 'light' | 'dark';
  isLoading?: boolean;
  userCoords?: { latitude: number; longitude: number };
  onAreaSearch?: (lat: number, long: number) => void;
}

const MapView: React.FC<MapViewProps> = ({ properties, onPropertyClick, theme, isLoading, userCoords, onAreaSearch }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const clusterGroup = useRef<any>(null); 
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  
  const [mapStyle, setMapStyle] = useState<'standard' | 'satellite'>('standard');
  const [showSearchArea, setShowSearchArea] = useState(false);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const Leaflet = (window as any).L || L;

    mapInstance.current = Leaflet.map(mapRef.current, {
      zoomControl: false,
      attributionControl: false
    }).setView([37.7749, -122.4194], 12);

    const getTileUrl = (style: 'standard' | 'satellite', currentTheme: string) => {
      if (style === 'satellite') {
        return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      }
      return currentTheme === 'dark' 
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    };

    tileLayerRef.current = Leaflet.tileLayer(getTileUrl(mapStyle, theme), {
      maxZoom: 19,
    }).addTo(mapInstance.current);

    Leaflet.control.zoom({
      position: 'bottomright'
    }).addTo(mapInstance.current);

    // Track map movement to show "Search this area"
    mapInstance.current.on('moveend', () => {
      setShowSearchArea(true);
    });

    if (Leaflet.markerClusterGroup) {
      clusterGroup.current = Leaflet.markerClusterGroup({
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        spiderfyOnMaxZoom: true,
        maxClusterRadius: 50,
        iconCreateFunction: (cluster: any) => {
          const count = cluster.getChildCount();
          return Leaflet.divIcon({
            html: `<div class="estate-cluster"><span>${count}</span></div>`,
            className: 'custom-cluster-icon',
            iconSize: Leaflet.point(44, 44)
          });
        }
      }).addTo(mapInstance.current);
    } else {
      clusterGroup.current = Leaflet.layerGroup().addTo(mapInstance.current);
    }

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  // Update Tile Layer when theme or style changes
  useEffect(() => {
    if (!mapInstance.current || !tileLayerRef.current) return;
    
    const getTileUrl = (style: 'standard' | 'satellite', currentTheme: string) => {
      if (style === 'satellite') {
        return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      }
      return currentTheme === 'dark' 
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    };
    
    tileLayerRef.current.setUrl(getTileUrl(mapStyle, theme));
  }, [theme, mapStyle]);

  // Handle User Location Marker
  useEffect(() => {
    if (!mapInstance.current || !userCoords) return;
    const Leaflet = (window as any).L || L;

    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([userCoords.latitude, userCoords.longitude]);
    } else {
      const userIcon = Leaflet.divIcon({
        className: 'user-location-marker',
        html: `
          <div class="relative">
            <div class="absolute -inset-2 bg-emerald-500/40 rounded-full animate-ping"></div>
            <div class="w-4 h-4 bg-emerald-500 border-2 border-white rounded-full shadow-lg"></div>
          </div>
        `,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });

      userMarkerRef.current = Leaflet.marker([userCoords.latitude, userCoords.longitude], { icon: userIcon, zIndexOffset: 2000 })
        .addTo(mapInstance.current);
    }
  }, [userCoords]);

  useEffect(() => {
    if (!mapInstance.current || !clusterGroup.current) return;

    const Leaflet = (window as any).L || L;
    clusterGroup.current.clearLayers();

    if (properties.length === 0) return;

    const bounds = Leaflet.latLngBounds([]);
    const markers: L.Marker[] = [];

    properties.forEach(p => {
      const formattedPrice = p.price >= 1000000 
        ? `$${(p.price / 1000000).toFixed(1)}M` 
        : `$${(p.price / 1000).toFixed(0)}K`;

      const fullPrice = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(p.price);

      const icon = Leaflet.divIcon({
        className: 'custom-div-icon',
        html: `<div class="price-marker">${formattedPrice}</div>`,
        iconSize: [60, 30],
        iconAnchor: [30, 15]
      });

      const popupContent = document.createElement('div');
      popupContent.className = 'p-1 cursor-pointer group';
      popupContent.innerHTML = `
        <div class="flex flex-col gap-1 min-w-[140px]">
          <div class="text-emerald-500 font-black text-lg tracking-tight">${fullPrice}</div>
          <div class="text-slate-500 dark:text-slate-400 font-bold text-[10px] uppercase tracking-wider truncate">${p.address}</div>
          <div class="mt-2 text-[9px] font-black text-[var(--text-main)] uppercase tracking-widest flex items-center gap-1 group-hover:text-emerald-500 transition-colors">
            View Details 
            <svg class="w-2 h-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M9 5l7 7-7 7" /></svg>
          </div>
        </div>
      `;
      
      popupContent.onclick = (e) => {
        e.stopPropagation();
        onPropertyClick(p);
      };

      const marker = Leaflet.marker([p.coordinates.lat, p.coordinates.lng], { icon })
        .on('click', (e) => {
          if (mapInstance.current) {
            const currentZoom = mapInstance.current.getZoom();
            const targetZoom = Math.max(currentZoom + 1, 15);
            
            mapInstance.current.flyTo([p.coordinates.lat, p.coordinates.lng], targetZoom, {
              animate: true,
              duration: 0.8,
              easeLinearity: 0.25
            });
          }
        })
        .bindPopup(popupContent, {
          closeButton: false,
          className: 'premium-popup',
          offset: [0, -10]
        });
      
      markers.push(marker);
      bounds.extend([p.coordinates.lat, p.coordinates.lng]);
    });

    if (clusterGroup.current.addLayers) {
      clusterGroup.current.addLayers(markers);
    } else {
      markers.forEach(m => clusterGroup.current.addLayer(m));
    }

    // Only fit bounds on first load or significant property update
    if (properties.length > 0 && !showSearchArea) {
      mapInstance.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [properties, onPropertyClick]);

  const handleSearchThisArea = () => {
    if (mapInstance.current && onAreaSearch) {
      const center = mapInstance.current.getCenter();
      onAreaSearch(center.lat, center.lng);
      setShowSearchArea(false);
    }
  };

  const centerOnUser = () => {
    if (mapInstance.current && userCoords) {
      mapInstance.current.flyTo([userCoords.latitude, userCoords.longitude], 15);
    }
  };

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} className="w-full h-full" />
      
      {/* Top Floating Controls */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[1000] flex flex-col items-center pointer-events-none">
        {showSearchArea && !isLoading && (
          <button 
            onClick={handleSearchThisArea}
            className="pointer-events-auto bg-white dark:bg-slate-900 border border-emerald-500/30 px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest text-emerald-500 shadow-2xl shadow-emerald-500/20 hover:bg-emerald-500 hover:text-black transition-all animate-in slide-in-from-top-4 duration-300"
          >
            Search This Area
          </button>
        )}
      </div>

      {/* Layer Toggles & Location */}
      <div className="absolute bottom-10 left-6 z-[1000] flex flex-col gap-3">
        <button 
          onClick={centerOnUser}
          className="p-3 bg-white dark:bg-slate-900 border border-[var(--border-color)] rounded-xl shadow-xl text-slate-600 dark:text-slate-400 hover:text-emerald-500 transition-colors"
          title="Center on my location"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
        </button>
        <div className="bg-white dark:bg-slate-900 border border-[var(--border-color)] rounded-xl shadow-xl overflow-hidden flex flex-col">
          <button 
            onClick={() => setMapStyle('standard')}
            className={`p-3 transition-colors ${mapStyle === 'standard' ? 'bg-emerald-500 text-black' : 'text-slate-400 hover:text-emerald-500'}`}
            title="Standard View"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
          </button>
          <button 
            onClick={() => setMapStyle('satellite')}
            className={`p-3 transition-colors ${mapStyle === 'satellite' ? 'bg-emerald-500 text-black' : 'text-slate-400 hover:text-emerald-500'}`}
            title="Satellite View"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </button>
        </div>
      </div>

      {/* Visual Loading Indicator Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-[2000] flex items-center justify-center bg-black/10 dark:bg-black/20 backdrop-blur-[2px] animate-in fade-in duration-300">
          <div className="glass-effect px-8 py-6 rounded-[2rem] shadow-2xl flex flex-col items-center gap-4 border border-emerald-500/20">
            <div className="relative">
              <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <svg className="w-5 h-5 text-emerald-500 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-500 animate-pulse">
              Updating Assets
            </span>
          </div>
        </div>
      )}

      <style>{`
        .premium-popup .leaflet-popup-content-wrapper {
          background: var(--bg-card);
          color: var(--text-main);
          border-radius: 1.25rem;
          padding: 0.75rem;
          border: 1px solid var(--border-color);
          box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.2);
        }
        .premium-popup .leaflet-popup-tip {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
        }
        .premium-popup .leaflet-popup-content {
          margin: 0;
        }
        
        .leaflet-cluster-anim .leaflet-marker-icon, .leaflet-cluster-anim .leaflet-marker-shadow {
          transition: transform 0.3s ease-out, opacity 0.3s ease-in;
        }

        .user-location-marker {
          background: transparent;
          border: none;
        }
      `}</style>
    </div>
  );
};

export default MapView;
