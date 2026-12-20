// Renders /capabilities to public/neoforge-capabilities.pdf. Usage: BASE=http://localhost:3011 node scripts/make-capabilities-pdf.mjs (server must be running)
import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.PW_PATH || "/opt/node-tools/node_modules/")("playwright");
const b = await chromium.launch(); const p = await b.newPage();
await p.goto((process.env.BASE || "http://localhost:3011") + "/capabilities", { waitUntil: "load" });
await p.pdf({ path: "public/neoforge-capabilities.pdf", format: "A4", printBackground: true, margin: { top: "14mm", bottom: "14mm", left: "12mm", right: "12mm" } });
await b.close(); console.log("written public/neoforge-capabilities.pdf");
