const http = require('http');
const { Server } = require('socket.io');

const { createApp, initDb, PORT } = require('./app');
const { CLIENT_ORIGIN } = require('./utils/config');
const { attachSocket } = require('./socket/socket');

async function main() {
  await initDb();

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: CLIENT_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: false,
    },
  });

  attachSocket(io);

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

main().catch((e) => {
  console.error('Failed to start server:', e);
  process.exit(1);
});

