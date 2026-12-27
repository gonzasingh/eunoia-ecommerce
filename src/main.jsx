import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/jost';
import '@fontsource-variable/cormorant-garamond';
import App from './App.jsx';
import './styles/base.css';
import './styles/vidrio.css';
import './styles/navbar.css';
import './styles/banner.css';
import './styles/pasos.css';
import './styles/tienda.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
