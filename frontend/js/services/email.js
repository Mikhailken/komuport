// =========================================
// email.js — memanggil Netlify Function pengirim email (penghubung ke backend)
// =========================================
import { auth } from "./firebase-config.js";

// Minta server mengirim email ke pelapor tentang status terbaru laporannya
export async function kirimEmailStatus(laporanId) {
  const token = await auth.currentUser.getIdToken();
  const res = await fetch("/.netlify/functions/kirim-email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ laporanId })
  });
  if (!res.ok) throw new Error("email-gagal");
}