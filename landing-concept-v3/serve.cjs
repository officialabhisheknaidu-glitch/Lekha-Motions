// Optional, loopback-only static preview with byte ranges for video scrubbing.
const fs = require('node:fs'),
  http = require('node:http'),
  path = require('node:path')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
}
const port = Number(process.argv[2] || 4174)
http
  .createServer((req, res) => {
    const file = req.url === '/' ? 'index.html' : req.url.slice(1)
    const mime = types[path.extname(file)]
    const fail = (status) => {
      res.writeHead(status)
      res.end()
    }
    if (!mime || !/^(index\.html|(styles|scripts|assets)\/[a-z0-9.-]+)$/i.test(file)) return fail(404)
    const full = path.join(__dirname, file)
    fs.stat(full, (err, info) => {
      if (err || !info.isFile()) return fail(404)
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
      const start = range ? +range[1] : 0,
        end = range?.[2] ? Math.min(+range[2], info.size - 1) : info.size - 1
      if (start > end) return fail(416)
      const headers = {
        'Content-Type': mime,
        'Content-Length': end - start + 1,
        'Accept-Ranges': 'bytes',
        'X-Robots-Tag': 'noindex, nofollow',
      }
      if (range) headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + info.size
      res.writeHead(range ? 206 : 200, headers)
      if (req.method === 'HEAD') return res.end()
      const stream = fs.createReadStream(full, { start, end })
      res.on('close', () => stream.destroy())
      stream.on('error', () => res.destroy()).pipe(res)
    })
  })
  .listen(port, '127.0.0.1', () => console.log('Preview at http://127.0.0.1:' + port + '/'))
