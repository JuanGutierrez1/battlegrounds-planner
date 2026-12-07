import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nProvider } from '../i18n'
import '../index.css'
import { Markers } from './Markers'
import { OverlayApp } from './OverlayApp'
import './overlay.css'

// La misma página sirve para las dos ventanas de Electron: el panel y las marcas sobre la tienda.
const isMarkers = new URLSearchParams(location.search).get('view') === 'markers'
if (isMarkers) document.body.classList.add('markers-body')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>{isMarkers ? <Markers /> : <OverlayApp />}</I18nProvider>
  </StrictMode>,
)
