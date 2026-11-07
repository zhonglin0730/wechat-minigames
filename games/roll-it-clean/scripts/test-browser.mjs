import { spawn } from 'node:child_process';
// 固定端口且禁止静默换端口，避免验收误连另一个项目。
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '5173', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
let output = '';
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`浏览器验收服务器启动超时：${output}`)), 10000);
    server.once('error', error => { clearTimeout(timeout); reject(error); });
    server.once('exit', code => { clearTimeout(timeout); reject(new Error(`浏览器验收服务器退出 ${code}：${output}`)); });
    server.stderr.on('data', data => { output += data; });
    server.stdout.on('data', data => {
      output += data;
      if (output.includes('http://127.0.0.1:5173/')) { clearTimeout(timeout); resolve(); }
    });
  });
  process.env.PAPER_URL='http://127.0.0.1:5173';
  await import('./verify-mainline-browser.mjs');
  if(!process.env.MAINLINE_QUICK)await import('./verify-pages-browser.mjs');
} finally {
  server.kill();
}
