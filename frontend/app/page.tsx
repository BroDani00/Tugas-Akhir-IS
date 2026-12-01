"use client";

import { useState, useEffect } from "react";

export default function Home() {
  // State Navigasi
  const [activeTab, setActiveTab] = useState<"dashboard" | "form">("dashboard");

  // State Data & Form
  const [token, setToken] = useState("");
  const [itemId, setItemId] = useState("");
  const [isRegistered, setIsRegistered] = useState<boolean | null>(null);
  
  // Sesuaikan Form dengan Model Barang di main.py
  const [form, setForm] = useState({
    kode_barang: "",
    nama_barang: "",
    kategori: "",
    stok: "",
    harga: "",
    deskripsi: "",
  });
  
  // State untuk Tabel & JSON
  const [itemsList, setItemsList] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  // AUTO LOGIN
  useEffect(() => {
    const autoLogin = async () => {
      try {
        const res = await fetch(`${API_URL}/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: "admin", password: "agung123" }),
        });
        const data = await res.json();
        if (res.ok) setToken(data.access_token);
      } catch (error) {
        console.error("Auto login gagal:", error);
      }
    };
    autoLogin();
  }, [API_URL]);

  // FUNGSI GET ALL (Untuk Tabel Dashboard)
  const fetchAllItems = async () => {
    try {
      const res = await fetch(`${API_URL}/items`);
      if (res.ok) {
        const data = await res.json();
        setItemsList(data.items);
      }
    } catch (error) {
      console.error("Gagal mengambil data:", error);
    }
  };

  // Panggil fetchAllItems saat pertama kali web dibuka
  useEffect(() => {
    fetchAllItems();
  }, []);

  // FUNGSI GET BY ID (Untuk Form)
  const handleGetById = async () => {
    if (!itemId) return alert("Masukkan Target ID terlebih dahulu!");
    try {
      const res = await fetch(`${API_URL}/items/${itemId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedItem(data.item);
        setIsRegistered(true);
        setForm({
          kode_barang: data.item.kode_barang || "",
          nama_barang: data.item.nama_barang || "",
          kategori: data.item.kategori || "",
          stok: data.item.stok?.toString() || "",
          harga: data.item.harga?.toString() || "",
          deskripsi: data.item.deskripsi || "",
        });
      } else {
        setIsRegistered(false);
        setSelectedItem(null);
        setForm({ kode_barang: "", nama_barang: "", kategori: "", stok: "", harga: "", deskripsi: "" });
        alert("ID Barang tidak ditemukan.");
      }
    } catch (error) {
      console.error(error);
    }
  };

  // FUNGSI POST & PUT
  const handleSubmit = async (method: "POST" | "PUT") => {
    if (!token) return alert("Menunggu koneksi API (Login)...");
    if (!itemId) return alert("Masukkan Target ID terlebih dahulu!");

    try {
      const res = await fetch(`${API_URL}/items/${itemId}`, {
        method: method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          kode_barang: form.kode_barang,
          nama_barang: form.nama_barang,
          kategori: form.kategori,
          stok: parseInt(form.stok) || 0,
          harga: parseFloat(form.harga) || 0,
          deskripsi: form.deskripsi,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        alert(`Data berhasil di-${method}!`);
        setIsRegistered(true);
        fetchAllItems(); // Refresh tabel di dashboard
        setActiveTab("dashboard"); // Pindah ke dashboard
      } else {
        alert(data.detail || "Gagal menyimpan data.");
      }
    } catch (error) {
      console.error(error);
    }
  };

  // FUNGSI DELETE
  const handleDelete = async () => {
    if (!token) return alert("Menunggu koneksi API...");
    if (!itemId) return alert("Masukkan Target ID yang ingin dihapus!");
    if (!confirm("Yakin ingin menghapus data ini?")) return;

    try {
      const res = await fetch(`${API_URL}/items/${itemId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        alert("Data berhasil dihapus!");
        setIsRegistered(false);
        setSelectedItem(null);
        setForm({ kode_barang: "", nama_barang: "", kategori: "", stok: "", harga: "", deskripsi: "" });
        setItemId("");
        fetchAllItems(); // Refresh tabel
        setActiveTab("dashboard");
      } else {
        alert(data.detail || "Gagal menghapus data.");
      }
    } catch (error) {
      console.error(error);
    }
  };

  // Fungsi untuk klik "Edit" dari Tabel
  const handleEditClick = (item: any) => {
    setItemId(item.id.toString());
    setSelectedItem(item);
    setForm({
      kode_barang: item.kode_barang,
      nama_barang: item.nama_barang,
      kategori: item.kategori,
      stok: item.stok.toString(),
      harga: item.harga.toString(),
      deskripsi: item.deskripsi || "",
    });
    setIsRegistered(true);
    setActiveTab("form");
  };

  return (
    <div className="flex min-h-screen bg-[#0b0b0f] text-gray-200 font-sans">
      
      {/* SIDEBAR */}
      <aside className="w-64 bg-[#121218] border-r border-[#2a2a35] p-6 flex flex-col hidden md:flex">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center font-bold text-white">
            S
          </div>
          <h1 className="font-bold text-lg text-white">Stock System</h1>
        </div>
        
        <div className="space-y-2 text-sm">
          <p className="text-gray-500 font-semibold mb-2 px-3 uppercase text-xs tracking-wider">Main Menu</p>
          <button 
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex justify-between items-center p-3 rounded-lg transition-all ${activeTab === "dashboard" ? "bg-gradient-to-r from-purple-600/20 to-blue-600/20 text-purple-400 border border-purple-500/30" : "text-gray-400 hover:bg-[#1c1c24] hover:text-white"}`}
          >
            <span>Dashboard</span>
            <span className="bg-[#2a2a35] text-gray-300 px-2 py-0.5 rounded-md text-xs">{itemsList.length}</span>
          </button>
          
          <button 
            onClick={() => setActiveTab("form")}
            className={`w-full flex justify-between items-center p-3 rounded-lg transition-all ${activeTab === "form" ? "bg-gradient-to-r from-purple-600/20 to-blue-600/20 text-purple-400 border border-purple-500/30" : "text-gray-400 hover:bg-[#1c1c24] hover:text-white"}`}
          >
            <span>Form Isian Data</span>
          </button>
        </div>

        <div className="mt-auto">
          <div className="bg-[#1c1c24] p-4 rounded-xl border border-[#2a2a35] text-xs">
            <p className="text-white font-bold mb-1"></p>
            <p className="text-gray-500"></p>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-8 md:p-12 overflow-y-auto h-screen">
        <div className="max-w-6xl mx-auto space-y-6">
          
          {/* HEADER */}
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white">
                {activeTab === "dashboard" ? "Dashboard Data Barang" : "Form Entri & Edit Data"}
              </h2>
              <p className="text-gray-500 mt-1">
                {activeTab === "dashboard" ? "Ringkasan dan daftar lengkap stok barang tersimpan." : "Kelola data inventaris secara real-time."}
              </p>
            </div>
            <div className="text-sm text-gray-400 bg-[#1c1c24] px-4 py-2 rounded-lg border border-[#2a2a35]">
              Status API: <span className={token ? "text-green-400 font-bold" : "text-red-400 font-bold"}>{token ? "Terhubung" : "Terputus"}</span>
            </div>
          </div>

          {/* ================= TABEL DASHBOARD ================= */}
          {activeTab === "dashboard" && (
            <div className="space-y-6 animate-fadeIn">
              {/* Card Ringkasan */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#181822] p-6 rounded-xl border border-[#2a2a35]">
                  <p className="text-gray-400 text-sm font-medium mb-1">TOTAL ITEM</p>
                  <h3 className="text-3xl font-bold text-green-400">{itemsList.length} Barang</h3>
                </div>
                <div className="bg-[#181822] p-6 rounded-xl border border-[#2a2a35]">
                  <p className="text-gray-400 text-sm font-medium mb-1">TOTAL STOK</p>
                  <h3 className="text-3xl font-bold text-blue-400">
                    {itemsList.reduce((total, item) => total + (item.stok || 0), 0)} Unit
                  </h3>
                </div>
                <div className="bg-[#181822] p-6 rounded-xl border border-[#2a2a35]">
                  <p className="text-gray-400 text-sm font-medium mb-1">KONEKSI API</p>
                  <h3 className={`text-3xl font-bold ${token ? "text-yellow-400" : "text-red-400"}`}>
                    {token ? "TERHUBUNG" : "TERPUTUS"}
                  </h3>
                </div>
              </div>

              {/* Tabel Data */}
              <div className="bg-[#181822] rounded-xl border border-[#2a2a35] overflow-hidden">
                <div className="p-6 border-b border-[#2a2a35] flex justify-between items-center">
                  <h3 className="font-bold text-white">DAFTAR STOCK BARANG</h3>
                  <button onClick={fetchAllItems} className="text-xs bg-[#2a2a35] hover:bg-[#3a3a45] text-white px-4 py-2 rounded-lg transition-colors font-medium">
                    Refresh Table
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#1c1c24] text-gray-400 text-xs uppercase tracking-wider">
                        <th className="p-4 border-b border-[#2a2a35]">ID</th>
                        <th className="p-4 border-b border-[#2a2a35]">KODE</th>
                        <th className="p-4 border-b border-[#2a2a35]">NAMA BARANG</th>
                        <th className="p-4 border-b border-[#2a2a35]">KATEGORI</th>
                        <th className="p-4 border-b border-[#2a2a35]">STOK</th>
                        <th className="p-4 border-b border-[#2a2a35]">HARGA</th>
                        <th className="p-4 border-b border-[#2a2a35]">AKSI</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {itemsList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center p-8 text-gray-500">Belum ada data barang.</td>
                        </tr>
                      ) : (
                        itemsList.map((item: any) => (
                          <tr key={item.id} className="hover:bg-[#1c1c24] transition-colors">
                            <td className="p-4 border-b border-[#2a2a35]">{item.id}</td>
                            <td className="p-4 border-b border-[#2a2a35] font-mono text-purple-400">{item.kode_barang}</td>
                            <td className="p-4 border-b border-[#2a2a35] text-white font-medium">{item.nama_barang}</td>
                            <td className="p-4 border-b border-[#2a2a35]">{item.kategori}</td>
                            <td className={`p-4 border-b border-[#2a2a35] font-bold ${item.stok <= 5 ? 'text-rose-400' : 'text-emerald-400'}`}>
                              {item.stok}
                            </td>
                            <td className="p-4 border-b border-[#2a2a35]">Rp {item.harga.toLocaleString('id-ID')}</td>
                            <td className="p-4 border-b border-[#2a2a35]">
                              <button onClick={() => handleEditClick(item)} className="bg-purple-600/20 text-purple-400 hover:bg-purple-600/40 px-3 py-1 rounded text-xs font-bold transition-colors">
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* JSON Preview */}
              <div className="bg-[#181822] rounded-xl border border-[#2a2a35] p-6">
                <h3 className="text-xs font-bold text-gray-400 mb-4 uppercase tracking-wider">Preview JSON Barang Terpilih</h3>
                <div className="bg-[#0b0b0f] p-4 rounded-lg overflow-x-auto border border-[#2a2a35]">
                  <pre className="text-green-400 font-mono text-sm">
                    {selectedItem ? JSON.stringify(selectedItem, null, 2) : "// Belum ada data terpilih. Klik Edit pada tabel."}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* ================= FORM INPUT ================= */}
          {activeTab === "form" && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Target ID Card */}
              <div className="bg-[#181822] p-6 rounded-xl border border-[#2a2a35]">
                <div className="flex justify-between items-center mb-4">
                  <label className="font-bold text-sm text-white tracking-wide">TARGET ID</label>
                  {isRegistered === true && <span className="text-xs font-bold text-green-400 bg-green-400/10 px-3 py-1 rounded-full border border-green-400/20">ID Sudah Terdaftar</span>}
                  {isRegistered === false && <span className="text-xs font-bold text-red-400 bg-red-400/10 px-3 py-1 rounded-full border border-red-400/20">ID Belum Terdaftar</span>}
                </div>
                <div className="flex gap-4">
                  <input 
                    type="number" 
                    placeholder="Masukkan ID Barang (Contoh: 1)..." 
                    value={itemId} 
                    onChange={(e) => { setItemId(e.target.value); setIsRegistered(null); }}
                    className="flex-1 p-3 bg-[#0b0b0f] border border-[#2a2a35] rounded-lg text-white outline-none focus:border-purple-500 transition-colors"
                  />
                  <button 
                    onClick={handleGetById} 
                    className="bg-[#2a2a35] hover:bg-[#3a3a45] text-white px-8 py-3 rounded-lg font-medium transition-colors border border-[#3a3a45]"
                  >
                    Muat Data (GET)
                  </button>
                </div>
              </div>

              {/* Form Isian Card */}
              <div className="bg-[#181822] p-6 rounded-xl border border-[#2a2a35]">
                <div className="flex justify-between items-center mb-6 border-b border-[#2a2a35] pb-4">
                  <h3 className="font-bold text-white">Input / Edit Data Barang</h3>
                  <button 
                    onClick={() => { setForm({ kode_barang: "", nama_barang: "", kategori: "", stok: "", harga: "", deskripsi: "" }); setIsRegistered(null); setSelectedItem(null); setItemId(""); }}
                    className="text-xs text-gray-400 hover:text-white transition-colors"
                  >
                    Kosongkan Form
                  </button>
                </div>

                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Kode Barang</label>
                      <input 
                        type="text" 
                        placeholder="Contoh: BRG-002" 
                        value={form.kode_barang} 
                        onChange={(e) => setForm({ ...form, kode_barang: e.target.value })} 
                        className="w-full p-3 bg-[#0b0b0f] border border-[#2a2a35] rounded-lg text-white outline-none focus:border-purple-500 transition-colors" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Nama Barang</label>
                      <input 
                        type="text" 
                        placeholder="Masukkan nama barang..." 
                        value={form.nama_barang} 
                        onChange={(e) => setForm({ ...form, nama_barang: e.target.value })} 
                        className="w-full p-3 bg-[#0b0b0f] border border-[#2a2a35] rounded-lg text-white outline-none focus:border-purple-500 transition-colors" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Kategori</label>
                      <input 
                        type="text" 
                        placeholder="Contoh: Elektronik" 
                        value={form.kategori} 
                        onChange={(e) => setForm({ ...form, kategori: e.target.value })} 
                        className="w-full p-3 bg-[#0b0b0f] border border-[#2a2a35] rounded-lg text-white outline-none focus:border-purple-500 transition-colors" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Stok</label>
                      <input 
                        type="number" 
                        placeholder="Jumlah stok" 
                        value={form.stok} 
                        onChange={(e) => setForm({ ...form, stok: e.target.value })} 
                        className="w-full p-3 bg-[#0b0b0f] border border-[#2a2a35] rounded-lg text-white outline-none focus:border-purple-500 transition-colors" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Harga (Rp)</label>
                      <input 
                        type="number" 
                        placeholder="Contoh: 500000" 
                        value={form.harga} 
                        onChange={(e) => setForm({ ...form, harga: e.target.value })} 
                        className="w-full p-3 bg-[#0b0b0f] border border-[#2a2a35] rounded-lg text-white outline-none focus:border-purple-500 transition-colors" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Deskripsi</label>
                    <input 
                      type="text" 
                      placeholder="Tambahkan deskripsi barang..." 
                      value={form.deskripsi} 
                      onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} 
                      className="w-full p-3 bg-[#0b0b0f] border border-[#2a2a35] rounded-lg text-white outline-none focus:border-purple-500 transition-colors" 
                    />
                  </div>
                </div>

                {/* Tombol Aksi */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
                  <button 
                    onClick={() => handleSubmit("POST")} 
                    className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 py-3 rounded-lg font-bold hover:bg-emerald-500/20 transition-all"
                  >
                    Tambah Baru (POST)
                  </button>
                  <button 
                    onClick={() => handleSubmit("PUT")} 
                    className="bg-amber-500/10 text-amber-400 border border-amber-500/30 py-3 rounded-lg font-bold hover:bg-amber-500/20 transition-all"
                  >
                    Perbarui (PUT)
                  </button>
                  <button 
                    onClick={handleDelete} 
                    className="bg-rose-500/10 text-rose-400 border border-rose-500/30 py-3 rounded-lg font-bold hover:bg-rose-500/20 transition-all"
                  >
                    Hapus Data
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}