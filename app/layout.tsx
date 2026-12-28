import './style.css'
export const metadata = {
  title: 'People of CMRTC',
  description: 'Explore CMR Technical Campus with the CodeOHolics Community.',
}
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
