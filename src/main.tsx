import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/auth-gate.css'
import './styles/auth-screen.css'
import './styles/app-polish.css'
import './styles/pref-surfaces.css'
import './styles/shell-desktop-fexo.css'
import './styles/web-mobile-polish.css'
import './styles/web-desktop-polish.css'
import './styles/web-dark-crystal.css'
import './styles/web-responsive.css'
import './styles/web-mobile-m3-shell.css'
import './styles/mobile-admin.css'
import './styles/mobile-native.css'
import './styles/android-ui-polish.css'
import App from './App.tsx'
import { initDevNativeAuthFromUrl } from './lib/auth-layout'
import { initNativeShell } from './lib/native-shell'

initDevNativeAuthFromUrl()
void initNativeShell()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
