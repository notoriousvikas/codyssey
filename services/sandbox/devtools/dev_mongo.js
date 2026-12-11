// Starts a REAL mongod (downloaded by mongodb-memory-server) on 27018 for local development.
// Data lives in ./.mongo-data so lab state survives restarts. Not for production use.
const { MongoMemoryServer } = require("mongodb-memory-server");
const fs = require("fs");
const path = require("path");
(async () => {
  const dbPath = path.join(__dirname, ".mongo-data");
  fs.mkdirSync(dbPath, { recursive: true });
  const m = await MongoMemoryServer.create({ instance: { port: 27018, dbPath, storageEngine: "wiredTiger" } });
  console.log("LAB MONGO READY " + m.getUri());
  process.on("SIGINT", async () => { await m.stop(); process.exit(0); });
})();
