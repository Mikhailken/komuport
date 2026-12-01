// =========================================
// users.js — layanan data akun (penghubung ke Firestore)
// =========================================
import { db } from "./firebase-config.js";
import {
  collection, query, where, onSnapshot, doc, updateDoc
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

// Pantau akun berstatus "menunggu" secara real-time (untuk RT/RW)
export function pantauAkunMenunggu(callback) {
  const q = query(collection(db, "users"), where("status", "==", "menunggu"));
  return onSnapshot(q, (snap) => {
    const daftar = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
    callback(daftar);
  });
}

// Pantau warga yang sudah terverifikasi (untuk admin)
export function pantauWargaAktif(callback) {
  const q = query(
    collection(db, "users"),
    where("role", "==", "warga"),
    where("status", "==", "aktif")
  );
  return onSnapshot(q, (snap) => {
    const daftar = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
    callback(daftar);
  });
}

// RT/RW menyetujui ("aktif") atau menolak ("ditolak") akun
export async function ubahStatusAkun(uid, statusBaru) {
  await updateDoc(doc(db, "users", uid), { status: statusBaru });
}