/**
 * SoulMate AI — server entry point.
 * The express app lives in app.js so tests can import it without binding a port.
 */
require('dotenv').config();

const os = require('os');
const app = require('./app');
const db = require('./db');
const llm = require('./services/llm');

const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || '0.0.0.0';

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) return net.address;
    }
  }
  return null;
}

const server = app.listen(PORT, HOST, () => {
  const lanIp = getLanIp();
  console.log('');
  console.log('  SoulMate AI');
  console.log('  ────────────────────────────────────────');
  console.log(`  Web App    http://localhost:${PORT}`);
  if (lanIp) console.log(`  Mobile App http://${lanIp}:${PORT}`);
  console.log(`  API        http://localhost:${PORT}/api/health`);
  console.log(`  AI Engine  ${llm.enabled() ? `Google Gemini (${llm.MODEL})` : 'built-in rule engine (set GEMINI_API_KEY to enable Gemini)'}`);
  console.log('');
  console.log('  Demo logins');
  console.log('    user         9000000002 / demo123');
  console.log('    psychiatrist 9000000001 / demo123');
  console.log('    admin        9000000000 / demo123');
  console.log('');
});

// graceful shutdown so the JSON store is flushed
['SIGINT', 'SIGTERM'].forEach((sig) => {
  process.on(sig, () => {
    console.log('\nShutting down…');
    db.flushSync();
    server.close(() => process.exit(0));
  });
});

module.exports = app;
