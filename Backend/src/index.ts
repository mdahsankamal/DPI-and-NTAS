import express from "express";
import cors from "cors";
import { reverse } from "node:dns/promises";
import { isIP } from "node:net";

import { analyzeCapture } from "./services/capture.js";
import { getPackets, replacePackets } from "./store/packetStore.js";
import { calculateStats } from "./services/stats.js";
import { getConnections } from "./services/connections.js";

const getKnownService = (hostname: string): string | null => {
  const normalizedHostname = hostname.toLowerCase().replace(/\.$/, "");
  const belongsTo = (domains: string[]) =>
    domains.some(
      (domain) =>
        normalizedHostname === domain ||
        normalizedHostname.endsWith(`.${domain}`),
    );

  if (
    belongsTo([
      "google.com",
      "googleapis.com",
      "googleusercontent.com",
      "gstatic.com",
      "1e100.net",
      "dns.google",
    ])
  ) {
    return "Google";
  }

  if (belongsTo(["instagram.com", "cdninstagram.com"])) {
    return "Instagram";
  }

  if (belongsTo(["facebook.com", "fbcdn.net"])) {
    return "Facebook";
  }

  return null;
};

const app = express();
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)
  .map((origin) => {
    return new URL(
      /^https?:\/\//i.test(origin) ? origin : `https://${origin}`,
    ).origin;
  });

app.use(
  cors({
    origin: allowedOrigins,
  }),
);

app.use(express.json());

/*
   API ROUTES
 */

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/packets", (req, res) => {
  res.json(getPackets());
});

app.get("/api/stats", (req, res) => {
  const stats = calculateStats(getPackets());
  res.json(stats);
});

app.get("/api/connections", (req, res) => {
  const connections = getConnections(getPackets());
  res.json(connections);
});

app.get("/api/lookup", async (req, res) => {
  const address = req.query.ip;
  if (typeof address !== "string" || isIP(address) === 0) {
    res.status(400).json({ error: "Enter a valid IPv4 or IPv6 address." });
    return;
  }

  try {
    const [hostname] = await reverse(address);
    res.json({
      ip: address,
      hostname,
      service: getKnownService(hostname),
    });
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;

    if (code === "ENOTFOUND" || code === "ENODATA") {
      res.json({ ip: address, hostname: null, service: null });
      return;
    }

    console.error("Reverse DNS lookup failed:", error);
    res.status(502).json({ error: "The DNS lookup could not be completed." });
  }
});

app.post(
  "/api/pcap",
  express.raw({ type: "application/octet-stream", limit: "50mb" }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body)) {
      res.status(400).json({ error: "Upload a PCAP or PCAPNG file." });
      return;
    }

    try {
      const packets = await analyzeCapture(req.body);
      replacePackets(packets);
      res.json({ packetCount: packets.length });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not read the capture file.";
      res.status(400).json({ error: message });
    }
  },
);

const port = Number(process.env.PORT ?? 5000);

app.listen(port, () => {
  console.log(`DPI API running on http://localhost:${port}`);
});
