import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/globals.css';
import { QUERY_KEYS } from '@/constants';
import { setSessionExpiredHandler } from '@/lib/axios';
import { queryClient } from '@/lib/queryClient';
import App from './App.tsx';

// When the refresh token is gone or reused, drop the session. ProtectedRoute then
// sends the user to sign in and back to the same page (SC-01).
setSessionExpiredHandler(() => queryClient.setQueryData(QUERY_KEYS.SESSION, null));

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>
);
