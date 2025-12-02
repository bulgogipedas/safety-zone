<script setup>
import { ref, onMounted, watch, onUnmounted } from 'vue';
import L from 'leaflet';
import 'leaflet.heat';
import { useReportStore } from '../stores/reportStore.js';

const emit = defineEmits(['mapClick']);

const store = useReportStore();
const mapContainer = ref(null);
const showGuide = ref(true);
let map = null;
let heatLayer = null;
let markers = [];

// Softer gradient for heatmap
const heatGradient = {
  0.0: '#6ee7b7',
  0.25: '#a3e635',
  0.5: '#fbbf24',
  0.75: '#fb923c',
  1.0: '#f87171'
};

const riskLabels = { 1: 'Safe', 2: 'Low', 3: 'Medium', 4: 'High', 5: 'Extreme' };
const riskColors = {
  1: '#6ee7b7',
  2: '#a3e635',
  3: '#fbbf24',
  4: '#fb923c',
  5: '#f87171'
};

const initMap = () => {
  if (!mapContainer.value) return;

  map = L.map(mapContainer.value, {
    zoomControl: true,
    attributionControl: true
  }).setView(store.state.mapCenter, store.state.mapZoom);

  // Clean light map tiles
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

  // Map click to report - capture click even on empty areas
  map.on('click', (e) => {
    console.log('Map clicked:', e.latlng);
    emit('mapClick', { lat: e.latlng.lat, lng: e.latlng.lng });
    showGuide.value = false;
  });

  updateHeatmap();
};

const updateHeatmap = () => {
  if (!heatLayer || !store.heatmapData.value) return;
  
  markers.forEach(m => map.removeLayer(m));
  markers = [];
  
  heatLayer.setLatLngs(store.heatmapData.value);
  
  store.state.filteredReports.forEach(report => {
    const color = riskColors[report.intensity] || riskColors[3];
    
    const icon = L.divIcon({
      className: 'custom-marker',
      html: `<div class="marker-dot" style="
        width: 14px;
        height: 14px;
        background: ${color};
        border: 2.5px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        cursor: pointer;
        transition: transform 0.15s ease;
      "></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });
    
    const marker = L.marker([report.lat, report.lng], { icon });
    
    // Create popup content
    const popupContent = `
      <div style="padding: 12px 14px; min-width: 220px; max-width: 280px;">
        <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 8px;">
          <h4 style="font-weight: 600; font-size: 13px; color: #18181b; margin: 0; line-height: 1.3;">${report.location}</h4>
          <span style="
            flex-shrink: 0;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 10px;
            font-weight: 600;
            background: ${color}20;
            color: ${color === '#fbbf24' ? '#92400e' : color};
          ">
            <span style="width: 6px; height: 6px; background: ${color}; border-radius: 50%;"></span>
            ${riskLabels[report.intensity]}
          </span>
        </div>
        <p style="font-size: 12px; color: #52525b; margin: 0; line-height: 1.5;">${report.testimony}</p>
        <p style="font-size: 10px; color: #a1a1aa; margin: 10px 0 0 0; padding-top: 8px; border-top: 1px solid #f4f4f5;">${report.date} at ${report.time}</p>
      </div>
    `;
    
    marker.bindPopup(popupContent, { 
      closeButton: true,
      autoPan: true,
      maxWidth: 300
    });
    
    // HOVER to show popup (not click)
    marker.on('mouseover', function() {
      this.openPopup();
    });
    
    // Keep popup open when mouse enters popup
    marker.on('mouseout', function(e) {
      // Delay closing to allow moving to popup
      setTimeout(() => {
        if (!this.getPopup().getElement()?.matches(':hover')) {
          // Don't close if user clicked on it
        }
      }, 100);
    });
    
    marker.addTo(map);
    markers.push(marker);
  });
};

const dismissGuide = () => {
  showGuide.value = false;
};

watch(() => store.heatmapData.value, updateHeatmap, { deep: true });

watch(() => [store.state.mapCenter, store.state.mapZoom], ([center, zoom]) => {
  if (map) map.setView(center, zoom, { animate: true });
}, { deep: true });

onMounted(initMap);
onUnmounted(() => { if (map) { map.remove(); map = null; } });
</script>

<template>
  <div class="relative w-full h-full">
    <div ref="mapContainer" class="w-full h-full"></div>
    
    <!-- Guide Overlay -->
    <Transition name="fade">
      <div v-if="showGuide" class="absolute inset-0 z-[500] pointer-events-none flex items-center justify-center">
        <div class="bg-white rounded-2xl shadow-xl border border-surface-200 p-6 max-w-sm mx-4 pointer-events-auto animate-slide-up">
          <div class="flex items-start gap-4">
            <div class="w-10 h-10 bg-surface-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <svg class="w-5 h-5 text-surface-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
              </svg>
            </div>
            <div class="flex-1">
              <h3 class="font-semibold text-surface-900 text-sm">How to Report</h3>
              <p class="text-xs text-surface-500 mt-1 leading-relaxed">
                Click anywhere on the map to report an incident at that location. Hover over existing markers to see details.
              </p>
            </div>
          </div>
          <button 
            @click="dismissGuide"
            class="mt-4 w-full py-2 bg-surface-900 text-white text-sm font-medium rounded-xl hover:bg-surface-800 transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </Transition>

    <!-- Bottom hint -->
    <div class="absolute bottom-4 left-4 z-[400]">
      <div class="bg-white/95 backdrop-blur-sm rounded-xl px-3 py-2 shadow-soft border border-surface-200">
        <p class="text-xs text-surface-600">
          <svg class="w-3.5 h-3.5 inline mr-1 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
          </svg>
          <span class="font-medium text-surface-700">Click</span> to report
        </p>
      </div>
    </div>

    <!-- Legend -->
    <div class="absolute top-4 left-4 z-[400]">
      <div class="bg-white/95 backdrop-blur-sm rounded-xl p-3 shadow-soft border border-surface-200">
        <p class="text-2xs font-medium text-surface-400 uppercase tracking-wide mb-2">Risk Level</p>
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-1"></span>
            <span class="text-xs text-surface-600">Safe</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-2"></span>
            <span class="text-xs text-surface-600">Low</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-3"></span>
            <span class="text-xs text-surface-600">Medium</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-4"></span>
            <span class="text-xs text-surface-600">High</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-risk-5"></span>
            <span class="text-xs text-surface-600">Extreme</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.custom-marker {
  background: transparent !important;
  border: none !important;
}

.custom-marker:hover .marker-dot {
  transform: scale(1.2);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
