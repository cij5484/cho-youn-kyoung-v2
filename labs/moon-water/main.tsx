import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { InteractionLab } from '../interaction/InteractionLab.tsx'
import { MoonWater } from './MoonWater.tsx'

createRoot(document.getElementById('root')!).render(<MemoryRouter initialEntries={['/contact/']}><MoonWater/><InteractionLab/></MemoryRouter>)
