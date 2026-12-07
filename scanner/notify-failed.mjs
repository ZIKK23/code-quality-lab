// Dipanggil workflow kalau ada langkah yang gagal (misalnya repo tidak bisa di-clone).
import { sendCallback } from "./lib.mjs";

await sendCallback({
  scan_id: process.env.SCAN_ID,
  status: "failed",
  run_url: process.env.RUN_URL,
  error: process.argv[2] ?? "Workflow gagal",
});
