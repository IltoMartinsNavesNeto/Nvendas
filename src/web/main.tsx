import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './styles.css'
import { applyStoredTheme } from './theme.ts'

applyStoredTheme()

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento root não encontrado')

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
