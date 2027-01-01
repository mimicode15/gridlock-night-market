import { defineRoom, defineServer } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import cors from "cors";
import { boothIndex, MarketRoom } from "./rooms/MarketRoom.js";

const PORT = Number(process.env.PORT || 2567);

const server = defineServer({
  transport: new WebSocketTransport(),
  rooms: {
    market: defineRoom(MarketRoom),
  },
  express: (app) => {
    app.use(cors());
    app.get("/health", (_req, res) => {
      res.json({ ok: true, game: "GRIDLOCK: NIGHT MARKET" });
    });
    app.get("/booth/:code", (req, res) => {
      const code = String(req.params.code || "").toUpperCase();
      const roomId = boothIndex.get(code);
      if (!roomId) {
        res.status(404).json({ error: "Booth not found" });
        return;
      }
      res.json({ roomId, code });
    });
  },
});

server.listen(PORT).then(() => {
  console.log(`GRIDLOCK: NIGHT MARKET  ·  ws://localhost:${PORT}`);
});
