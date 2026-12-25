import { network } from "hardhat";

const { ethers } = await network.create({
    network: "baseMainnet"
});

console.log("menghubungkan ke baseMainnet");

const c = await ethers.deployContract("VerifikasiSertifikat");

console.log("sedang mendeploy...");

await c.waitForDeployment();

console.log("Contract berhasil di deploy!");
console.log("Contract Address:", await c.getAddress());