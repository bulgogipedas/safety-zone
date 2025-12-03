# SafeZone - Catcalling Hot-Spot Heatmap

An interactive web application to visualize reported catcalling hot-spots as a geographical heatmap overlay. The application features user reporting, location searching, and testimony viewing to help create safer communities.

![Vue.js](https://img.shields.io/badge/Vue.js-3.x-4FC08D?style=flat&logo=vue.js)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.x-38B2AC?style=flat&logo=tailwind-css)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?style=flat&logo=leaflet)

## Features

- 🗺️ **Interactive Heatmap** - Visualize incident density with color-coded risk levels
- 📍 **Click to Report** - Click anywhere on the map to report a new incident
- 🔍 **Search & Filter** - Search by location/testimony and filter by risk level
- 📱 **Fully Responsive** - Mobile-first design with collapsible sidebar
- 🌙 **Dark Theme** - Modern dark UI optimized for extended use
- 🔒 **Anonymous Reporting** - No personal data collection

## Risk Level Scale

| Level | Label | Color | Description |
|-------|-------|-------|-------------|
| 1 | Safe | 🟢 Green | Generally safe area |
| 2 | Low Risk | 🟡 Lime | Occasional minor incidents |
| 3 | Warning | 🟠 Yellow | Be cautious, incidents reported |
| 4 | High Risk | 🟠 Orange | Frequent harassment reported |
| 5 | Extreme | 🔴 Red | Very unsafe, avoid if possible |

## Tech Stack

- **Frontend Framework**: Vue.js 3 (Composition API with `<script setup>`)
- **Styling**: Tailwind CSS 3
- **Mapping**: Leaflet.js with CartoDB Dark Matter tiles
- **Heatmap**: Leaflet.heat plugin
- **Build Tool**: Vite 5

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Navigate to project directory
cd safezone-heatmap

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
npm run preview
```

## Project Structure

```
safezone-heatmap/
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
├── postcss.config.js
└── src/
    ├── main.js
    ├── style.css
    ├── App.vue
    ├── components/
    │   ├── MapComponent.vue      # Leaflet map with heatmap
    │   ├── SidebarComponent.vue  # Search, filters, report list
    │   └── ReportModal.vue       # New report form
    ├── services/
    │   └── dataService.js        # Mock API service
    └── stores/
        └── reportStore.js        # Reactive state management
```

## Usage

1. **View Reports**: The heatmap displays all reported incidents. Warmer colors indicate higher risk areas.

2. **Filter Reports**: Use the risk level buttons in the sidebar to filter visible reports.

3. **Search**: Type in the search bar to find reports by location or testimony content.

4. **Report an Incident**:
   - Click anywhere on the map to set coordinates
   - Or click the "Report Incident" button
   - Fill in the location name, risk level, and description
   - Submit the report

5. **View Details**: Click on any report card in the sidebar to zoom to that location.

## Data Source

Currently uses mock data simulating reports in Jakarta, Indonesia. The application is designed to be easily connected to a real backend API by modifying the `dataService.js` file.

## Customization

### Change Map Center

Edit the initial coordinates in `src/stores/reportStore.js`:

```javascript
mapCenter: [-6.2088, 106.8456], // [latitude, longitude]
mapZoom: 12
```

### Modify Color Scheme

Edit the color palette in `tailwind.config.js` under the `risk` colors section.

## License

MIT License - Feel free to use this project for any purpose.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

**Note**: This application is for educational and awareness purposes. If you experience harassment, please contact local authorities or relevant support organizations.


