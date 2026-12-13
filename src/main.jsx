import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { DadosProvider } from './context/DadosContext.jsx';
import './style.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <DadosProvider>
          <App />
        </DadosProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
