
import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

//describe pengujian smart contract
describe("VerifikasiSertifikat", function () {
  //data contoh sertifikat
  const hash = ethers.id("IJAZAH-666");
  const nama = "ADIB SAPUTRA";
  const jenis = "ijazah MAIS";

  //fungsi untuk deploy kontrak dan menyiapkan akun
  async function siapkanContract() {
    const [owner, bukanOwner] = await ethers.getSigners();
    const contract = await ethers.deployContract("VerifikasiSertifikat");
    return { contract, owner, bukanOwner };
  }

  //tes menjadikan deployer sebagai admin
  it("menetapkan deployer sebagai owner", async function () {
    const { contract, owner } = await networkHelpers.loadFixture(siapkanContract);

    expect(await contract.owner()).to.equal(owner.address);
  });

  //tes penerbitan dan verifikasi sertifikat
  it("owner bisa menerbitkan sertifikat dan datanya bisa diverifikasi", async function () {
    const { contract } = await networkHelpers.loadFixture(siapkanContract);

    const tx = await contract.terbitkanSertifikat(hash, nama, jenis);
    const waktu = await networkHelpers.time.latest();

    await expect(tx).to.emit(contract, "penerbitan").withArgs(hash, waktu);

    const hasil = await contract.verifikasiSertifikat(hash);
    expect(hasil.ada).to.be.true;
    expect(hasil.namaSiswa).to.equal(nama);
    expect(hasil.jenisSertifikat).to.equal(jenis);
    expect(hasil.waktuPenerbitan).to.equal(waktu);
  });

  //tes selain admin tidak bisa menerbitkan sertifikat
  it("menolak penerbitan oleh selain owner", async function () {
    const { contract, bukanOwner } = await networkHelpers.loadFixture(siapkanContract);

    await expect(
      contract.connect(bukanOwner).terbitkanSertifikat(hash, nama, jenis)
    ).to.be.revertedWith("Hanya owner");
  });

  //tes tidak bisa menerbitkan sertifikt yang sudah pernah di terbitkan
  it("menolak hash yang sudah pernah diterbitkan", async function () {
    const { contract } = await networkHelpers.loadFixture(siapkanContract);
    await contract.terbitkanSertifikat(hash, nama, jenis);

    await expect(
      contract.terbitkanSertifikat(hash, "Almansyah", jenis)
    ).to.be.revertedWith("Sudah pernah diterbitkan");
  });

  //tes memverifikasi sertifikat yang tidak terdaftar
  it("menguji hash yang tidak terdaftar", async function () {
    const { contract } = await networkHelpers.loadFixture(siapkanContract);

    const hasil = await contract.verifikasiSertifikat(ethers.id("TIDAK-ADA"));
    expect(hasil.ada).to.be.false;
    expect(hasil.namaSiswa).to.equal("");
    expect(hasil.jenisSertifikat).to.equal("");
    expect(hasil.waktuPenerbitan).to.equal(0n);
  });
});