import React from 'react';
import { AppProvider, useApp } from './store/AppContext';
import { AppShell } from './app/AppShell';
import { OverviewPage } from './features/overview/OverviewPage';
import { MapPage } from './features/map/MapPage';
import { CamerasPage } from './features/cameras/CamerasPage';
import { IntelPage } from './features/intel/IntelPage';
import { ReconPage } from './features/recon/ReconPage';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';
import { SettingsPage } from './features/settings/SettingsPage';

function RouteOutlet() {
  const { route } = useApp();

  switch (route) {
    case '/map':
      return <MapPage />;
    case '/cameras':
      return <CamerasPage />;
    case '/intel':
      return <IntelPage />;
    case '/recon':
      return <ReconPage />;
    case '/analytics':
      return <AnalyticsPage />;
    case '/settings':
      return <SettingsPage />;
    case '/':
    default:
      return <OverviewPage />;
  }
}

export function App() {
  return (
    <AppProvider>
      <AppShell>
        <RouteOutlet />
      </AppShell>
    </AppProvider>
  );
}

export default App;
