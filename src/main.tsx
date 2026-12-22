import './index.css';

import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { App } from './App';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);
document.documentElement.classList.add('ready');
/* The built page arrives with its HTML already in place. The dev server's does not. */
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
