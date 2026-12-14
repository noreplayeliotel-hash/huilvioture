import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;
const RETRY_AFTER_MS = 30000; // après un échec, on ne réessaie pas avant 30 s (pages rapides même si la base est hors ligne)

let cached = global._mongoose;
if (!cached) cached = global._mongoose = { conn: null, promise: null, failedAt: 0, lastError: null };

export async function connectDB() {
  if (!MONGODB_URI) throw new Error("MONGODB_URI manquant dans .env.local");
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;
  if (cached.failedAt && Date.now() - cached.failedAt < RETRY_AFTER_MS) {
    throw new Error("Base de données injoignable : " + (cached.lastError || "vérifiez MONGODB_URI et l'accès au serveur"));
  }
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, { bufferCommands: false, serverSelectionTimeoutMS: 8000 })
      .then((m) => m);
  }
  try {
    cached.conn = await cached.promise;
    cached.failedAt = 0;
  } catch (e) {
    cached.promise = null;
    cached.failedAt = Date.now();
    cached.lastError = e.message;
    console.error(`[MongoDB] Connexion impossible (${e.message}). Nouvel essai dans 30 s.`);
    throw e;
  }
  return cached.conn;
}
