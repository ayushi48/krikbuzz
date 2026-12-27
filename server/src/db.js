import { MongoClient } from 'mongodb';
import { config } from './config.js';

let client;
export let db;
export const col = (name) => db.collection(name);

export async function connectDb() {
  client = new MongoClient(config.mongoUrl, { maxPoolSize: 20, serverSelectionTimeoutMS: 10000 });
  await client.connect();
  db = client.db(config.mongoDb);
  await Promise.all([
    col('users').createIndex({ email: 1 }, { unique: true }),
    // One ball per sequence number. Two servers can never both save ball #57.
    col('balls').createIndex({ matchId: 1, seq: 1 }, { unique: true }),
    // One prediction per fan per over. The database itself refuses a second one.
    col('predictions').createIndex(
      { matchId: 1, loop: 1, innings: 1, over: 1, userId: 1 }, { unique: true }),
    col('chat').createIndex({ matchId: 1, at: -1 }),
    col('users').createIndex({ seenAt: 1 }, { sparse: true }),
    col('summaries').createIndex({ matchId: 1, loop: 1, innings: 1 }, { unique: true }),
  ]);
}

export const closeDb = () => client?.close();
export const isDuplicate = (e) => e?.code === 11000;
