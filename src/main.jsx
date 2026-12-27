import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/schibsted-grotesk'
import App from './App.jsx'
import { applySavedTheme } from './hooks/useTheme'
import './index.css'

applySavedTheme()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
