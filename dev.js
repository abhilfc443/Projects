// Local preview uses the same bundled assets as the hosted Worker.
// The private workspace endpoint requires a trusted host and is disabled here.
import { createServer } from 'node:http'
import worker from './dist/server/index.js'
function flag(key, fallback) {
  const i = process.argv.indexOf(key)
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
const port = Number(flag('--port', process.env.PORT || 4173))
const host = flag('--host', process.env.HOST || '127.0.0.1')
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/api/workspace') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end('{}')
      return
    }
    const response = await worker.fetch(new Request(url), {})
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  } catch {
    res.writeHead(400)
    res.end('Bad request')
  }
}).listen(port, host, () => console.log('RoleLens http://' + host + ':' + port))
