<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Cari jalan, cafe, kampus, desa...' }
});

const emit = defineEmits(['update:modelValue', 'select']);

const searchQuery = ref(props.modelValue);
const suggestions = ref([]);
const isLoading = ref(false);
const showSuggestions = ref(false);
const selectedIndex = ref(-1);
const hasError = ref(false);

let debounceTimer = null;

// Watch for external changes
watch(() => props.modelValue, (val) => {
  searchQuery.value = val;
});

const searchLocation = async (query) => {
  if (!query || query.length < 3) {
    suggestions.value = [];
    hasError.value = false;
    return;
  }

  isLoading.value = true;
  hasError.value = false;
  
  // Using proxy to avoid CORS issues (configured in vite.config.js)
  // countrycodes=id for Indonesia, limit=8 for more results including villages
  const url = `/api/nominatim/search?format=json&q=${encodeURIComponent(query)}&limit=8&addressdetails=1&countrycodes=id`;
  console.log('Searching:', url);
  
  try {
    const response = await fetch(url);
    
    console.log('Response status:', response.status);
    
    const text = await response.text();
    console.log('Raw response:', text.substring(0, 200));
    
    let data;
    try {
      data = JSON.parse(text);
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      throw new Error('Invalid response');
    }
    
    console.log('Search results:', data);
    
    if (!Array.isArray(data)) {
      console.error('Unexpected data format:', data);
      suggestions.value = [];
    } else {
      suggestions.value = data.map(item => {
        const { placeName, addressLine } = formatNames(item);
        return {
          displayName: item.display_name || '',
          placeName: placeName,        // Nama tempat (untuk display utama)
          addressLine: addressLine,    // Alamat/jalan (untuk subtitle)
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          type: item.type || 'place',
          address: item.address || {}
        };
      });
    }
    
    hasError.value = false;
    showSuggestions.value = true;
  } catch (error) {
    console.error('Search error:', error.message, error);
    suggestions.value = [];
    hasError.value = true;
    showSuggestions.value = true;
  } finally {
    isLoading.value = false;
  }
};

const formatNames = (item) => {
  const addr = item.address || {};
  
  // Nama tempat utama (prioritas: nama spesifik tempat)
  const placeName = item.name || 
                    addr.amenity || 
                    addr.shop || 
                    addr.building ||
                    addr.village || 
                    addr.hamlet ||
                    addr.neighbourhood ||
                    addr.suburb ||
                    addr.road ||
                    item.display_name.split(',')[0] || 'Unknown';
  
  // Alamat/jalan (untuk subtitle)
  const addressParts = [];
  
  // Jalan
  const road = addr.road || '';
  if (road && road !== placeName) addressParts.push(road);
  
  // Kelurahan/Desa
  const area = addr.neighbourhood || addr.suburb || addr.village || '';
  if (area && area !== placeName && area !== road) addressParts.push(area);
  
  // Kecamatan
  const district = addr.district || addr.subdistrict || '';
  if (district) addressParts.push(district);
  
  // Kota/Kabupaten
  const city = addr.city || addr.town || addr.regency || addr.county || '';
  if (city) addressParts.push(city);
  
  // Provinsi
  const state = addr.state || '';
  if (state) addressParts.push(state);
  
  const addressLine = addressParts.join(', ') || 
                      item.display_name.split(',').slice(1, 4).join(', ').trim();
  
  return { placeName, addressLine };
};

const onInput = (e) => {
  const value = e.target.value;
  searchQuery.value = value;
  emit('update:modelValue', value);
  selectedIndex.value = -1;
  
  // Debounce search
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    searchLocation(value);
  }, 300);
};

const selectSuggestion = (suggestion) => {
  searchQuery.value = suggestion.placeName;
  emit('update:modelValue', suggestion.placeName);
  emit('select', {
    lat: suggestion.lat,
    lng: suggestion.lng,
    name: suggestion.placeName,           // Nama tempat untuk field "Nama Lokasi"
    address: suggestion.addressLine,      // Alamat untuk referensi
    fullName: suggestion.displayName
  });
  
  showSuggestions.value = false;
  suggestions.value = [];
};

const handleKeydown = (e) => {
  if (!showSuggestions.value || suggestions.value.length === 0) return;
  
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault();
      selectedIndex.value = Math.min(selectedIndex.value + 1, suggestions.value.length - 1);
      break;
    case 'ArrowUp':
      e.preventDefault();
      selectedIndex.value = Math.max(selectedIndex.value - 1, 0);
      break;
    case 'Enter':
      e.preventDefault();
      if (selectedIndex.value >= 0) {
        selectSuggestion(suggestions.value[selectedIndex.value]);
      }
      break;
    case 'Escape':
      showSuggestions.value = false;
      break;
  }
};

const onFocus = () => {
  if (suggestions.value.length > 0) {
    showSuggestions.value = true;
  }
};

const onBlur = () => {
  // Delay to allow click on suggestion
  setTimeout(() => {
    showSuggestions.value = false;
  }, 200);
};

const getTypeIcon = (type) => {
  const icons = {
    // Roads & Areas
    road: '🛣️',
    neighbourhood: '🏘️',
    suburb: '🏙️',
    village: '🏡',
    hamlet: '🏡',
    town: '🏘️',
    city: '🌆',
    administrative: '🏛️',
    district: '📍',
    residential: '🏠',
    // Buildings
    building: '🏢',
    house: '🏠',
    apartments: '🏢',
    // Food & Drink
    cafe: '☕',
    restaurant: '🍽️',
    fast_food: '🍔',
    bar: '🍺',
    // Education
    school: '🏫',
    university: '🎓',
    college: '🎓',
    kindergarten: '👶',
    // Health
    hospital: '🏥',
    clinic: '🏥',
    pharmacy: '💊',
    // Religion
    place_of_worship: '🕌',
    mosque: '🕌',
    church: '⛪',
    // Transport
    station: '🚉',
    bus_stop: '🚏',
    taxi: '🚕',
    parking: '🅿️',
    // Shopping
    shop: '🏪',
    mall: '🛍️',
    supermarket: '🛒',
    marketplace: '🏪',
    // Others
    bank: '🏦',
    atm: '💳',
    hotel: '🏨',
    park: '🌳',
    sports_centre: '🏟️',
    cinema: '🎬',
    museum: '🏛️'
  };
  return icons[type] || '📍';
};
</script>

<template>
  <div class="relative">
    <!-- Search Input -->
    <div class="relative">
      <input
        :value="searchQuery"
        @input="onInput"
        @keydown="handleKeydown"
        @focus="onFocus"
        @blur="onBlur"
        type="text"
        :placeholder="placeholder"
        class="input pl-10 pr-10"
        autocomplete="off"
      />
      
      <!-- Search Icon -->
      <div class="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
        <svg class="w-4 h-4 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      
      <!-- Loading Spinner -->
      <div v-if="isLoading" class="absolute right-3 top-1/2 -translate-y-1/2">
        <svg class="w-4 h-4 animate-spin text-surface-400" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
        </svg>
      </div>
    </div>
    
    <!-- Suggestions Dropdown (z-[10001] to be above modal which is z-[10000]) -->
    <Transition name="dropdown">
      <div 
        v-if="showSuggestions && suggestions.length > 0"
        class="absolute z-[10001] w-full mt-1 bg-white rounded-xl shadow-lg border border-surface-200 overflow-hidden"
      >
        <ul class="py-1 max-h-64 overflow-y-auto">
          <li
            v-for="(suggestion, index) in suggestions"
            :key="index"
            @click="selectSuggestion(suggestion)"
            class="px-3 py-2.5 cursor-pointer transition-colors"
            :class="selectedIndex === index ? 'bg-surface-100' : 'hover:bg-surface-50'"
          >
            <div class="flex items-start gap-2.5">
              <span class="text-base mt-0.5">{{ getTypeIcon(suggestion.type) }}</span>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-surface-900 truncate">
                  {{ suggestion.placeName }}
                </p>
                <p class="text-xs text-surface-500 truncate mt-0.5">
                  {{ suggestion.addressLine }}
                </p>
              </div>
            </div>
          </li>
        </ul>
        
        <!-- Attribution -->
        <div class="px-3 py-1.5 bg-surface-50 border-t border-surface-100">
          <p class="text-2xs text-surface-400 text-center">
            Powered by OpenStreetMap
          </p>
        </div>
      </div>
    </Transition>
    
    <!-- No Results -->
    <Transition name="dropdown">
      <div 
        v-if="showSuggestions && !isLoading && !hasError && searchQuery.length >= 3 && suggestions.length === 0"
        class="absolute z-[10001] w-full mt-1 bg-white rounded-xl shadow-lg border border-surface-200 p-4 text-center"
      >
        <p class="text-sm text-surface-500">Tidak ada hasil ditemukan</p>
        <p class="text-xs text-surface-400 mt-1">Coba kata kunci lain</p>
      </div>
    </Transition>

    <!-- Error State -->
    <Transition name="dropdown">
      <div 
        v-if="showSuggestions && !isLoading && hasError"
        class="absolute z-[10001] w-full mt-1 bg-red-50 rounded-xl shadow-lg border border-red-200 p-4 text-center"
      >
        <p class="text-sm text-red-600">Gagal mencari lokasi</p>
        <p class="text-xs text-red-400 mt-1">Periksa koneksi internet atau coba lagi</p>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>

