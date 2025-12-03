<script setup>
import { ref, onMounted } from 'vue';
import { useReportStore } from './stores/reportStore.js';
import { useToast } from './composables/useToast.js';
import MapComponent from './components/MapComponent.vue';
import SidebarComponent from './components/SidebarComponent.vue';
import ReportModal from './components/ReportModal.vue';
import LocationSearch from './components/LocationSearch.vue';
import ToastNotification from './components/ToastNotification.vue';

const store = useReportStore();
const toast = useToast();

const isReportModalOpen = ref(false);
const clickedCoordinates = ref({ lat: null, lng: null });
const isSidebarOpen = ref(false);
const searchQuery = ref('');

// Preview location from search (shown on map before making report)
const previewLocation = ref(null);
const prefilledData = ref({ name: '', address: '' });

const handleMapClick = (coords) => {
  // Clear preview when clicking on map
  previewLocation.value = null;
  clickedCoordinates.value = { ...coords };
  prefilledData.value = { name: '', address: '' };
  isReportModalOpen.value = true;
};

// Handle location selection from search - show on map first
const handleSearchSelect = (result) => {
  previewLocation.value = {
    lat: result.lat,
    lng: result.lng,
    name: result.name,
    address: result.address || ''
  };
  // Move map to location
  store.setMapView([result.lat, result.lng], 17);
  // Clear search
  searchQuery.value = '';
};

// When user clicks "Buat Laporan" from preview popup
const handleReportFromPreview = () => {
  if (previewLocation.value) {
    clickedCoordinates.value = { 
      lat: previewLocation.value.lat, 
      lng: previewLocation.value.lng 
    };
    prefilledData.value = {
      name: previewLocation.value.name,
      address: previewLocation.value.address
    };
    isReportModalOpen.value = true;
  }
};

// Clear preview
const clearPreview = () => {
  previewLocation.value = null;
};

const openReportModal = () => {
  clickedCoordinates.value = { lat: null, lng: null };
  prefilledData.value = { name: '', address: '' };
  previewLocation.value = null;
  isReportModalOpen.value = true;
};

const closeReportModal = () => {
  isReportModalOpen.value = false;
  clickedCoordinates.value = { lat: null, lng: null };
  previewLocation.value = null;
};

// Handle report submission success
const handleReportSuccess = () => {
  toast.success('Laporan berhasil dikirim! Terima kasih telah membantu.');
  closeReportModal();
};

// Handle report submission error
const handleReportError = (message) => {
  toast.error(message || 'Gagal mengirim laporan. Silakan coba lagi.');
};

const updateCoordinates = (coords) => {
  clickedCoordinates.value = { ...coords };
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
    
    <!-- Header - Clean SHADCN Style -->
    <header class="flex-shrink-0 bg-white border-b border-border z-30">
      <div class="h-14 px-4 md:px-6 flex items-center justify-between">
        
        <!-- Logo -->
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
            <svg class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <h1 class="text-base font-bold text-foreground leading-none">SafeZone</h1>
            <p class="text-xs text-muted-foreground">Peta Keamanan</p>
          </div>
        </div>

        <!-- Center stats (desktop) -->
        <div class="hidden md:flex items-center gap-4">
          <div class="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-lg">
            <span class="text-sm font-semibold text-foreground">{{ store.reportCount.value }}</span>
            <span class="text-xs text-muted-foreground">Laporan</span>
          </div>
          <div class="flex items-center gap-2 px-3 py-1.5 bg-primary-50 rounded-lg">
            <span class="text-sm font-semibold text-primary-600">{{ store.state.reports.filter(r => r.intensity >= 4).length }}</span>
            <span class="text-xs text-primary-600/70">Risiko Tinggi</span>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex items-center gap-2">
          <button 
            @click="openReportModal" 
            class="btn-primary"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span class="hidden sm:inline">Buat Laporan</span>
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
        <MapComponent 
          @map-click="handleMapClick" 
          :preview-location="previewLocation"
          @report-from-preview="handleReportFromPreview"
          @clear-preview="clearPreview"
        />
        
        <!-- Search Bar Overlay - Google Maps Style -->
        <div class="absolute top-4 left-4 z-[500] w-[360px] max-w-[calc(100%-2rem)]">
          <div class="bg-white rounded-2xl shadow-xl border border-surface-200/50 overflow-visible">
            <LocationSearch 
              v-model="searchQuery"
              @select="handleSearchSelect"
              placeholder="Cari lokasi untuk membuat laporan..."
            />
          </div>
        </div>
      </div>

      <!-- Sidebar - Desktop (Shows Report Form OR Reports List) -->
      <aside class="hidden lg:block w-[400px] flex-shrink-0 border-l border-surface-200 bg-white overflow-hidden">
        <Transition name="sidebar-swap" mode="out-in">
          <!-- Report Form Mode -->
          <div v-if="isReportModalOpen" key="report-form" class="h-full">
            <ReportModal 
              :isOpen="true"
              :coordinates="clickedCoordinates"
              :prefilled="prefilledData"
              :embedded="true"
              @close="closeReportModal"
              @update-coordinates="updateCoordinates"
              @success="handleReportSuccess"
              @error="handleReportError"
            />
          </div>
          <!-- Reports List Mode -->
          <div v-else key="reports-list" class="h-full">
            <SidebarComponent @openReportModal="openReportModal" />
          </div>
        </Transition>
      </aside>

      <!-- Sidebar - Mobile Overlay -->
      <Transition name="slide">
        <div v-if="isSidebarOpen && !isReportModalOpen" class="lg:hidden fixed inset-0 z-40 flex">
          <!-- Backdrop -->
          <div class="absolute inset-0 bg-surface-900/20 backdrop-blur-sm" @click="toggleSidebar"></div>
          <!-- Panel -->
          <aside class="relative ml-auto w-full max-w-sm bg-white shadow-2xl overflow-hidden">
            <button @click="toggleSidebar" class="absolute top-4 right-4 z-10 p-2 hover:bg-surface-100 rounded-xl">
              <svg class="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <SidebarComponent @openReportModal="openReportModal" />
          </aside>
        </div>
      </Transition>

      <!-- Mobile Report Modal -->
      <Transition name="mobile-modal">
        <div v-if="isReportModalOpen" class="lg:hidden fixed inset-0 z-50 flex items-end">
          <!-- Backdrop -->
          <div class="absolute inset-0 bg-black/40" @click="closeReportModal"></div>
          <!-- Panel -->
          <div class="relative w-full max-h-[90vh] bg-white rounded-t-3xl shadow-2xl overflow-hidden">
            <ReportModal 
              :isOpen="true"
              :coordinates="clickedCoordinates"
              :prefilled="prefilledData"
              :embedded="true"
              @close="closeReportModal"
              @update-coordinates="updateCoordinates"
              @success="handleReportSuccess"
              @error="handleReportError"
            />
          </div>
        </div>
      </Transition>

    </main>

    <!-- Toast Notification -->
    <ToastNotification 
      :show="toast.toastState.value.show"
      :message="toast.toastState.value.message"
      :type="toast.toastState.value.type"
      @close="toast.hideToast"
    />
  </div>
</template>

<style scoped>
/* Sidebar swap animation */
.sidebar-swap-enter-active,
.sidebar-swap-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.sidebar-swap-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.sidebar-swap-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

/* Mobile sidebar slide */
.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
}

.slide-enter-from aside,
.slide-leave-to aside {
  transform: translateX(100%);
}

/* Mobile modal animation */
.mobile-modal-enter-active,
.mobile-modal-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.mobile-modal-enter-from,
.mobile-modal-leave-to {
  opacity: 0;
}

.mobile-modal-enter-from > div:last-child,
.mobile-modal-leave-to > div:last-child {
  transform: translateY(100%);
}
</style>
