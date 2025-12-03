<script setup>
import { ref, onMounted, watch, onUnmounted } from 'vue';
import L from 'leaflet';
import 'leaflet.heat';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { useReportStore } from '../stores/reportStore.js';

const props = defineProps({
  previewLocation: { type: Object, default: null }
});

const emit = defineEmits(['mapClick', 'reportFromPreview', 'clearPreview']);

const store = useReportStore();
const mapContainer = ref(null);
const showGuide = ref(true);
let map = null;
let heatLayer = null;
let markerClusterGroup = null;
let previewMarker = null;

// SHADCN-style gradient
const heatGradient = {
  0.0: '#22c55e',
  0.25: '#84cc16',
  0.5: '#eab308',
  0.75: '#f97316',
  1.0: '#ef4444'
};

const riskLabels = { 1: 'Aman', 2: 'Rendah', 3: 'Sedang', 4: 'Tinggi', 5: 'Bahaya' };
const riskColors = {
  1: '#22c55e',
  2: '#84cc16',
  3: '#eab308',
  4: '#f97316',
  5: '#ef4444'
};

const initMap = () => {
  if (!mapContainer.value) return;

  map = L.map(mapContainer.value, {
    zoomControl: true,
    attributionControl: true
  }).setView(store.state.mapCenter, store.state.mapZoom);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 19
  }).addTo(map);

  map.zoomControl.setPosition('bottomright');

  heatLayer = L.heatLayer([], {
    radius: 30,
    blur: 20,
    maxZoom: 15,
    max: 1.0,
    gradient: heatGradient
  }).addTo(map);

  // Initialize marker cluster group with custom styling
  markerClusterGroup = L.markerClusterGroup({
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    iconCreateFunction: (cluster) => {
      const count = cluster.getChildCount();
      const markers = cluster.getAllChildMarkers();
      
      // Calculate average intensity for cluster color
      let totalIntensity = 0;
      markers.forEach(m => {
        if (m.options.intensity) totalIntensity += m.options.intensity;
      });
      const avgIntensity = Math.round(totalIntensity / markers.length);
      const color = riskColors[avgIntensity] || riskColors[3];
      
      return L.divIcon({
        html: `<div class="cluster-marker" style="
          background: ${color};
          width: ${count < 10 ? 36 : count < 100 ? 42 : 48}px;
          height: ${count < 10 ? 36 : count < 100 ? 42 : 48}px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 700;
          font-size: ${count < 10 ? 13 : count < 100 ? 14 : 15}px;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
          font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        ">${count}</div>`,
        className: 'custom-cluster-icon',
        iconSize: L.point(count < 10 ? 36 : count < 100 ? 42 : 48, count < 10 ? 36 : count < 100 ? 42 : 48)
      });
    }
  });
  map.addLayer(markerClusterGroup);

  map.on('click', (e) => {
    emit('mapClick', { lat: e.latlng.lat, lng: e.latlng.lng });
    showGuide.value = false;
  });

  updateHeatmap();
};

const updateHeatmap = () => {
  if (!heatLayer || !store.heatmapData.value || !markerClusterGroup) return;
  
  // Clear existing markers from cluster group
  markerClusterGroup.clearLayers();
  
  heatLayer.setLatLngs(store.heatmapData.value);
  
  store.state.filteredReports.forEach(report => {
    const color = riskColors[report.intensity] || riskColors[3];
    
    const icon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="
        width: 14px;
        height: 14px;
        background: ${color};
        border: 2px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        cursor: pointer;
      "></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });
    
    // Pass intensity to marker options for cluster coloring
    const marker = L.marker([report.lat, report.lng], { icon, intensity: report.intensity });
    
    const addressHtml = report.address ? `<p style="font-size: 11px; color: #71717a; margin: 2px 0 0 0;">📍 ${report.address}</p>` : '';
    const popupContent = `
      <div style="padding: 12px; min-width: 200px; max-width: 280px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
        <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 8px;">
          <div style="flex: 1; min-width: 0;">
            <h4 style="font-weight: 600; font-size: 13px; color: #09090b; margin: 0;">${report.location}</h4>
            ${addressHtml}
          </div>
          <span style="
            flex-shrink: 0;
            padding: 2px 8px;
            border-radius: 9999px;
            font-size: 10px;
            font-weight: 600;
            background: ${color}20;
            color: ${color};
          ">${riskLabels[report.intensity]}</span>
        </div>
        <p style="font-size: 12px; color: #52525b; margin: 0; line-height: 1.5;">${report.testimony}</p>
        <p style="font-size: 10px; color: #a1a1aa; margin: 10px 0 0 0; padding-top: 8px; border-top: 1px solid #e4e4e7;">${report.date} • ${report.time}</p>
      </div>
    `;
    
    marker.bindPopup(popupContent, { closeButton: true, autoPan: true, maxWidth: 300 });
    marker.on('mouseover', function() { this.openPopup(); });
    
    // Add to cluster group instead of directly to map
    markerClusterGroup.addLayer(marker);
  });
};

const dismissGuide = () => {
  showGuide.value = false;
};

// Show preview marker from search - centered on screen
const showPreviewMarker = (location) => {
  if (!map) return;
  
  if (previewMarker) {
    map.removeLayer(previewMarker);
    previewMarker = null;
  }
  
  if (!location) return;
  
  const icon = L.divIcon({
    className: 'preview-marker',
    html: `
      <div style="
        width: 32px;
        height: 32px;
        background: #dc2626;
        border: 3px solid white;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 4px 12px rgba(220, 38, 38, 0.4);
        animation: bounce 0.4s ease;
      ">
        <div style="
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          transform: rotate(45deg);
        ">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3">
            <path d="M12 4v16m8-8H4"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  });
  
  previewMarker = L.marker([location.lat, location.lng], { icon });
  
  const popupContent = `
    <div style="padding: 16px; min-width: 240px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">
      <div style="margin-bottom: 12px;">
        <h4 style="font-weight: 700; font-size: 15px; color: #09090b; margin: 0;">${location.name}</h4>
        ${location.address ? `<p style="font-size: 12px; color: #71717a; margin: 4px 0 0 0;">📍 ${location.address}</p>` : ''}
      </div>
      <button 
        onclick="window.dispatchEvent(new CustomEvent('reportFromPreview'))"
        style="
          width: 100%;
          padding: 10px 16px;
          background: #dc2626;
          color: white;
          border: none;
          border-radius: 8px;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        "
        onmouseover="this.style.background='#b91c1c'"
        onmouseout="this.style.background='#dc2626'"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M12 4v16m8-8H4"/>
        </svg>
        Buat Laporan di Sini
      </button>
      <button 
        onclick="window.dispatchEvent(new CustomEvent('clearPreview'))"
        style="
          width: 100%;
          margin-top: 8px;
          padding: 8px;
          background: transparent;
          color: #71717a;
          border: 1px solid #e4e4e7;
          border-radius: 8px;
          font-size: 12px;
          cursor: pointer;
          font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        "
        onmouseover="this.style.background='#f4f4f5'"
        onmouseout="this.style.background='transparent'"
      >
        Batal
      </button>
    </div>
  `;
  
  previewMarker.bindPopup(popupContent, { closeButton: false, autoPan: true, maxWidth: 320 });
  previewMarker.addTo(map);
  
  // Center the popup on screen
  setTimeout(() => {
    previewMarker.openPopup();
    // Pan to center the marker with popup visible
    map.panTo([location.lat, location.lng]);
  }, 100);
};

if (typeof window !== 'undefined') {
  window.addEventListener('reportFromPreview', () => emit('reportFromPreview'));
  window.addEventListener('clearPreview', () => {
    emit('clearPreview');
    if (previewMarker) {
      map.removeLayer(previewMarker);
      previewMarker = null;
    }
  });
}

watch(() => store.heatmapData.value, updateHeatmap, { deep: true });

watch(() => [store.state.mapCenter, store.state.mapZoom], ([center, zoom]) => {
  if (map) map.setView(center, zoom, { animate: true });
}, { deep: true });

watch(() => props.previewLocation, (location) => {
  showPreviewMarker(location);
}, { deep: true });

onMounted(initMap);
onUnmounted(() => { 
  if (markerClusterGroup) {
    markerClusterGroup.clearLayers();
    markerClusterGroup = null;
  }
  if (map) { map.remove(); map = null; }
});
</script>

<template>
  <div class="relative w-full h-full">
    <div ref="mapContainer" class="w-full h-full"></div>
    
    <!-- Guide Overlay - Clean SHADCN style -->
    <Transition name="fade">
      <div v-if="showGuide" class="absolute inset-0 z-[500] pointer-events-none flex items-center justify-center bg-black/10">
        <div class="bg-white rounded-xl shadow-lg border border-border p-6 max-w-sm mx-4 pointer-events-auto">
          <div class="text-center">
            <div class="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mx-auto mb-4">
              <svg class="w-6 h-6 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h3 class="text-lg font-semibold text-foreground">Selamat Datang</h3>
            <p class="text-sm text-muted-foreground mt-2">
              Klik di peta untuk melaporkan lokasi rawan, atau gunakan fitur pencarian di kiri atas.
            </p>
          </div>
          <button 
            @click="dismissGuide"
            class="mt-5 w-full btn-primary"
          >
            Mulai
          </button>
        </div>
      </div>
    </Transition>

    <!-- Legend - Right side, clean style -->
    <div class="absolute top-4 right-4 z-[400]">
      <div class="bg-white rounded-lg shadow-soft border border-border p-3">
        <p class="text-xs font-medium text-muted-foreground mb-2">Level Risiko</p>
        <div class="space-y-1.5">
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-1"></span>
            <span class="text-xs text-foreground">Aman</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-2"></span>
            <span class="text-xs text-foreground">Rendah</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-3"></span>
            <span class="text-xs text-foreground">Sedang</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-4"></span>
            <span class="text-xs text-foreground">Tinggi</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-5"></span>
            <span class="text-xs text-foreground">Bahaya</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom hint - centered -->
    <div class="absolute bottom-5 left-1/2 -translate-x-1/2 z-[400]">
      <div class="bg-white rounded-lg shadow-soft border border-border px-4 py-2 flex items-center gap-2">
        <div class="w-5 h-5 bg-primary-600 rounded flex items-center justify-center">
          <svg class="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 15l-2 5L9 9l11 4-5 2z" />
          </svg>
        </div>
        <span class="text-sm text-foreground">Klik di peta untuk lapor</span>
      </div>
    </div>
  </div>
</template>

<style>
.custom-marker,
.preview-marker,
.custom-cluster-icon {
  background: transparent !important;
  border: none !important;
}

/* Override default marker cluster styles */
.marker-cluster-small,
.marker-cluster-medium,
.marker-cluster-large {
  background: transparent !important;
}

.marker-cluster-small div,
.marker-cluster-medium div,
.marker-cluster-large div {
  background: transparent !important;
}

.cluster-marker {
  transition: transform 0.2s ease;
}

.cluster-marker:hover {
  transform: scale(1.1);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@keyframes bounce {
  0%, 100% { transform: rotate(-45deg) translateY(0); }
  50% { transform: rotate(-45deg) translateY(-8px); }
}
</style>
