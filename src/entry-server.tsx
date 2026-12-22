/** Used once, at build time: scripts/prerender.mjs puts this HTML into dist/index.html. */
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';

import { App } from './App';

export { site } from './config/site';

export const render = () =>
  renderToString(
    <StrictMode>
      <App />
    </StrictMode>
  );
