<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  show: { type: Boolean, default: false },
  message: { type: String, default: '' },
  type: { type: String, default: 'success' }, // success, error, warning, info
  duration: { type: Number, default: 3000 }
});

const emit = defineEmits(['close']);

const isVisible = ref(false);

watch(() => props.show, (newVal) => {
  if (newVal) {
    isVisible.value = true;
    if (props.duration > 0) {
      setTimeout(() => {
        isVisible.value = false;
        emit('close');
      }, props.duration);
    }
  } else {
    isVisible.value = false;
  }
}, { immediate: true });

const close = () => {
  isVisible.value = false;
  emit('close');
};

const iconMap = {
  success: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
  </svg>`,
  error: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>`,
  warning: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>`,
  info: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>`
};

const colorMap = {
  success: 'bg-green-50 border-green-200 text-green-800',
  error: 'bg-red-50 border-red-200 text-red-800',
  warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800'
};

const iconColorMap = {
  success: 'text-green-500',
  error: 'text-red-500',
  warning: 'text-yellow-500',
  info: 'text-blue-500'
};
</script>

<template>
  <Teleport to="body">
    <Transition name="toast">
      <div 
        v-if="isVisible"
        class="fixed top-4 left-1/2 -translate-x-1/2 z-[99999] max-w-md w-full px-4"
      >
        <div 
          class="flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg"
          :class="colorMap[type]"
        >
          <span :class="iconColorMap[type]" v-html="iconMap[type]"></span>
          <p class="flex-1 text-sm font-medium">{{ message }}</p>
          <button 
            @click="close" 
            class="p-1 hover:bg-black/5 rounded transition-colors"
          >
            <svg class="w-4 h-4 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -20px);
}
</style>

