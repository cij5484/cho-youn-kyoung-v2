import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { InteractionLab } from '../interaction/InteractionLab.tsx'
import { PortraitLight } from './PortraitLight.tsx'

createRoot(document.getElementById('root')!).render(<MemoryRouter initialEntries={['/about/']}><PortraitLight/><InteractionLab/></MemoryRouter>)
