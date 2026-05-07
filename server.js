const http = require('http');
const fs   = require('fs');
const path = require('path');

// Load .env.local into process.env
const envPath = path.join(__dirname, '.env.local');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const [k, ...rest] = line.trim().split('=');
    if (k && rest.length) process.env[k] = rest.join('=');
  });
}

const roadmapHandler = require('./api/roadmap');

const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json' };

// Wrap raw Node res so it matches the Vercel handler interface
function wrapRes(raw) {
  let statusCode = 200;
  const r = {
    _headers: {},
    setHeader(k, v)     { raw.setHeader(k, v); return r; },
    status(code)        { statusCode = code; return r; },
    end(body)           { raw.writeHead(statusCode); raw.end(body || ''); },
    json(data)          { raw.setHeader('Content-Type', 'application/json'); raw.writeHead(statusCode); raw.end(JSON.stringify(data)); }
  };
  return r;
}

const server = http.createServer((req, rawRes) => {
  const res = wrapRes(rawRes);

  if (req.url === '/api/roadmap') {
    // Parse body for PATCH
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try { req.body = body ? JSON.parse(body) : {}; } catch { req.body = {}; }
      roadmapHandler(req, res).catch(err => {
        console.error(err);
        res.status(500).json({ error: err.message });
      });
    });
    return;
  }

  // Static files
  let filePath = req.url === '/' ? '/ai-builder-dashboard.html' : decodeURIComponent(req.url.split('?')[0]);
  const fullPath = path.join(__dirname, filePath);
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    const mime = MIME[path.extname(fullPath)] || 'text/plain';
    rawRes.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(fullPath).pipe(rawRes);
  } else {
    rawRes.writeHead(404);
    rawRes.end('Not found');
  }
});

const PORT = 3000;
server.listen(PORT, () => console.log(`Dev server: http://localhost:${PORT}`));
