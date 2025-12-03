<script setup>
import { ref, computed } from 'vue';
import { useReportStore } from '../stores/reportStore.js';

defineEmits(['openReportModal']);

const store = useReportStore();
const searchInput = ref('');
const selectedLocation = ref('');
const selectedTimeFilter = ref('all');
const showLocationFilter = ref(false);
const showTimeFilter = ref(false);

const riskLevels = [
  { value: 1, label: 'Aman', short: '1' },
  { value: 2, label: 'Rendah', short: '2' },
  { value: 3, label: 'Sedang', short: '3' },
  { value: 4, label: 'Tinggi', short: '4' },
  { value: 5, label: 'Bahaya', short: '5' }
];

const timeFilters = [
  { value: 'all', label: 'Semua Waktu', icon: '📅' },
  { value: '24h', label: '24 Jam Terakhir', icon: '⏰' },
  { value: '7d', label: '7 Hari Terakhir', icon: '📆' },
  { value: '30d', label: '30 Hari Terakhir', icon: '🗓️' }
];

// Extract unique locations from addresses
const uniqueLocations = computed(() => {
  const locations = new Set();
  store.state.reports.forEach(report => {
    if (report.address) {
      // Extract city/province from address (usually last parts)
      const parts = report.address.split(',').map(p => p.trim());
      // Get the last 2-3 meaningful parts (city, province)
      if (parts.length >= 2) {
        const city = parts[parts.length - 2];
        const province = parts[parts.length - 1];
        if (city && !city.includes('Indonesia')) locations.add(city);
        if (province && !province.includes('Indonesia')) locations.add(province);
      }
      if (parts.length >= 3) {
        const district = parts[parts.length - 3];
        if (district) locations.add(district);
      }
    }
  });
  return Array.from(locations).sort();
});

// Filter by time
const filterByTime = (reports) => {
  if (selectedTimeFilter.value === 'all') return reports;
  
  const now = new Date();
  const timeMap = {
    '24h': 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
    '30d': 30 * 24 * 60 * 60 * 1000
  };
  
  const cutoff = now.getTime() - timeMap[selectedTimeFilter.value];
  
  return reports.filter(report => {
    const reportDate = new Date(report.date);
    return reportDate.getTime() >= cutoff;
  });
};

// Filtered reports based on location and time
const filteredByLocation = computed(() => {
  let reports = store.state.filteredReports;
  
  // Apply location filter
  if (selectedLocation.value) {
    reports = reports.filter(report => 
      report.address && report.address.toLowerCase().includes(selectedLocation.value.toLowerCase())
    );
  }
  
  // Apply time filter
  reports = filterByTime(reports);
  
  return reports;
});

const selectTimeFilter = (value) => {
  selectedTimeFilter.value = value;
  showTimeFilter.value = false;
};

const currentTimeFilterLabel = computed(() => {
  return timeFilters.find(f => f.value === selectedTimeFilter.value)?.label || 'Semua Waktu';
});

const handleSearch = () => {
  store.setSearchQuery(searchInput.value);
};

const toggleFilter = (intensity) => {
  store.toggleFilter(intensity);
};

const isActive = (intensity) => {
  return store.state.activeFilters.includes(intensity);
};

const selectReport = (report) => {
  store.selectReport(report);
};

const selectLocation = (location) => {
  selectedLocation.value = location;
  showLocationFilter.value = false;
};

const clearLocationFilter = () => {
  selectedLocation.value = '';
};

const getRiskLabel = (intensity) => {
  const labels = { 1: 'Aman', 2: 'Rendah', 3: 'Sedang', 4: 'Tinggi', 5: 'Bahaya' };
  return labels[intensity] || '';
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now - date) / (1000 * 60 * 60 * 24));
  if (diff === 0) return 'Hari ini';
  if (diff === 1) return 'Kemarin';
  if (diff < 7) return `${diff} hari lalu`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};
</script>

<template>
  <div class="h-full w-full flex flex-col overflow-hidden">
    
    <!-- Header -->
    <div class="p-4 border-b border-border flex-shrink-0">
      <div class="flex items-center justify-between mb-3">
        <div>
          <h2 class="text-sm font-semibold text-foreground">Daftar Laporan</h2>
          <p class="text-xs text-muted-foreground">{{ filteredByLocation.length }} laporan</p>
        </div>
      </div>

      <!-- Search -->
      <div class="relative">
        <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input 
          v-model="searchInput"
          @input="handleSearch"
          type="text"
          placeholder="Cari lokasi..."
          class="input pl-9 h-9 text-sm"
        />
      </div>
    </div>

    <!-- Filters Section -->
    <div class="px-4 py-3 border-b border-border flex-shrink-0 space-y-3">
      <!-- Time Filter -->
      <div>
        <p class="text-xs font-medium text-muted-foreground mb-2">Waktu</p>
        <div class="relative">
          <button 
            @click="showTimeFilter = !showTimeFilter"
            class="w-full flex items-center justify-between px-3 py-2 bg-muted hover:bg-accent rounded-lg text-sm text-left transition-colors"
          >
            <span class="flex items-center gap-2">
              <svg class="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span :class="selectedTimeFilter !== 'all' ? 'text-foreground font-medium' : 'text-muted-foreground'">
                {{ currentTimeFilterLabel }}
              </span>
            </span>
            <svg class="w-4 h-4 text-muted-foreground transition-transform" :class="{ 'rotate-180': showTimeFilter }" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          <!-- Time Dropdown -->
          <Transition name="dropdown">
            <div v-if="showTimeFilter" class="absolute z-20 w-full mt-1 bg-popover rounded-lg shadow-lg border border-border overflow-hidden">
              <button 
                v-for="filter in timeFilters"
                :key="filter.value"
                @click="selectTimeFilter(filter.value)"
                class="w-full px-3 py-2 text-left text-sm hover:bg-accent transition-colors flex items-center gap-2"
                :class="{ 'bg-primary-50 text-primary-700 font-medium': selectedTimeFilter === filter.value }"
              >
                <span>{{ filter.icon }}</span>
                {{ filter.label }}
              </button>
            </div>
          </Transition>
        </div>
        
        <!-- Active Time Tag -->
        <div v-if="selectedTimeFilter !== 'all'" class="mt-2">
          <span class="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-medium">
            {{ currentTimeFilterLabel }}
            <button @click="selectedTimeFilter = 'all'" class="ml-1 hover:text-blue-900">
              <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </span>
        </div>
      </div>

      <!-- Risk Level Filters -->
      <div>
        <p class="text-xs font-medium text-muted-foreground mb-2">Level Risiko</p>
        <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            v-for="level in riskLevels"
            :key="level.value"
            @click="toggleFilter(level.value)"
            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap flex-shrink-0"
            :class="isActive(level.value) 
              ? 'bg-foreground text-background' 
              : 'bg-muted text-muted-foreground hover:bg-accent'"
          >
            <span class="w-2 h-2 rounded-full flex-shrink-0" :class="`bg-risk-${level.value}`"></span>
            {{ level.label }}
          </button>
        </div>
      </div>

      <!-- Location Filter -->
      <div v-if="uniqueLocations.length > 0">
        <p class="text-xs font-medium text-muted-foreground mb-2">Lokasi</p>
        <div class="relative">
          <button 
            @click="showLocationFilter = !showLocationFilter"
            class="w-full flex items-center justify-between px-3 py-2 bg-muted hover:bg-accent rounded-lg text-sm text-left transition-colors"
          >
            <span class="flex items-center gap-2">
              <svg class="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              <span :class="selectedLocation ? 'text-foreground' : 'text-muted-foreground'">
                {{ selectedLocation || 'Semua Lokasi' }}
              </span>
            </span>
            <svg class="w-4 h-4 text-muted-foreground transition-transform" :class="{ 'rotate-180': showLocationFilter }" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          <!-- Dropdown -->
          <Transition name="dropdown">
            <div v-if="showLocationFilter" class="absolute z-20 w-full mt-1 bg-popover rounded-lg shadow-lg border border-border overflow-hidden">
              <div class="max-h-48 overflow-y-auto">
                <button 
                  @click="selectLocation('')"
                  class="w-full px-3 py-2 text-left text-sm hover:bg-accent transition-colors"
                  :class="{ 'bg-accent font-medium': !selectedLocation }"
                >
                  Semua Lokasi
                </button>
                <button 
                  v-for="loc in uniqueLocations"
                  :key="loc"
                  @click="selectLocation(loc)"
                  class="w-full px-3 py-2 text-left text-sm hover:bg-accent transition-colors"
                  :class="{ 'bg-primary-50 text-primary-700 font-medium': selectedLocation === loc }"
                >
                  {{ loc }}
                </button>
              </div>
            </div>
          </Transition>
        </div>
        
        <!-- Active Location Tag -->
        <div v-if="selectedLocation" class="mt-2">
          <span class="inline-flex items-center gap-1 px-2 py-1 bg-primary-50 text-primary-700 rounded-md text-xs font-medium">
            {{ selectedLocation }}
            <button @click="clearLocationFilter" class="ml-1 hover:text-primary-900">
              <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </span>
        </div>
      </div>
    </div>

    <!-- List -->
    <div class="flex-1 overflow-y-auto min-h-0">
      <div class="p-3 space-y-2">
        
        <!-- Loading -->
        <div v-if="store.state.isLoading" class="py-12 text-center">
          <div class="w-8 h-8 border-2 border-border border-t-primary-600 rounded-full animate-spin mx-auto"></div>
          <p class="text-sm text-muted-foreground mt-3">Memuat...</p>
        </div>

        <!-- Empty -->
        <div v-else-if="filteredByLocation.length === 0" class="py-12 text-center px-4">
          <div class="w-12 h-12 bg-muted rounded-lg flex items-center justify-center mx-auto mb-3">
            <svg class="w-6 h-6 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p class="text-sm font-medium text-foreground">Tidak ada laporan</p>
          <p class="text-xs text-muted-foreground mt-1">Ubah filter untuk melihat lebih banyak</p>
        </div>

        <!-- Reports -->
        <div 
          v-else
          v-for="report in filteredByLocation" 
          :key="report.id"
          @click="selectReport(report)"
          class="card card-interactive p-3"
          :class="{ 'ring-2 ring-primary-500 bg-primary-50/30': store.state.selectedReport?.id === report.id }"
        >
          <div class="flex items-start gap-2.5">
            <!-- Risk indicator -->
            <div 
              class="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
              :class="`bg-risk-${report.intensity}`"
            ></div>
            
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <h4 class="text-sm font-medium text-foreground leading-tight truncate">{{ report.location }}</h4>
                <span class="text-2xs text-muted-foreground flex-shrink-0">{{ formatDate(report.date) }}</span>
              </div>
              <!-- Address -->
              <p v-if="report.address" class="text-xs text-muted-foreground mt-0.5 truncate">
                {{ report.address }}
              </p>
              <p class="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                {{ report.testimony }}
              </p>
              <div class="flex items-center gap-2 mt-2">
                <span 
                  class="text-2xs font-medium px-2 py-0.5 rounded-md"
                  :class="`bg-risk-${report.intensity}-light text-risk-${report.intensity}`"
                >
                  {{ getRiskLabel(report.intensity) }}
                </span>
                <span class="text-2xs text-muted-foreground">{{ report.time }}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>

  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}

.truncate {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Dropdown animation */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
