window.EWCPD_DECISION = {
  action(level){
    if(level==="HIGH") return "Prioritas edukasi + validasi/pengawasan tertarget + koordinasi.";
    if(level==="WATCH") return "Edukasi tertarget + monitoring 1–3 bulan + verifikasi persistence.";
    return "Monitoring rutin + edukasi preventif sesuai isu dominan.";
  },
  theme(issue){
    const s=(issue||"").toLowerCase();
    if(s.includes("slik")||s.includes("sistem layanan informasi")) return "Edukasi SLIK, informasi kredit/pembiayaan, dan hak konsumen atas informasi.";
    if(s.includes("penagihan")) return "Edukasi hak konsumen dan etika/perilaku penagihan.";
    if(s.includes("agunan")) return "Edukasi agunan, dokumen, dan hak konsumen dalam proses kredit.";
    if(s.includes("transaksi")) return "Edukasi keamanan dan penyelesaian transaksi jasa keuangan.";
    if(s.includes("klaim")) return "Edukasi prosedur, dokumen, dan hak konsumen dalam klaim.";
    return "Edukasi sesuai jenis permasalahan dominan di wilayah.";
  }
};