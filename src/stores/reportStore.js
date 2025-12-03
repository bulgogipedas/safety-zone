import { reactive, readonly, computed } from 'vue';
import { getReports, postReport, getIntensityInfo } from '../services/dataService.js';

// Reactive state
const state = reactive({
  reports: [],
  filteredReports: [],
  activeFilters: [1, 2, 3, 4, 5], // All intensities active by default
  searchQuery: '',
  selectedReport: null,
  isLoading: false,
  error: null,
  mapCenter: [-6.2088, 106.8456], // Jakarta
  mapZoom: 12
});

// Computed properties
const heatmapData = computed(() => {
  return state.filteredReports.map(report => [
    report.lat,
    report.lng,
    report.intensity / 5 // Normalize intensity to 0-1 range
  ]);
});

const reportCount = computed(() => state.reports.length);

const filteredCount = computed(() => state.filteredReports.length);

// Actions
const loadReports = async () => {
  state.isLoading = true;
  state.error = null;
  
  try {
    const reports = await getReports();
    state.reports = reports;
    applyFilters();
  } catch (err) {
    state.error = 'Failed to load reports. Please try again.';
    console.error('Error loading reports:', err);
  } finally {
    state.isLoading = false;
  }
};

const addReport = async (reportData) => {
  state.isLoading = true;
  state.error = null;
  
  try {
    const newReport = await postReport(reportData);
    state.reports.unshift(newReport);
    applyFilters();
    return newReport;
  } catch (err) {
    state.error = 'Failed to submit report. Please try again.';
    console.error('Error adding report:', err);
    throw err;
  } finally {
    state.isLoading = false;
  }
};

const applyFilters = () => {
  let filtered = [...state.reports];
  
  // Filter by intensity
  if (state.activeFilters.length > 0 && state.activeFilters.length < 5) {
    filtered = filtered.filter(report => state.activeFilters.includes(report.intensity));
  }
  
  // Filter by search query
  if (state.searchQuery.trim()) {
    const query = state.searchQuery.toLowerCase();
    filtered = filtered.filter(report =>
      report.location.toLowerCase().includes(query) ||
      (report.address && report.address.toLowerCase().includes(query)) ||
      report.testimony.toLowerCase().includes(query)
    );
  }
  
  state.filteredReports = filtered;
};

const setActiveFilters = (filters) => {
  state.activeFilters = filters;
  applyFilters();
};

const toggleFilter = (intensity) => {
  const index = state.activeFilters.indexOf(intensity);
  if (index > -1) {
    state.activeFilters.splice(index, 1);
  } else {
    state.activeFilters.push(intensity);
  }
  applyFilters();
};

const setSearchQuery = (query) => {
  state.searchQuery = query;
  applyFilters();
};

const selectReport = (report) => {
  state.selectedReport = report;
  if (report) {
    state.mapCenter = [report.lat, report.lng];
    state.mapZoom = 15;
  }
};

const clearSelection = () => {
  state.selectedReport = null;
};

const setMapView = (center, zoom) => {
  state.mapCenter = center;
  state.mapZoom = zoom;
};

// Export store
export const useReportStore = () => ({
  // State (readonly)
  state: readonly(state),
  
  // Computed
  heatmapData,
  reportCount,
  filteredCount,
  
  // Actions
  loadReports,
  addReport,
  setActiveFilters,
  toggleFilter,
  setSearchQuery,
  selectReport,
  clearSelection,
  setMapView,
  
  // Utils
  getIntensityInfo
});

export default useReportStore;


