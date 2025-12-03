// Mock data service for simulating API calls
// This will be replaced with actual backend integration later

// Mock report data - Jakarta, Indonesia area
const mockReports = [
  {
    id: 1,
    lat: -6.2088,
    lng: 106.8456,
    intensity: 5,
    location: "Sudirman Central Business District",
    testimony: "Multiple incidents of verbal harassment near office buildings during evening rush hour. Groups gathering near the pedestrian bridge.",
    date: "2024-11-28",
    time: "18:30"
  },
  {
    id: 2,
    lat: -6.1751,
    lng: 106.8650,
    intensity: 4,
    location: "Mangga Dua Market Area",
    testimony: "Catcalling from motorcycle riders while walking to the bus stop. Happens frequently in the afternoon.",
    date: "2024-11-27",
    time: "15:45"
  },
  {
    id: 3,
    lat: -6.2297,
    lng: 106.8295,
    intensity: 5,
    location: "Tanah Abang Station",
    testimony: "Very uncomfortable experience near the station entrance. Multiple men making inappropriate comments.",
    date: "2024-11-26",
    time: "08:15"
  },
  {
    id: 4,
    lat: -6.1944,
    lng: 106.8229,
    intensity: 3,
    location: "Thamrin Boulevard",
    testimony: "Occasional whistling from street vendors. Generally safe during daytime but avoid at night.",
    date: "2024-11-25",
    time: "12:00"
  },
  {
    id: 5,
    lat: -6.2615,
    lng: 106.8106,
    intensity: 4,
    location: "Blok M Plaza",
    testimony: "Unwanted attention and comments from groups near the underpass. Better to use main roads.",
    date: "2024-11-24",
    time: "19:00"
  },
  {
    id: 6,
    lat: -6.1862,
    lng: 106.8936,
    intensity: 2,
    location: "Kelapa Gading Mall",
    testimony: "Minor incident in parking area. Security presence is generally good.",
    date: "2024-11-23",
    time: "20:30"
  },
  {
    id: 7,
    lat: -6.2382,
    lng: 106.8524,
    intensity: 5,
    location: "Kuningan Underpass",
    testimony: "Extremely unsafe area at night. Multiple reports of harassment and following. Avoid if possible.",
    date: "2024-11-22",
    time: "21:00"
  },
  {
    id: 8,
    lat: -6.1684,
    lng: 106.7894,
    intensity: 3,
    location: "Central Park Mall",
    testimony: "Some catcalling near the entrance during weekends. Area is crowded but incidents still occur.",
    date: "2024-11-21",
    time: "16:00"
  },
  {
    id: 9,
    lat: -6.2186,
    lng: 106.8023,
    intensity: 4,
    location: "Senayan Area",
    testimony: "Harassment from ojek drivers while waiting for transport. Multiple verbal comments.",
    date: "2024-11-20",
    time: "17:30"
  },
  {
    id: 10,
    lat: -6.2503,
    lng: 106.8671,
    intensity: 2,
    location: "Pancoran Intersection",
    testimony: "Occasional honking and comments from passing vehicles. Generally manageable.",
    date: "2024-11-19",
    time: "14:00"
  },
  {
    id: 11,
    lat: -6.1496,
    lng: 106.8755,
    intensity: 4,
    location: "Sunter Paradise",
    testimony: "Groups of men gathering near convenience stores making unwanted comments. Avoid after dark.",
    date: "2024-11-18",
    time: "19:45"
  },
  {
    id: 12,
    lat: -6.2025,
    lng: 106.7815,
    intensity: 3,
    location: "Slipi Jaya",
    testimony: "Some incidents near the traditional market. Better to go in groups.",
    date: "2024-11-17",
    time: "10:30"
  },
  {
    id: 13,
    lat: -6.2744,
    lng: 106.8362,
    intensity: 5,
    location: "Mampang Prapatan",
    testimony: "Very high risk area, especially near small alleys. Multiple harassment incidents reported daily.",
    date: "2024-11-16",
    time: "22:00"
  },
  {
    id: 14,
    lat: -6.1358,
    lng: 106.8133,
    intensity: 2,
    location: "PIK Avenue",
    testimony: "Relatively safe area. One minor incident in the parking structure.",
    date: "2024-11-15",
    time: "13:00"
  },
  {
    id: 15,
    lat: -6.2241,
    lng: 106.8635,
    intensity: 4,
    location: "Rasuna Said Street",
    testimony: "Harassment from construction workers during lunch breaks. Very uncomfortable situation.",
    date: "2024-11-14",
    time: "12:30"
  }
];

// Simulate network delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Get all reports
export const getReports = async () => {
  await delay(300); // Simulate API latency
  return [...mockReports];
};

// Get report by ID
export const getReportById = async (id) => {
  await delay(200);
  return mockReports.find(report => report.id === id) || null;
};

// Add new report
export const postReport = async (reportData) => {
  await delay(500); // Simulate API latency
  
  const newReport = {
    id: Date.now(),
    ...reportData,
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5)
  };
  
  // In a real app, this would send to the backend
  mockReports.unshift(newReport);
  
  return newReport;
};

// Get reports filtered by intensity
export const getReportsByIntensity = async (intensities) => {
  await delay(200);
  return mockReports.filter(report => intensities.includes(report.intensity));
};

// Search reports by location
export const searchReports = async (query) => {
  await delay(200);
  const lowerQuery = query.toLowerCase();
  return mockReports.filter(report => 
    report.location.toLowerCase().includes(lowerQuery) ||
    report.testimony.toLowerCase().includes(lowerQuery)
  );
};

// Get intensity label and color info
export const getIntensityInfo = (intensity) => {
  const intensityMap = {
    1: { label: 'Safe', color: 'safe', description: 'Generally safe area' },
    2: { label: 'Low Risk', color: 'low', description: 'Occasional minor incidents' },
    3: { label: 'Warning', color: 'warning', description: 'Be cautious, incidents reported' },
    4: { label: 'High Risk', color: 'high', description: 'Frequent harassment reported' },
    5: { label: 'Extreme', color: 'extreme', description: 'Very unsafe, avoid if possible' }
  };
  return intensityMap[intensity] || intensityMap[1];
};

export default {
  getReports,
  getReportById,
  postReport,
  getReportsByIntensity,
  searchReports,
  getIntensityInfo
};


