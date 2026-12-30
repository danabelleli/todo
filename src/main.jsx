import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import App from './App.jsx'
import { startSync } from './features/chromeSync'
import { broadcastDataReplaced } from './features/linkSync'
import { clearOldWeeks } from './features/scheduleUtils'

function render() {
  clearOldWeeks()
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// another Alba tab on this computer saved something
window.addEventListener('storage', broadcastDataReplaced)

// Load the fonts before drawing: notes size themselves to their text, so
// measuring with a stand-in font would cut some of them off.
const fonts = Promise.all(
  ['"Work Sans"', '"Newsreader"'].map((name) => document.fonts.load(`16px ${name}`))
).catch(() => {})
const oneSecond = new Promise((done) => setTimeout(done, 1000))

Promise.all([startSync(), Promise.race([fonts, oneSecond])]).then(render)
