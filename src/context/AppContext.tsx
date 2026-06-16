import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Colors } from '../constants/theme';

export type ActiveTab = 'dashboard' | 'films' | 'admin';

interface NotificationState {
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextType {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  selectedFilmId: string | null;
  setSelectedFilmId: (id: string | null) => void;
  notification: NotificationState | null;
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void;
  clearNotification: () => void;
  theme: typeof Colors;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTabState] = useState<ActiveTab>('dashboard');
  const [selectedFilmId, setSelectedFilmIdState] = useState<string | null>(null);
  const [notification, setNotification] = useState<NotificationState | null>(null);

  // When selectedFilmId is set, we also change tabs if needed or track sub-navigation State
  const setSelectedFilmId = useCallback((id: string | null) => {
    setSelectedFilmIdState(id);
  }, []);

  const setActiveTab = useCallback((tab: ActiveTab) => {
    // If a tab is clicked, close the seat booking sub-view naturally
    setSelectedFilmIdState(null);
    setActiveTabState(tab);
  }, [setSelectedFilmId]);

  const showNotification = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotification({ message, type });
    // Auto-dismiss in 3.5 seconds
    const timer = setTimeout(() => {
      setNotification(prev => prev && prev.message === message ? null : prev);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  const clearNotification = useCallback(() => {
    setNotification(null);
  }, []);

  return (
    <AppContext.Provider value={{
      activeTab,
      setActiveTab,
      selectedFilmId,
      setSelectedFilmId,
      notification,
      showNotification,
      clearNotification,
      theme: Colors
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
