const CONTRACT_ADDRESS = "0x4548d078A509f4fE8FEF3B0dE0af183ae510900f";
const RPC_URL = "https://mainnet.base.org";

const ABI = [
  "function verifikasiSertifikat(bytes32 hash) view returns (bool isValid, string namaSiswa, string jenisSertifikat, uint256 waktuPenerbitan)"
];

//fungsi untuk menampilkan nama file
function fileName() {
  const file = document.getElementById("fileInput").files[0];
  document.getElementById("fileName").innerText = file ? file.name : "";
}

//fungsi untuk mengubah file menjadi hash SHA-256
async function hashing(file) {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return "0x" + hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

//fungsi untuk menampilkan hasil
function tampilkanHasil(text, cls) {
  const el = document.getElementById("result");
  el.className = "show " + cls;
  el.innerText = text;
}

//fungsi untuk memverifikasi sertifikat
async function verifikasiSertifikat() {
  const file = document.getElementById("fileInput").files[0];

  if (!file) {
    tampilkanHasil("Pilih file dokumen terlebih dahulu.", "info");
    return;
  }

  if (!window.ethers) {
    tampilkanHasil(
      "Library ethers.js tidak berhasil dimuat. Periksa koneksi internet atau CDN ethers.js.",
      "invalid"
    );
    return;
  }

  tampilkanHasil("Memeriksa ke blockchain Base...", "info");

  try {
    const hash = await hashing(file);

    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

    const res = await contract.verifikasiSertifikat(hash);

    if (res.isValid) {
      const timestamp = Number(res.waktuPenerbitan);
      const date = timestamp > 0
        ? new Date(timestamp * 1000).toLocaleDateString("id-ID")
        : "Tidak tersedia";

      tampilkanHasil(
        "DOKUMEN ASLI\n\nNama: " + res.namaSiswa +
        "\nJenis: " + res.jenisSertifikat +
        "\nDiterbitkan: " + date,
        "valid"
      );
    } else {
      tampilkanHasil(
        "Dokumen tidak ditemukan. Hash file ini belum terdaftar atau file berbeda dari dokumen yang didaftarkan.",
        "invalid"
      );
    }
  } catch (err) {
    console.error("Gagal memverifikasi dokumen:", err);
    tampilkanHasil(
      "Terjadi kesalahan: " + (err.shortMessage || err.reason || err.message || "Kesalahan tidak diketahui"),
      "invalid"
    );
  }
}