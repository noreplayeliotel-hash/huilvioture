import { connectDB } from "./db";
import { getSettings as dbSettings } from "@/models";

export const DEFAULT_SETTINGS = {
  companyName: "LubriPlus", slogan: "Lubrifiants & huiles moteur de qualité", phone: "+216 70 000 000", email: "contact@lubriplus.tn",
  address: "Zone industrielle, Tunis", currency: "DT", taxRate: 19, deliveryFee: 7, freeDeliveryFrom: 150, openingHours: "Lun - Sam : 8h00 - 18h00", addressAr: "المنطقة الصناعية، تونس", openingHoursAr: "من الإثنين إلى السبت: 8:00 - 18:00",
};

export async function loadSettings() {
  try {
    await connectDB();
    const s = await dbSettings();
    return JSON.parse(JSON.stringify({ ...DEFAULT_SETTINGS, ...s }));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Sérialise des documents Mongo pour les composants client */
export const plain = (x) => JSON.parse(JSON.stringify(x));
