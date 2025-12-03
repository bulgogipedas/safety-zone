<script setup>
import { ref, computed, watch } from 'vue';
import { useReportStore } from '../stores/reportStore.js';
import LocationSearch from './LocationSearch.vue';

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  coordinates: { type: Object, default: () => ({ lat: null, lng: null }) },
  prefilled: { type: Object, default: () => ({ name: '', address: '' }) },
  embedded: { type: Boolean, default: false }
});

const emit = defineEmits(['close', 'update-coordinates', 'success', 'error']);

const store = useReportStore();

const searchQuery = ref('');
const locationName = ref('');
const locationAddress = ref('');
const testimony = ref('');
const intensity = ref(3);
const isSubmitting = ref(false);
const isGettingLocation = ref(false);
const errors = ref({});

const riskLevels = [
  { value: 1, label: 'Aman', desc: 'Area umumnya aman', color: 'green' },
  { value: 2, label: 'Rendah', desc: 'Jarang terjadi insiden', color: 'lime' },
  { value: 3, label: 'Sedang', desc: 'Perlu berhati-hati', color: 'yellow' },
  { value: 4, label: 'Tinggi', desc: 'Sering terjadi insiden', color: 'orange' },
  { value: 5, label: 'Bahaya', desc: 'Hindari jika memungkinkan', color: 'red' }
];

const hasCoords = computed(() => props.coordinates.lat !== null);

const coordsText = computed(() => {
  if (!hasCoords.value) return 'Cari lokasi atau klik di peta';
  return `${props.coordinates.lat.toFixed(5)}, ${props.coordinates.lng.toFixed(5)}`;
});

const handleLocationSelect = (result) => {
  if (!locationName.value) {
    locationName.value = result.name;
  }
  locationAddress.value = result.address || '';
  emit('update-coordinates', { lat: result.lat, lng: result.lng });
  store.setMapView([result.lat, result.lng], 16);
};

// Geolocation - Get user's current location
const useMyLocation = () => {
  if (!navigator.geolocation) {
    emit('error', 'Browser tidak mendukung geolocation');
    return;
  }
  
  isGettingLocation.value = true;
  
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      emit('update-coordinates', { lat: latitude, lng: longitude });
      store.setMapView([latitude, longitude], 17);
      
      // Try to reverse geocode to get address
      try {
        const response = await fetch(
          `/api/nominatim/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`
        );
        const data = await response.json();
        if (data.display_name) {
          locationAddress.value = data.display_name;
          // Set a default name based on the address
          if (!locationName.value) {
            const addr = data.address || {};
            locationName.value = addr.road || addr.neighbourhood || addr.suburb || 'Lokasi Saya';
          }
        }
      } catch (e) {
        console.log('Reverse geocoding failed:', e);
        if (!locationName.value) {
          locationName.value = 'Lokasi Saya';
        }
      }
      
      isGettingLocation.value = false;
    },
    (error) => {
      isGettingLocation.value = false;
      let message = 'Gagal mendapatkan lokasi';
      if (error.code === 1) message = 'Akses lokasi ditolak. Silakan izinkan akses lokasi.';
      if (error.code === 2) message = 'Lokasi tidak tersedia';
      if (error.code === 3) message = 'Timeout mendapatkan lokasi';
      emit('error', message);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
};

const validate = () => {
  errors.value = {};
  if (!locationName.value.trim()) errors.value.locationName = 'Nama lokasi wajib diisi';
  if (!testimony.value.trim()) errors.value.testimony = 'Deskripsi wajib diisi';
  else if (testimony.value.length < 10) errors.value.testimony = 'Deskripsi terlalu pendek';
  if (!hasCoords.value) errors.value.coords = 'Pilih lokasi dari pencarian atau klik di peta';
  return Object.keys(errors.value).length === 0;
};

const submit = async () => {
  if (!validate()) return;
  
  isSubmitting.value = true;
  try {
    await store.addReport({
      lat: props.coordinates.lat,
      lng: props.coordinates.lng,
      location: locationName.value.trim(),
      address: locationAddress.value.trim(),
      testimony: testimony.value.trim(),
      intensity: intensity.value
    });
    
    // Reset form
    searchQuery.value = '';
    locationName.value = '';
    locationAddress.value = '';
    testimony.value = '';
    intensity.value = 3;
    
    // Emit success
    emit('success');
  } catch (error) {
    emit('error', 'Gagal mengirim laporan. Silakan coba lagi.');
  } finally {
    isSubmitting.value = false;
  }
};

watch(() => props.isOpen, (open) => {
  if (open) {
    errors.value = {};
    searchQuery.value = '';
    locationName.value = props.prefilled?.name || '';
    locationAddress.value = props.prefilled?.address || '';
  }
});

// Get button classes based on risk level
const getRiskButtonClass = (level, isSelected) => {
  const baseClass = 'flex flex-col items-center gap-1.5 py-3 rounded-lg text-xs font-medium border-2 transition-all duration-150';
  
  if (!isSelected) {
    return `${baseClass} border-border bg-white hover:bg-muted text-muted-foreground`;
  }
  
  const colorMap = {
    1: 'border-green-500 bg-green-50 text-green-700',
    2: 'border-lime-500 bg-lime-50 text-lime-700',
    3: 'border-yellow-500 bg-yellow-50 text-yellow-700',
    4: 'border-orange-500 bg-orange-50 text-orange-700',
    5: 'border-red-500 bg-red-50 text-red-700'
  };
  
  return `${baseClass} ${colorMap[level]} shadow-sm`;
};
</script>

<template>
  <!-- Embedded Mode (inside sidebar) -->
  <div v-if="embedded" class="h-full flex flex-col bg-white">
    <!-- Header -->
    <div class="px-4 py-3 border-b border-border flex-shrink-0 bg-primary-600">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
            <svg class="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <div>
            <h2 class="text-sm font-semibold text-white">Buat Laporan Baru</h2>
            <p class="text-xs text-white/70">Bantu jaga keamanan lingkungan</p>
          </div>
        </div>
        <button @click="emit('close')" class="p-2 hover:bg-white/20 rounded-lg transition-colors">
          <svg class="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
    
    <!-- Form - Scrollable -->
    <form @submit.prevent="submit" class="flex-1 overflow-y-auto p-4 space-y-4">
      
      <!-- Location Search -->
      <div>
        <label class="text-sm font-medium text-foreground mb-2 block">Cari Lokasi</label>
        <LocationSearch v-model="searchQuery" @select="handleLocationSelect" />
      </div>

      <!-- Use My Location Button -->
      <button 
        type="button"
        @click="useMyLocation"
        :disabled="isGettingLocation"
        class="w-full flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-dashed border-primary-300 bg-primary-50 hover:bg-primary-100 text-primary-700 rounded-lg font-medium text-sm transition-colors disabled:opacity-50"
      >
        <svg v-if="isGettingLocation" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
        </svg>
        <svg v-else class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        {{ isGettingLocation ? 'Mendapatkan lokasi...' : 'Gunakan Lokasi Saya' }}
      </button>

      <!-- Coordinates Display -->
      <div>
        <label class="text-sm font-medium text-foreground mb-2 block">Koordinat</label>
        <div 
          class="px-3 py-2.5 rounded-lg text-sm border flex items-center gap-2"
          :class="hasCoords ? 'bg-green-50 border-green-200 text-green-700' : 'bg-muted border-border text-muted-foreground'"
        >
          <svg class="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {{ coordsText }}
        </div>
        <p v-if="errors.coords" class="text-xs text-destructive mt-1">{{ errors.coords }}</p>
      </div>

      <!-- Location Name -->
      <div>
        <label class="text-sm font-medium text-foreground mb-2 block">Nama Lokasi</label>
        <input 
          v-model="locationName"
          type="text"
          placeholder="Contoh: Dekat Halte Bundaran HI"
          class="input"
          :class="{ 'border-destructive focus-visible:ring-destructive': errors.locationName }"
        />
        <p v-if="errors.locationName" class="text-xs text-destructive mt-1">{{ errors.locationName }}</p>
      </div>

      <!-- Risk level -->
      <div>
        <label class="text-sm font-medium text-foreground mb-3 block">Level Risiko</label>
        <div class="grid grid-cols-5 gap-1.5">
          <button
            v-for="level in riskLevels"
            :key="level.value"
            type="button"
            @click="intensity = level.value"
            :class="getRiskButtonClass(level.value, intensity === level.value)"
          >
            <span class="w-3.5 h-3.5 rounded-full" :class="`bg-risk-${level.value}`"></span>
            <span class="text-2xs leading-tight">{{ level.label }}</span>
          </button>
        </div>
        <div class="mt-2 px-3 py-1.5 bg-muted rounded-lg">
          <p class="text-xs text-center text-muted-foreground">
            {{ riskLevels.find(l => l.value === intensity)?.desc }}
          </p>
        </div>
      </div>

      <!-- Testimony -->
      <div>
        <label class="text-sm font-medium text-foreground mb-2 block">Deskripsi Kejadian</label>
        <textarea 
          v-model="testimony"
          rows="3"
          placeholder="Ceritakan apa yang terjadi..."
          class="input resize-none min-h-[80px]"
          :class="{ 'border-destructive focus-visible:ring-destructive': errors.testimony }"
        ></textarea>
        <p v-if="errors.testimony" class="text-xs text-destructive mt-1">{{ errors.testimony }}</p>
      </div>
    </form>
    
    <!-- Footer Actions -->
    <div class="flex-shrink-0 p-4 border-t border-border bg-white">
      <div class="flex gap-2">
        <button type="button" @click="emit('close')" class="btn-secondary flex-1">
          Kembali
        </button>
        <button @click="submit" :disabled="isSubmitting" class="btn-primary flex-1">
          <svg v-if="isSubmitting" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
          {{ isSubmitting ? 'Mengirim...' : 'Kirim Laporan' }}
        </button>
      </div>
    </div>
  </div>
</template>
