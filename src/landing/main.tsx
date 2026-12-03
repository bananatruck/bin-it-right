import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../fonts'
import '../index.css'
import './landing.css'
import { Landing } from './Landing'
import { registerServiceWorker } from '../lib/registerServiceWorker'

const root = document.getElementById('root')
if (root === null) throw new Error('Missing #root element')

// The landing page is in English. It needs no locale provider: the result components fall back to
// English, and the one Spanish example sets its own language.
createRoot(root).render(
  <StrictMode>
    <Landing />
  </StrictMode>,
)

registerServiceWorker()
