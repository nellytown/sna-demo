// server.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config(); // Load API keys from .env

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Express add to make this load locally
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files from the "public" folder
app.use(express.static(path.join(__dirname, "public")));

// ----------------------------
// 1) Event API (POST) - Acme
// ----------------------------
app.post("/event", async (req, res) => {
  const eventData = req.body;

  if (!eventData || !eventData.amperity_id) {
    return res.status(400).json({ error: "Missing event data or amperity_id" });
  }

  try {
    const apiUrl = "https://acme.amperity.com/stream/v0/data/is-2mhqnKCBt";

    const upstream = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Amperity-Tenant": "acme2",
        "Authorization": `Bearer ${process.env.ACME_API_KEY_STREAM}`
      },
      body: JSON.stringify(eventData),
    });

    if (upstream.ok) {
      console.log(`✅ [ACME EVENT] Sent successfully for ${eventData.amperity_id}`);
      res.json({ success: true });
    } else {
      const text = await upstream.text();
      console.log(`❌ [ACME EVENT] Failed: ${text}`);
      res.status(upstream.status).json({ success: false, error: text || "Unknown upstream error" });
    }
  } catch (err) {
    console.error("Event API error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------
// 2) Profile API (GET) - Acme
// ----------------------------
app.get("/profile", async (req, res) => {
  const { ampID } = req.query;
  if (!ampID) {
    return res.status(400).json({ error: "Missing ampID query parameter" });
  }

  try {
    const apiUrl = `https://acme.amperity.com/prof/profiles/apc-mVo4M7kc/${encodeURIComponent(ampID)}`;

    const upstream = await fetch(apiUrl, {
      headers: {
        "Accept": "application/json",
        "X-Amperity-Tenant": "acme2",
        "Authorization": `Bearer ${process.env.ACME_PROFILE_API_KEY}`
      }
    });

    if (!upstream.ok) {
      const text = await upstream.text();
      return res.status(upstream.status).json({ error: "Upstream Profile API error", status: upstream.status, details: text });
    }

    const data = await upstream.json();
    res.json(data);
  } catch (err) {
    console.error("Profile API error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------
// 3) Segments API (GET) - Acme
// ----------------------------
app.get("/segments", async (req, res) => {
  const { ampID } = req.query;
  if (!ampID) {
    return res.status(400).json({ error: "Missing ampID query parameter" });
  }

  try {
    const apiUrl = `https://acme.amperity.com/prof/profiles/apc-mVo4M7kc/${encodeURIComponent(ampID)}/segments`;

    const upstream = await fetch(apiUrl, {
      headers: {
        "Accept": "application/json",
        "X-Amperity-Tenant": "acme2",
        "Authorization": `Bearer ${process.env.ACME_PROFILE_API_KEY}`
      }
    });

    if (!upstream.ok) {
      const text = await upstream.text();
      return res.status(upstream.status).json({ error: "Upstream Segments API error", status: upstream.status, details: text });
    }

    const data = await upstream.json();
    res.json(data);
  } catch (err) {
    console.error("Segments API error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------
// 4) Jeep Lookup API (GET)
// ----------------------------
app.get("/jeep/lookup", async (req, res) => {
  const { email_hash } = req.query;
  if (!email_hash) {
    return res.status(400).json({ error: "Missing email_hash parameter" });
  }

  try {
    const apiUrl = `https://stellantis-na.amperity.com/api/indexes/ix-2DtsrKgHc/profiles/${encodeURIComponent(email_hash)}`;

    const upstream = await fetch(apiUrl, {
      headers: {
        "Accept": "application/json",
        "X-Amperity-Tenant": "stellantis-na",
        "api-version": "2025-07-31",
        "Authorization": `Bearer ${process.env.JEEP_PROFILE_API_KEY}`
      }
    });

    if (!upstream.ok) {
      const text = await upstream.text();
      console.log(`❌ [LOOKUP] ${email_hash} failed: ${text}`);
      return res.status(upstream.status).json({
        error: "Upstream lookup error",
        status: upstream.status,
        details: text,
      });
    }

    const data = await upstream.json();
    const amperityId = data?.attributes?.amperity_id || null;

    console.log(`🔍 [LOOKUP] ${email_hash} → ${amperityId}`);
    res.json({ amperity_id: amperityId });
  } catch (err) {
    console.error("Jeep Lookup API error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------
// 5) Jeep Vehicle & SUFU Events (POST)
// ----------------------------
app.post("/jeep/event", async (req, res) => {
  const eventData = req.body;

  if (!eventData || !eventData.amperity_id) {
    return res.status(400).json({ error: "Missing event data or amperity_id" });
  }

  try {
    const apiUrl = "https://stellantis-na.amperity.com/stream/v0/data/is-LhR5a88n";

    const upstream = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Amperity-Tenant": "stellantis-na",
        "Authorization": `Bearer ${process.env.JEEP_API_KEY_STREAM}`
      },
      body: JSON.stringify(eventData),
    });

    if (upstream.ok) {
      console.log(`✅ [${eventData.pagecategory.toUpperCase()}] ${eventData.model} — amperity_id: ${eventData.amperity_id}`);
      res.json({ success: true });
    } else {
      const text = await upstream.text();
      console.log(`❌ [JEEP EVENT] Failed: ${text}`);
      res.status(upstream.status).json({ success: false, error: text || "Unknown upstream error" });
    }
  } catch (err) {
    console.error("Jeep Event API error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------
// Start server
// ----------------------------
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

