import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { startBackground } from './app/background';
import { startRouter } from './app/router';
import '@fontsource-variable/manrope';
import '@fontsource-variable/unbounded';
import '@fontsource-variable/jetbrains-mono';
import './styles/tokens.css';
import './styles/global.css';

// URL’dagi ekranni birinchi renderdan oldin tiklaymiz (yangilanganda bosh menyu «lip» etib ko‘rinmasin)
startRouter();
startBackground();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
