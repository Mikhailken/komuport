// =========================================
// daftar-warga.js — logika halaman Daftar Warga (admin)
// =========================================
import { cekLogin, keluar } from "../services/auth.js";
import { pantauWargaAktif } from "../services/users.js";
import { buat } from "../utils/tampilan.js";

await cekLogin("admin");

const wadah = document.getElementById("daftar-akun");
const jumlah = document.getElementById("jumlah-warga");
const inputCari = document.getElementById("cari");
let semuaWarga = [];

// Logout
document.getElementById("tombol-logout").addEventListener("click", async (e) => {
  e.preventDefault();
  await keluar();
  window.location.href = "login.html";
});

function tampilkan() {
  const kata = inputCari.value.trim().toLowerCase();
  const daftar = kata
    ? semuaWarga.filter((w) =>
        [w.nama, w.email, w.blok, w.noRumah].join(" ").toLowerCase().includes(kata))
    : semuaWarga;

  jumlah.textContent = semuaWarga.length;
  wadah.innerHTML = "";

  if (daftar.length === 0) {
    wadah.append(buat("p", "kosong", kata ? "Tidak ada warga yang cocok." : "Belum ada warga terverifikasi."));
    return;
  }

  daftar.forEach((w) => {
    const kartu = buat("article", "akun-item");
    const data = buat("div", "akun-data");
    data.append(
      buat("h3", "", w.nama),
      buat("p", "", w.email),
      buat("p", "akun-rumah", `${w.blok} No. ${w.noRumah}`)
    );
    const aksi = buat("div", "akun-aksi");
    aksi.append(buat("span", "badge badge-aktif", "Terverifikasi"));
    kartu.append(data, aksi);
    wadah.append(kartu);
  });
}

inputCari.addEventListener("input", tampilkan);

// Real-time: begitu RT/RW menyetujui akun, warga langsung muncul di sini
pantauWargaAktif((daftar) => {
  daftar.sort((a, b) => a.nama.localeCompare(b.nama));   // urut nama A-Z
  semuaWarga = daftar;
  tampilkan();
});