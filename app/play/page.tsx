import Play from '../../src/game/Play'
export const metadata = { title: 'Play | People of CMRTC' }
/** Two thumbs on the screen would otherwise zoom the page and push the buttons off its edge. */
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: 'cover' }
export default function Page() {
  return <Play />
}
