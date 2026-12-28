import { createRoot } from 'react-dom/client'
import Game from './Game'
import { practiceNews, practiceSocial } from './practiceSocial'
import { practice } from './practice'

// Hosts that block fetching blob: addresses would lose the character textures, so load them as plain images
Object.assign(window, { createImageBitmap: undefined })

/** Entry for the single-page practice build made by `npm run build:play`. */
createRoot(document.getElementById('root')!).render(<Game base="./" practice backend={practice()} news={practiceNews} social={practiceSocial} onGame={(g) => Object.assign(window, { campus: g })} />)
