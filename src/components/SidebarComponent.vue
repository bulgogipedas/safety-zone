<script setup>
import { ref } from 'vue';
import { useReportStore } from '../stores/reportStore.js';

defineEmits(['openReportModal']);

const store = useReportStore();
const searchInput = ref('');

const riskLevels = [
  { value: 1, label: 'Safe', short: '1' },
  { value: 2, label: 'Low', short: '2' },
  { value: 3, label: 'Med', short: '3' },
  { value: 4, label: 'High', short: '4' },
  { value: 5, label: 'Ext', short: '5' }
];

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

const getRiskLabel = (intensity) => {
  const labels = { 1: 'Safe', 2: 'Low', 3: 'Medium', 4: 'High', 5: 'Extreme' };
  return labels[intensity] || '';
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now - date) / (1000 * 60 * 60 * 24));
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
</script>

<template>
  <div class="h-full w-full flex flex-col overflow-hidden">
    
    <!-- Header -->
    <div class="p-4 border-b border-surface-100 flex-shrink-0">
      <div class="flex items-center justify-between mb-3">
        <div>
          <h2 class="text-sm font-semibold text-surface-900">Reports</h2>
          <p class="text-2xs text-surface-500">{{ store.filteredCount.value }} incidents</p>
        </div>
      </div>

      <!-- Search -->
      <div class="relative">
        <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input 
          v-model="searchInput"
          @input="handleSearch"
          type="text"
          placeholder="Search locations..."
          class="input pl-9 text-sm"
        />
      </div>
    </div>

    <!-- Filters - Scrollable horizontal -->
    <div class="px-4 py-3 border-b border-surface-100 flex-shrink-0">
      <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">
        <button
          v-for="level in riskLevels"
          :key="level.value"
          @click="toggleFilter(level.value)"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap flex-shrink-0"
          :class="isActive(level.value) 
            ? 'bg-surface-900 text-white' 
            : 'bg-surface-100 text-surface-500 hover:bg-surface-200'"
        >
          <span 
            class="w-2 h-2 rounded-full flex-shrink-0"
            :class="`risk-${level.value}`"
          ></span>
          {{ level.label }}
        </button>
      </div>
    </div>

    <!-- List -->
    <div class="flex-1 overflow-y-auto min-h-0">
      <div class="p-3 space-y-2">
        
        <!-- Loading -->
        <div v-if="store.state.isLoading" class="py-12 text-center">
          <div class="w-6 h-6 border-2 border-surface-300 border-t-surface-600 rounded-full animate-spin mx-auto"></div>
          <p class="text-xs text-surface-500 mt-3">Loading...</p>
        </div>

        <!-- Empty -->
        <div v-else-if="store.state.filteredReports.length === 0" class="py-12 text-center">
          <div class="w-10 h-10 bg-surface-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg class="w-5 h-5 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p class="text-sm text-surface-600">No reports found</p>
          <p class="text-xs text-surface-400 mt-1">Adjust filters to see more</p>
        </div>

        <!-- Reports -->
        <div 
          v-else
          v-for="report in store.state.filteredReports" 
          :key="report.id"
          @click="selectReport(report)"
          class="card card-interactive p-3 animate-fade-in"
          :class="{ 'ring-1 ring-surface-900 bg-surface-50': store.state.selectedReport?.id === report.id }"
        >
          <div class="flex items-start gap-3">
            <!-- Risk indicator -->
            <div 
              class="w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0"
              :class="`risk-${report.intensity}`"
            ></div>
            
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <h4 class="text-sm font-medium text-surface-900 leading-tight truncate">{{ report.location }}</h4>
                <span class="text-2xs text-surface-400 flex-shrink-0">{{ formatDate(report.date) }}</span>
              </div>
              <p class="text-xs text-surface-500 mt-1.5 line-clamp-2 leading-relaxed">
                {{ report.testimony }}
              </p>
              <div class="flex items-center gap-2 mt-2">
                <span class="text-2xs font-medium px-2 py-0.5 rounded-md bg-surface-100 text-surface-600">
                  {{ getRiskLabel(report.intensity) }}
                </span>
                <span class="text-2xs text-surface-400">{{ report.time }}</span>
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
</style>
