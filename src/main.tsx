import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/noto-sans-malayalam/400.css'
import '@fontsource/noto-sans-malayalam/600.css'
import '@fontsource/noto-sans-malayalam/700.css'
import '@fontsource/baloo-chettan-2/700.css'
import '@fontsource/baloo-chettan-2/800.css'
import './index.css'
import CallSheetApp from './CallSheetApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CallSheetApp />
  </StrictMode>,
)
