const http = require('http');
const fs = require('fs');
const path = require('path');

const output = 'C:/Users/OMEN/Documents/Codex/2026-12-07/ne/outputs';
const allowed = new Set(['perfil-guardado.jpg', 'reportes-lista.jpg', 'persistencia-reapertura.jpg']);

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const name = req.url.slice(1);
  if (req.method !== 'POST' || !allowed.has(name)) { res.writeHead(404); return res.end(); }
  const chunks = [];
  req.on('data', chunk => chunks.push(chunk));
  req.on('end', () => {
    fs.writeFileSync(path.join(output, name), Buffer.concat(chunks));
    res.writeHead(201, { 'Content-Type': 'text/plain' });
    res.end('saved');
  });
}).listen(8134, '0.0.0.0', () => console.log('Screenshot receiver ready'));
