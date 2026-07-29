import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Routing is handled by the app's own hash router (src/router.js) so deep-links
// and refreshes work on GitHub Pages under a subpath — no BrowserRouter here.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
