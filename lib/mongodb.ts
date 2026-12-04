import mongoose from 'mongoose';

type MongooseCache = { connection: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

declare global {
  // Keep one connection across Next.js development reloads and serverless invocations.
  var mongooseCache: MongooseCache | undefined;
}

const cache = global.mongooseCache ?? { connection: null, promise: null };
global.mongooseCache = cache;

export async function connectMongoDB() {
  if (cache.connection) return cache.connection;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not configured.');
  if (!cache.promise) cache.promise = mongoose.connect(uri, {
    bufferCommands: false,
    // Fail quickly when Atlas is unreachable instead of holding a page or
    // analytics request open for Mongoose's 30 second default.
    serverSelectionTimeoutMS: 8_000,
    connectTimeoutMS: 8_000,
    socketTimeoutMS: 20_000,
    maxPoolSize: 10,
  });
  try {
    cache.connection = await cache.promise;
    return cache.connection;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
}
