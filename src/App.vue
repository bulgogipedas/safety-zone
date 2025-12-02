<script setup>
import { ref, onMounted } from 'vue';
import { useReportStore } from './stores/reportStore.js';
import MapComponent from './components/MapComponent.vue';
import SidebarComponent from './components/SidebarComponent.vue';
import ReportModal from './components/ReportModal.vue';

const store = useReportStore();

const isReportModalOpen = ref(false);
const clickedCoordinates = ref({ lat: null, lng: null });
const isSidebarOpen = ref(false);

const handleMapClick = (coords) => {
  console.log('App received map click:', coords);
  clickedCoordinates.value = { ...coords };
  isReportModalOpen.value = true;
};

const openReportModal = () => {
  clickedCoordinates.value = { lat: null, lng: null };
  isReportModalOpen.value = true;
};

const closeReportModal = () => {
  isReportModalOpen.value = false;
  clickedCoordinates.value = { lat: null, lng: null };
};

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value;
};

onMounted(async () => {
  await store.loadReports();
});
</script>

<template>
  <div class="h-screen w-screen flex flex-col overflow-hidden bg-surface-50">
    
    <!-- Header -->
    <header class="flex-shrink-0 bg-white border-b border-surface-200 z-30">
      <div class="h-14 px-4 flex items-center justify-between">
        
        <!-- Logo -->
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 bg-surface-900 rounded-lg flex items-center justify-center">
            <svg class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <h1 class="text-base font-semibold text-surface-900 leading-none">SafeZone</h1>
            <p class="text-2xs text-surface-500 mt-0.5">Street Safety Reports</p>
          </div>
        </div>

        <!-- Center stats (desktop) -->
        <div class="hidden md:flex items-center gap-8">
          <div class="text-center">
            <p class="text-xl font-semibold text-surface-900">{{ store.reportCount.value }}</p>
            <p class="text-2xs text-surface-500">Reports</p>
          </div>
          <div class="text-center">
            <p class="text-xl font-semibold text-risk-5">{{ store.state.reports.filter(r => r.intensity >= 4).length }}</p>
            <p class="text-2xs text-surface-500">High Risk</p>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex items-center gap-2">
          <button @click="openReportModal" class="btn-primary">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span class="hidden sm:inline">Report</span>
          </button>
          
          <!-- Mobile menu toggle -->
          <button @click="toggleSidebar" class="lg:hidden btn-ghost p-2">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>

    <!-- Main -->
    <main class="flex-1 flex overflow-hidden relative">
      
      <!-- Map -->
      <div class="flex-1 relative min-w-0">
        <MapComponent @map-click="handleMapClick" />
      </div>

      <!-- Sidebar - Desktop -->
      <aside class="hidden lg:block w-[380px] flex-shrink-0 border-l border-surface-200 bg-white overflow-hidden">
        <SidebarComponent @openReportModal="openReportModal" />
      </aside>

      <!-- Sidebar - Mobile Overlay -->
      <Transition name="slide">
        <div v-if="isSidebarOpen" class="lg:hidden fixed inset-0 z-40 flex">
          <!-- Backdrop -->
          <div class="absolute inset-0 bg-surface-900/20" @click="toggleSidebar"></div>
          <!-- Panel -->
          <aside class="relative ml-auto w-full max-w-sm bg-white shadow-xl overflow-hidden">
            <button @click="toggleSidebar" class="absolute top-4 right-4 z-10 p-2 hover:bg-surface-100 rounded-lg">
              <svg class="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <SidebarComponent @openReportModal="openReportModal" />
          </aside>
        </div>
      </Transition>

    </main>

    <!-- Modal -->
    <ReportModal 
      :isOpen="isReportModalOpen"
      :coordinates="clickedCoordinates"
      @close="closeReportModal"
    />
  </div>
</template>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
}

.slide-enter-from aside,
.slide-leave-to aside {
  transform: translateX(100%);
}
</style>
