// תצוגה במחשב של האתר שנבנה: node serve.mjs, ואז http://localhost:8790
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root = path.join(import.meta.dirname, 'dist'), types = {html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', woff: 'font/woff', xml: 'text/xml'}
http.createServer((request, response) => {
  let file = path.join(root, decodeURIComponent(new URL(request.url, 'http://x').pathname)), code = 200
  if (file.endsWith(path.sep)) file += 'index.html'
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { file = path.join(root, '404.html'); code = 404 }
  response.writeHead(code, {'content-type': types[file.split('.').pop()] ?? 'application/octet-stream'}).end(fs.readFileSync(file))
}).listen(8790, '127.0.0.1')
