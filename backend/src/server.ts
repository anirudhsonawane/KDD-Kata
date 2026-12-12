import "dotenv/config";
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT ?? 8000);

const app = createApp();

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Ticketly API running at http://127.0.0.1:${PORT}`);
});
