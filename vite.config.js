import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The address decides which of the two versions loads. Telling the browser right in the HTML
// spares it from finding out only after the shared code has arrived.
const preloadVersion = () => ({
  name: 'preload-version',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      const files = Object.values(bundle)
      const entryOf = (name) => files.find((file) => file.type === 'chunk' && file.name === name)
      const linksOf = (name) => {
        const chunk = entryOf(name)
        return [
          { rel: 'modulepreload', href: `/${chunk.fileName}` },
          ...[...chunk.viteMetadata.importedCss].map((href) => ({ rel: 'preload', as: 'style', href: `/${href}` })),
        ]
      }
      const font = files.find(({ fileName }) => /mona-sans-latin-wdth-normal.*woff2$/.test(fileName))
      const web = [...linksOf('WebVersion'), { rel: 'preload', as: 'font', type: 'font/woff2', crossOrigin: '', href: `/${font.fileName}` }]
      const script = `(/[?&]view=(web|text)/.test(location.search)?${JSON.stringify(web)}:${JSON.stringify(linksOf('RoomExperience'))}).forEach(function(l){document.head.appendChild(Object.assign(document.createElement("link"),l))})`
      return html.replace('</title>', `</title>\n    <script>${script}</script>`)
    },
  },
})

export default defineConfig({
  plugins: [react(), preloadVersion()],
})
