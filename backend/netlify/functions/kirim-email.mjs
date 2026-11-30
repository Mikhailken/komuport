// =========================================
// kirim-email.mjs — Netlify Function (Node.js, berjalan di server)
// Mengirim email ke pelapor saat status laporannya diubah admin.
// =========================================
import nodemailer from "nodemailer";

const PROJECT_ID = "komuport-a21a9";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

// Ambil field tertentu dari satu dokumen Firestore memakai token pengguna.
// Security Rules tetap berlaku, jadi hanya data yang boleh dibaca yang bisa diambil.
async function ambilDokumen(path, token, fields) {
  const mask = fields.map((f) => "mask.fieldPaths=" + f).join("&");
  const res = await fetch(`${BASE}/${path}?${mask}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) return null;
  const data = await res.json();
  const hasil = {};
  for (const [k, v] of Object.entries(data.fields || {})) hasil[k] = v.stringValue ?? null;
  return hasil;
}

// Ambil UID dari token login (bagian tengah token)
function uidDariToken(token) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).user_id;
  } catch {
    return null;
  }
}

// Amankan teks sebelum dimasukkan ke HTML email
function aman(teks) {
  return String(teks).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ ok: false, pesan: "Metode tidak diizinkan" }, { status: 405 });
  }

  const token = (req.headers.get("authorization") || "").replace("Bearer ", "");
  const { laporanId } = await req.json().catch(() => ({}));
  if (!token || !laporanId) {
    return Response.json({ ok: false, pesan: "Data tidak lengkap" }, { status: 400 });
  }

  // 1. Pastikan pemanggil adalah admin aktif
  const uid = uidDariToken(token);
  const admin = uid ? await ambilDokumen(`users/${uid}`, token, ["role", "status"]) : null;
  if (!admin || admin.role !== "admin" || admin.status !== "aktif") {
    return Response.json({ ok: false, pesan: "Tidak diizinkan" }, { status: 403 });
  }

  // 2. Ambil laporan (tanpa foto, supaya ringan) dan email pelapor
  const laporan = await ambilDokumen(`laporan/${laporanId}`, token, ["judul", "status", "pelaporUid"]);
  if (!laporan) return Response.json({ ok: false, pesan: "Laporan tidak ditemukan" }, { status: 404 });

  const pelapor = await ambilDokumen(`users/${laporan.pelaporUid}`, token, ["nama", "email"]);
  if (!pelapor?.email) return Response.json({ ok: false, pesan: "Email pelapor tidak ditemukan" }, { status: 404 });

  // 3. Kirim email lewat Gmail
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD }
  });

  const link = `${process.env.URL || "https://komuport.netlify.app"}/detail-laporanuser.html?id=${laporanId}`;

  await transporter.sendMail({
    from: `"KomuReport" <${process.env.GMAIL_USER}>`,
    to: pelapor.email,
    subject: `Status laporan "${laporan.judul}": ${laporan.status}`,
    text:
      `Halo ${pelapor.nama},\n\n` +
      `Status laporan kamu "${laporan.judul}" sekarang: ${laporan.status}.\n\n` +
      `Lihat detailnya di: ${link}\n\n` +
      `— KomuReport, Perumahan Martinez`,
    html:
      `<p>Halo ${aman(pelapor.nama)},</p>` +
      `<p>Status laporan kamu <b>"${aman(laporan.judul)}"</b> sekarang: <b>${aman(laporan.status)}</b>.</p>` +
      `<p><a href="${link}">Lihat detail laporan</a></p>` +
      `<p>— KomuReport, Perumahan Martinez</p>`
  });

  return Response.json({ ok: true });
};