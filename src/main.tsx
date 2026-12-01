import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './ds';
import './showcase/showcase.css';
import { App } from './showcase/App';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
