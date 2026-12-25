// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

contract VerifikasiSertifikat {

    //variabel alamat wallet admin
    address public owner;

    //varibel sertifikat
    struct Sertifikat {
        bool ada;
        string namaSiswa;
        string jenisSertifikat;
        uint256 waktuPenerbitan;
        address penerbit;
    }
    
    //mapping untuk menyimpan data sertifikat
    mapping(bytes32 => Sertifikat) private sertifikats;
    
    //event untuk mencatat hash dan waktu penerbitan sertifikat ke blockchain
    event penerbitan (bytes32 indexed hash, uint256 waktu);
    
    //modifier untuk memastikan bahwa hanya admin yang bisa menerbitkan sertifikat
    modifier hanyaOwner() {
        require(msg.sender == owner, "Hanya owner");
        _;
    }

    //constructor untuk menambahkan admin
    constructor() {
        owner = msg.sender;
    }
    
    //fungsi untuk menerbitkan sertifikat
    function terbitkanSertifikat(
        bytes32 hash,
        string memory namaSiswa,
        string memory jenisSertifikat
    ) public hanyaOwner {
        require(!sertifikats[hash].ada, "Sudah pernah diterbitkan");
        sertifikats[hash] = Sertifikat(true, namaSiswa, jenisSertifikat, block.timestamp, msg.sender);
        emit penerbitan(hash, block.timestamp);
    }
    
    //fungsi untuk memverifikasi sertifikat
    function verifikasiSertifikat(bytes32 hash) public view returns (
        bool ada,
        string memory namaSiswa,
        string memory jenisSertifikat,
        uint256 waktuPenerbitan
    ) {
        Sertifikat memory s = sertifikats[hash];
        return (s.ada, s.namaSiswa, s.jenisSertifikat, s.waktuPenerbitan);
    }
}