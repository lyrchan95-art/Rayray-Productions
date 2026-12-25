import { MotionConfig } from 'framer-motion'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/figtree'
import '@fontsource-variable/grandstander'
import '@fontsource/gochi-hand'
import App from './App'
import { color } from './design/tokens'
import './index.css'

for (const [k, v] of Object.entries(color)) document.documentElement.style.setProperty(`--t-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`, v)
createRoot(document.getElementById('root')!).render(<MotionConfig reducedMotion="user"><App /></MotionConfig>)
