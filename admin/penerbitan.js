const CONTRACT_ADDRESS = "0x4548d078A509f4fE8FEF3B0dE0af183ae510900f";
let provider, signer;

const ABI = [
  "function owner() view returns (address)",
  "function terbitkanSertifikat(bytes32 hash, string namaSiswa, string jenisSertifikat)",
  "function verifikasiSertifikat(bytes32 hash) view returns (bool isValid, string namaSiswa, string jenisSertifikat, uint256 waktuPenerbitan)"
];

//fungsi untuk menampilkan nama file
function fileName() {
  const file = document.getElementById('fileInput').files[0];
  document.getElementById('fileName').innerText = file ? file.name : '';
}

//fungsi untuk menampilkan status
function showStatus(text, cls) {
  const el = document.getElementById('status');
  el.className = 'show ' + cls;
  el.innerText = text;
}

//fungsi untuk menyingkat alamat wallet
function shortAddress(address) {
  return address.slice(0, 6) + '...' + address.slice(-4);
}

//fungsi untuk menerjemahkan pesan error
function translateError(err) {
  if (err.code === 4001 || err.code === 'ACTION_REJECTED') {
    return 'Transaksi dibatalkan di Wallet.';
  }
  const raw = (err.error && err.error.message) || err.reason || err.message || String(err);
  if (raw.indexOf('Hanya owner') !== -1) {
    return 'Hanya owner contract yang dapat menerbitkan sertifikat.';
  }
  if (raw.indexOf('Sudah pernah diterbitkan') !== -1) {
    return 'Sertifikat ini sudah pernah diterbitkan.';
  }
  return raw;
}

//fungsi untuk menghubungkan wallet
async function connectWallet() {
  try {
    if (!window.ethereum) { alert('Install Wallet dulu'); return; }
    provider = new ethers.providers.Web3Provider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    signer = provider.getSigner();
    const address = await signer.getAddress();
    const network = await provider.getNetwork();

    let role;
    try {
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
      const owner = await contract.owner();
      role = owner.toLowerCase() === address.toLowerCase() ? 'Owner' : 'Bukan owner';
    } catch (e) {
      role = 'contract tidak ditemukan di jaringan ini';
    }

    const walletEl = document.getElementById('walletInfo');
    walletEl.classList.add('connected');
    walletEl.innerText = shortAddress(address) + ' \u00b7 chainId ' + network.chainId + ' \u00b7 ' + role;
  } catch (err) {
    showStatus('Gagal menghubungkan wallet: ' + translateError(err), 'err');
  }
}

//fungsi untuk mengubah file menjadi hash SHA-256
async function hashing(file) {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

//fungsi untuk menerbitkan sertifikat
async function terbitkanSertifikat() {
  try {
    const namaSiswa = document.getElementById('namaSiswa').value.trim();
    const jenisSertifikat = document.getElementById('jenisSertifikat').value.trim();
    const file = document.getElementById('fileInput').files[0];

    if (!namaSiswa || !jenisSertifikat || !file) {
      showStatus('Lengkapi semua data dulu.', 'info');
      return;
    }
    if (!signer) {
      showStatus('Hubungkan wallet dulu.', 'info');
      return;
    }

    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

    const owner = await contract.owner();
    const sender = await signer.getAddress();
    if (owner.toLowerCase() !== sender.toLowerCase()) {
      showStatus(
        'Wallet ini bukan owner.\nOwner: ' + shortAddress(owner) + '\nWallet aktif: ' + shortAddress(sender),
        'err'
      );
      return;
    }

    showStatus('Menghitung hash...', 'info');
    const hash = await hashing(file);

    const existing = await contract.verifikasiSertifikat(hash);
    if (existing.isValid) {
      showStatus(
        'Sertifikat ini sudah pernah diterbitkan.\n\nNama: ' + existing.namaSiswa + '\nJenis: ' + existing.jenisSertifikat + '\nHash: ' + hash,
        'err'
      );
      return;
    }

    showStatus('Mengirim ke blockchain, konfirmasi di Wallet...', 'info');
    const tx = await contract.terbitkanSertifikat(hash, namaSiswa, jenisSertifikat);

    showStatus('Menunggu konfirmasi...\n\nTx: ' + tx.hash, 'info');
    await tx.wait();

    showStatus('Berhasil diterbitkan!\n\nHash: ' + hash + '\nTx: ' + tx.hash, 'ok');
  } catch (err) {
    showStatus('Gagal: ' + translateError(err), 'err');
  }
}