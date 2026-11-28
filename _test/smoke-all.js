const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (err, body) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(body);
  });
});

const pages = fs.readdirSync(root)
  .filter(dir => /^\d+-/.test(dir) && fs.existsSync(path.join(root, dir, 'index.html')))
  .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

const runSmoke = url => new Promise(resolve => {
  spawn(process.execPath, [path.join(__dirname, 'smoke.js'), url], { stdio: 'inherit' })
    .on('exit', code => resolve(code === 0));
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const failed = [];
  for (const dir of pages) {
    if (!(await runSmoke(`${base}/${dir}/index.html`))) failed.push(dir);
  }
  server.close();

  console.log(`${pages.length - failed.length}/${pages.length} pages passed`);
  if (failed.length) {
    console.log(`Failed:\n  ${failed.join('\n  ')}`);
    process.exit(1);
  }
});
