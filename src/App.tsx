import { Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { db } from '@/services/storage/db';
import { useSettingsStore } from '@/stores';
import HomePage from '@/components/pages/HomePage';
import ScanPage from '@/components/pages/ScanPage';
import ReviewPage from '@/components/pages/ReviewPage';
import HistoryPage from '@/components/pages/HistoryPage';
import SettingsPage from '@/components/pages/SettingsPage';
import Layout from '@/components/layout/Layout';

export default function App() {
  const { setSettings, setDestinations, setLoading } = useSettingsStore();

  useEffect(() => {
    async function loadData() {
      try {
        const settings = await db.getSettings();
        const destinations = await db.getDestinations();
        setSettings(settings);
        setDestinations(destinations);
      } catch (error) {
        console.error('Failed to load settings:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [setSettings, setDestinations, setLoading]);

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="scan" element={<ScanPage />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
