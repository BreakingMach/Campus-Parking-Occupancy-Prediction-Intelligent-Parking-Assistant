import React from 'react';
import ReactDOM from 'react-dom/client';
import { Scene } from './components/Scene';

function mountShader() {
  const container = document.getElementById('shader-bg-root');
  if (!container) return;
  ReactDOM.createRoot(container).render(
    <React.StrictMode>
      <Scene />
    </React.StrictMode>
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountShader);
} else {
  mountShader();
}
