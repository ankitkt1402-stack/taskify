import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import './tailwind.css'
import './index.css'
import App from './App.jsx'
import { applyTheme, getInitialTheme } from './lib/theme.js'

applyTheme(getInitialTheme())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
