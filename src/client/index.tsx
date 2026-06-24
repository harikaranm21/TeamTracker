/**
 * Client entry point — mounts the React app with Radix Themes.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Theme } from '@radix-ui/themes';
import '@radix-ui/themes/styles.css';
import App from './App';

const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');

const root = createRoot(container);
root.render(
  <Theme appearance="light" accentColor="violet" radius="medium" scaling="95%">
    <App />
  </Theme>
);
