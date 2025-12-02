<script setup>
import { ref, computed, watch } from 'vue';
import { useReportStore } from '../stores/reportStore.js';

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  coordinates: { type: Object, default: () => ({ lat: null, lng: null }) }
});

const emit = defineEmits(['close']);

const store = useReportStore();

const location = ref('');
const testimony = ref('');
const intensity = ref(3);
const isSubmitting = ref(false);
const errors = ref({});

const riskLevels = [
  { value: 1, label: 'Safe', desc: 'Generally safe area' },
  { value: 2, label: 'Low', desc: 'Rare incidents' },
  { value: 3, label: 'Medium', desc: 'Some caution needed' },
  { value: 4, label: 'High', desc: 'Frequent incidents' },
  { value: 5, label: 'Extreme', desc: 'Avoid if possible' }
];

const hasCoords = computed(() => props.coordinates.lat !== null);

const coordsText = computed(() => {
  if (!hasCoords.value) return 'Click on map to set';
  return `${props.coordinates.lat.toFixed(5)}, ${props.coordinates.lng.toFixed(5)}`;
});

const validate = () => {
  errors.value = {};
  if (!location.value.trim()) errors.value.location = 'Required';
  if (!testimony.value.trim()) errors.value.testimony = 'Required';
  else if (testimony.value.length < 10) errors.value.testimony = 'Too short';
  if (!hasCoords.value) errors.value.coords = 'Select location on map';
  return Object.keys(errors.value).length === 0;
};

const submit = async () => {
  if (!validate()) return;
  
  isSubmitting.value = true;
  try {
    await store.addReport({
      lat: props.coordinates.lat,
      lng: props.coordinates.lng,
      location: location.value.trim(),
      testimony: testimony.value.trim(),
      intensity: intensity.value
    });
    
    location.value = '';
    testimony.value = '';
    intensity.value = 3;
    emit('close');
  } finally {
    isSubmitting.value = false;
  }
};

watch(() => props.isOpen, (open) => {
  if (open) errors.value = {};
});
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <!-- z-[10000] to be above everything including map elements -->
      <div v-if="isOpen" class="fixed inset-0 z-[10000] flex items-center justify-center p-4">
        
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="emit('close')"></div>
        
        <!-- Modal -->
        <div class="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl animate-slide-up">
          
          <!-- Header -->
          <div class="px-5 py-4 border-b border-surface-100">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-base font-semibold text-surface-900">New Report</h2>
                <p class="text-xs text-surface-500 mt-0.5">Help others stay safe</p>
              </div>
              <button @click="emit('close')" class="p-2 hover:bg-surface-100 rounded-lg transition-colors">
                <svg class="w-5 h-5 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          
          <!-- Form -->
          <form @submit.prevent="submit" class="p-5 space-y-4">
            
            <!-- Coordinates -->
            <div>
              <label class="text-xs font-medium text-surface-700 mb-1.5 block">Location on Map</label>
              <div 
                class="px-3 py-2.5 rounded-xl text-sm border"
                :class="hasCoords ? 'bg-green-50 border-green-200 text-green-700' : 'bg-surface-50 border-surface-200 text-surface-500'"
              >
                {{ coordsText }}
              </div>
              <p v-if="errors.coords" class="text-xs text-red-500 mt-1">{{ errors.coords }}</p>
            </div>

            <!-- Location name -->
            <div>
              <label class="text-xs font-medium text-surface-700 mb-1.5 block">Location Name</label>
              <input 
                v-model="location"
                type="text"
                placeholder="e.g., Near Central Station"
                class="input"
                :class="{ 'border-red-300 focus:ring-red-100 focus:border-red-400': errors.location }"
              />
              <p v-if="errors.location" class="text-xs text-red-500 mt-1">{{ errors.location }}</p>
            </div>

            <!-- Risk level -->
            <div>
              <label class="text-xs font-medium text-surface-700 mb-2 block">Risk Level</label>
              <div class="flex gap-2">
                <button
                  v-for="level in riskLevels"
                  :key="level.value"
                  type="button"
                  @click="intensity = level.value"
                  class="flex-1 py-2.5 rounded-xl text-xs font-medium border transition-all"
                  :class="intensity === level.value 
                    ? 'bg-surface-900 border-surface-900 text-white' 
                    : 'bg-white border-surface-200 text-surface-600 hover:border-surface-300'"
                >
                  {{ level.value }}
                </button>
              </div>
              <p class="text-xs text-surface-500 mt-2 text-center">
                {{ riskLevels.find(l => l.value === intensity)?.desc }}
              </p>
            </div>

            <!-- Testimony -->
            <div>
              <label class="text-xs font-medium text-surface-700 mb-1.5 block">Description</label>
              <textarea 
                v-model="testimony"
                rows="3"
                placeholder="Describe what happened..."
                class="input resize-none"
                :class="{ 'border-red-300 focus:ring-red-100 focus:border-red-400': errors.testimony }"
              ></textarea>
              <p v-if="errors.testimony" class="text-xs text-red-500 mt-1">{{ errors.testimony }}</p>
            </div>

            <!-- Actions -->
            <div class="flex gap-3 pt-2">
              <button type="button" @click="emit('close')" class="btn-secondary flex-1">
                Cancel
              </button>
              <button type="submit" :disabled="isSubmitting" class="btn-primary flex-1">
                <svg v-if="isSubmitting" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
                {{ isSubmitting ? 'Submitting...' : 'Submit' }}
              </button>
            </div>

          </form>
          
          <!-- Footer -->
          <div class="px-5 py-3 bg-surface-50 rounded-b-2xl border-t border-surface-100">
            <p class="text-2xs text-surface-400 text-center">Your report is anonymous</p>
          </div>
          
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: all 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .relative,
.modal-leave-to .relative {
  transform: scale(0.95) translateY(10px);
}
</style>
