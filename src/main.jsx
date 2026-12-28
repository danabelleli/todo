import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import App from './App.jsx'
import { startSync } from './features/chromeSync'
import { broadcastDataReplaced } from './features/linkSync'

function render() {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// another Alba tab on this computer saved something
window.addEventListener('storage', broadcastDataReplaced)

const firstSync = startSync()
if (firstSync) firstSync.then(render)
else render()
