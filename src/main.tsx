import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { registerServiceWorker } from './registerServiceWorker';
import { AuthProvider } from './context/AuthContext';
import { AuthGate } from './components/AuthGate';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  </React.StrictMode>
);

registerServiceWorker();

