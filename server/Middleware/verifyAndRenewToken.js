import cron from "node-cron";
import WidgetClient from "../models/WidgetClient.js";
import { generateToken } from "../utils/token.js";
import bcrypt from "bcrypt";

cron.schedule("0 0 * * *", async () => {
  const now = new Date();
  const oneDayLater = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const expiringClients = await WidgetClient.find({
    expiresAt: { $lte: oneDayLater },
  });

  for (const client of expiringClients) {
    const newToken = generateToken();
    const hashedToken = await bcrypt.hash(newToken, 10);

    client.hashedToken = hashedToken;
    client.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await client.save();
  }
});
