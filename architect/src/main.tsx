import { createRoot } from 'react-dom/client'
import '@fontsource/old-standard-tt/400.css'
import '@fontsource/old-standard-tt/700.css'
import '@fontsource/old-standard-tt/400-italic.css'
import '@fontsource/b612-mono/400.css'
import '@fontsource/federo/400.css'
import './styles.css'
import { App } from './App'
createRoot(document.getElementById('root')!).render(<App />)
