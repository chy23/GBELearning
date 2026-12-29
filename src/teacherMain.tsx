import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TeacherPortalApp } from '@app/TeacherPortalApp';
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TeacherPortalApp />
  </StrictMode>,
);
