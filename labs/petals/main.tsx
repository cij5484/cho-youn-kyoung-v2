import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { InteractionLab } from '../interaction/InteractionLab.tsx'
import { Petals } from './Petals.tsx'

createRoot(document.getElementById('root')!).render(<MemoryRouter><Petals/><InteractionLab/></MemoryRouter>)
