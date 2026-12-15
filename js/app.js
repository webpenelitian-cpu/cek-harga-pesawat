(function () {
  'use strict';
  var C = window.CekHarga, $ = function (id) { return document.getElementById(id); };
  var KUNCI = 'cekHargaPesawat.v1';
  var tautan = [];
  var PESAN_PENUH = 'Penyimpanan peramban penuh atau diblokir. Tautan tetap bisa dibuka, tetapi pencarian dan harga tidak disimpan.';

  function hariIni() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function el(tag, teks, kelas) { var x = document.createElement(tag); if (teks != null) x.textContent = teks; if (kelas) x.className = kelas; return x; }
  function aman(url) { return /^https:\/\//.test(url); }
  function tautanBaru(url, teks) { var a = el('a', teks); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }

  // Penyimpanan per akun: { aktif, akun: { <nama>: { q, kunciCari, harga, login: { <situs>: <label akun> } } } }
  // Isi penyimpanan bisa rusak: apa pun selain objek biasa (termasuk larik, yang kuncinya hilang saat disimpan) menjadi {}
  function objek(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function bacaPenyimpanan() { try { return objek(JSON.parse(localStorage.getItem(KUNCI))); } catch { return {}; } }
  function muatSemua() {
    var s = bacaPenyimpanan(); s.akun = objek(s.akun);
    if (!Object.keys(s.akun).length) s.akun.Utama = {};
    // Object.keys: nama warisan (__proto__, toString) dari penyimpanan yang diubah tidak boleh dipakai
    if (Object.keys(s.akun).indexOf(s.aktif) < 0) s.aktif = Object.keys(s.akun)[0];
    s.akun[s.aktif] = objek(s.akun[s.aktif]);
    return s;
  }
  var gagalSimpan = false; // penyimpanan peramban penuh atau diblokir: tautan tetap jalan, catatan tidak
  function simpanSemua(s) {
    try { localStorage.setItem(KUNCI, JSON.stringify(s)); gagalSimpan = false; } catch { gagalSimpan = true; beriTahu(PESAN_PENUH); }
  }
  function muat() { var s = muatSemua(), d = s.akun[s.aktif]; d.harga = objek(d.harga); d.login = objek(d.login); return d; }
  function simpan(d) { var s = muatSemua(); s.akun[s.aktif] = d; simpanSemua(s); }

  // Yang sedang tampil di tab INI. Penyimpanan dipakai bersama, jadi tab lain bisa mengganti akun atau pencarian aktif.
  // nomor naik setiap kali tampilan berganti, supaya jawaban jaringan yang terlambat dikenali.
  var layar = { akun: '', q: null, kunciCari: undefined, nomor: 0 };
  function beriTahu(pesan) { var g = $('galat'); g.textContent = pesan; g.hidden = false; }
  /* Pastikan akun yang tampil adalah akun aktif. false bila akun itu sudah dihapus di tab lain. */
  function akunTampilAktif() {
    var s = muatSemua(); if (s.aktif === layar.akun) return true;
    if (Object.keys(s.akun).indexOf(layar.akun) < 0) { gantiAkun(); beriTahu('Akun ini sudah dihapus di tab lain. Tampilan diperbarui; perubahan terakhir tidak disimpan.'); return false; }
    s.aktif = layar.akun; simpanSemua(s); return true;
  }
  /* true bila hasil yang tampil masih pencarian aktif; harga rute ini tidak boleh masuk ke rute lain. */
  function hasilBerlaku() {
    if (!akunTampilAktif()) return false;
    if (muat().kunciCari === layar.kunciCari) return true;
    beriTahu(gagalSimpan ? PESAN_PENUH : 'Pencarian sudah berganti di tab lain, jadi harga tidak disimpan. Tekan tombol cari lagi di tab ini.'); return false;
  }
  /* Harga tersimpan hanya bila milik pencarian yang tampil (simpanan bisa tertinggal di rute lama saat penyimpanan penuh). */
  function hargaTampil() { var d = muat(); return d.kunciCari === layar.kunciCari ? d.harga : {}; }

  // Saran bandara
  var dl = $('bandara');
  window.BANDARA.forEach(function (b) { var o = document.createElement('option'); o.value = b[0]; o.label = b[1]; dl.appendChild(o); });
  ['asal', 'tujuan'].forEach(function (id) { $(id).addEventListener('input', function () { this.value = this.value.toUpperCase().replace(/[^A-Z]/g, ''); }); });
  $('tukar').addEventListener('click', function () { var a = $('asal').value; $('asal').value = $('tujuan').value; $('tujuan').value = a; });
  $('pergi').min = $('pulang').min = hariIni();

  var BIDANG = ['asal', 'tujuan', 'pergi', 'pulang', 'dewasa', 'anak', 'bayi', 'kelas'];
  var BAWAAN = { asal: '', tujuan: '', pergi: '', pulang: '', dewasa: 1, anak: 0, bayi: 0, kelas: 'economy' };

  // Pulihkan pencarian terakhir akun aktif
  function pulihkanForm() {
    var q = muat().q || BAWAAN;
    BIDANG.forEach(function (k) { $(k).value = q[k] != null ? q[k] : BAWAAN[k]; });
  }

  // Daftar kebutuhan login, dengan label akun per situs milik akun aktif
  function tampilLogin() {
    var ul = $('loginDaftar'); ul.textContent = '';
    var label = muat().login || {};
    C.SITUS.forEach(function (s) {
      var li = el('li'); li.appendChild(el('strong', s.nama));
      li.appendChild(el('span', s.login.wajib ? ' Wajib login.' : ' Tidak wajib login untuk cek harga.', s.login.wajib ? 'wajib' : 'bebas'));
      li.appendChild(el('span', ' ' + s.login.catatan + ' ', 'kecil redup'));
      var lab = el('label', 'Akun yang login di sini ', 'kecil redup');
      var inp = document.createElement('input'); inp.className = 'isian'; inp.maxLength = 80; inp.autocomplete = 'off'; inp.placeholder = 'mis. email/nama akun (tanpa kata sandi)';
      inp.setAttribute('aria-label', 'Akun yang login di ' + s.nama);
      inp.value = label[s.id] || '';
      inp.addEventListener('change', function () { if (!akunTampilAktif()) return; var d = muat(), v = inp.value.trim(); if (v) d.login[s.id] = v; else delete d.login[s.id]; simpan(d); });
      lab.appendChild(inp); li.appendChild(lab);
      li.appendChild(tautanBaru(s.login.masuk, 'Masuk di ' + s.nama));
      ul.appendChild(li);
    });
  }

  // Pemilih akun
  function tampilAkun() {
    var s = muatSemua(), sel = $('akun'); sel.textContent = '';
    Object.keys(s.akun).forEach(function (n) { var o = document.createElement('option'); o.value = n; o.textContent = n; if (n === s.aktif) o.selected = true; sel.appendChild(o); });
    $('hapusAkun').disabled = Object.keys(s.akun).length < 2;
  }
  function gantiAkun() {
    layar = { akun: muatSemua().aktif, q: null, kunciCari: undefined, nomor: layar.nomor + 1 };
    tautan = []; $('hasil').hidden = true; $('catatan').hidden = true; $('galat').hidden = true;
    tampilAkun(); pulihkanForm(); tampilLogin();
  }
  $('akun').addEventListener('change', function () { var s = muatSemua(); if (Object.prototype.hasOwnProperty.call(s.akun, this.value)) { s.aktif = this.value; simpanSemua(s); } gantiAkun(); });
  $('tambahAkun').addEventListener('click', function () {
    var n = $('namaAkun').value.trim().replace(/\s+/g, ' ').slice(0, 40), s = muatSemua();
    if (!n) { $('namaAkun').focus(); return; }
    if (n === '__proto__' || n === 'constructor' || n === 'prototype') return;
    if (!Object.prototype.hasOwnProperty.call(s.akun, n)) s.akun[n] = {};
    s.aktif = n; simpanSemua(s); $('namaAkun').value = ''; gantiAkun();
  });
  $('hapusAkun').addEventListener('click', function () {
    if (!akunTampilAktif()) return;
    var s = muatSemua(); if (Object.keys(s.akun).length < 2) return;
    if (!window.confirm('Hapus akun "' + s.aktif + '" beserta catatan harganya dari aplikasi ini? Login di situs tidak terpengaruh.')) return;
    s = muatSemua(); // tab lain bisa menyimpan selama dialog terbuka
    if (Object.keys(s.akun).length < 2) return;
    delete s.akun[layar.akun]; s.aktif = Object.keys(s.akun)[0]; simpanSemua(s); gantiAkun();
  });
  gantiAkun();

  function bacaForm() {
    return { asal: $('asal').value.trim().toUpperCase(), tujuan: $('tujuan').value.trim().toUpperCase(), pergi: $('pergi').value, pulang: $('pulang').value,
      dewasa: parseInt($('dewasa').value, 10), anak: parseInt($('anak').value, 10) || 0, bayi: parseInt($('bayi').value, 10) || 0, kelas: $('kelas').value };
  }

  function tampilHasil() {
    var ul = $('daftar'); ul.textContent = '';
    var catatan = hargaTampil();
    tautan.forEach(function (t) {
      if (!aman(t.url)) return;
      var li = el('li');
      li.appendChild(tautanBaru(t.url, 'Cek di ' + t.nama));
      var lab = el('label', 'Harga termurah (Rp) ', 'kecil redup');
      var inp = document.createElement('input'); inp.className = 'isian'; inp.type = 'number'; inp.min = '1'; inp.step = '1000'; inp.inputMode = 'numeric';
      inp.setAttribute('aria-label', 'Harga termurah di ' + t.nama);
      if (catatan[t.id]) inp.value = catatan[t.id];
      inp.addEventListener('change', function () { if (!hasilBerlaku()) return; var s = muat(), n = Number(inp.value); if (n > 0) s.harga[t.id] = n; else delete s.harga[t.id]; simpan(s); tampilPeringkat(); });
      lab.appendChild(inp); li.appendChild(lab);
      if (!t.login.wajib) li.appendChild(el('span', 'Tanpa login', 'bebas'));
      if (t.id === 'google' && serverHarga) tombolOtomatis(li, inp);
      ul.appendChild(li);
    });
    $('hasil').hidden = false; $('catatan').hidden = false; tampilPeringkat();
    var info = $('infoOtomatis');
    // P-0186: hanya bila server harga laptop aktif (setelan tersembunyi); bawaan tersembunyi
    info.textContent = serverHarga ? 'Harga Google Flights bisa diambil otomatis (satu permintaan per klik, disimpan 10 menit).' : '';
    info.hidden = !serverHarga;
  }

  // --- Harga otomatis Google Flights: hanya bila halaman disajikan server laptop (127.0.0.1/localhost) ---
  var serverHarga = false;
  function hargaSah(j) { return !!j && j.ok === true && typeof j.harga === 'number' && j.harga > 0; }
  function teks(v) { return String(v || ''); }
  function jumlahPenumpang(q) { return ['dewasa', 'anak', 'bayi'].reduce(function (n, k) { return n + (Number(q[k]) || 0); }, 0); }
  function catatanOtomatis(j, q, kunciCari) {
    return { harga: j.harga, maskapai: (j.maskapai || []).slice(0, 3).map(String), berangkat: teks(j.berangkat), tiba: teks(j.tiba), transit: Number(j.transit) || 0,
      diambil: teks(j.diambil), penumpang: jumlahPenumpang(q), kunciCari: kunciCari };
  }
  function tombolOtomatis(li, inp) {
    var b = el('button', 'Ambil harga Google Flights', 'tombol'); b.type = 'button';
    var ket = el('span', '', 'kecil redup'); ket.setAttribute('role', 'status');
    var d = (muat().otomatis || {}).google;
    if (d && d.kunciCari === muat().kunciCari) ket.textContent = keteranganHarga(d);
    b.addEventListener('click', function () {
      if (!hasilBerlaku()) return;
      var q = layar.q, nomor = layar.nomor;
      b.disabled = true; ket.textContent = 'Mengambil harga dari Google Flights…';
      var p = new URLSearchParams(); ['asal', 'tujuan', 'pergi', 'pulang', 'dewasa', 'anak', 'bayi', 'kelas'].forEach(function (k) { p.set(k, q[k] == null ? '' : String(q[k])); });
      fetch('api/harga?' + p.toString(), { headers: { 'X-Cek-Harga': '1' }, cache: 'no-store', credentials: 'omit' })
        .then(function (r) { return r.json().catch(function () { return { ok: false, pesan: 'Jawaban server tidak terbaca. Buka Google Flights manual.' }; }); })
        .then(function (j) {
          // Pencarian, akun, atau catatan berganti selama menunggu: jawaban lama dibuang
          if (layar.nomor !== nomor || !hasilBerlaku()) { ket.textContent = 'Pencarian sudah berganti.'; return; }
          var s = muat();
          if (!hargaSah(j)) { ket.textContent = (j && j.pesan) || 'Harga tidak tersedia. Buka Google Flights manual.'; return; }
          inp.value = String(j.harga); s.harga.google = j.harga;
          s.otomatis = { google: catatanOtomatis(j, q, s.kunciCari) };
          simpan(s); ket.textContent = keteranganHarga(s.otomatis.google); tampilPeringkat();
        })
        .catch(function () { ket.textContent = 'Server harga laptop tidak terhubung. Buka Google Flights manual.'; })
        .then(function () { b.disabled = false; });
    });
    li.appendChild(b); li.appendChild(ket);
  }
  function keteranganHarga(d) {
    return 'Otomatis: ' + C.rupiah(d.harga) + (d.penumpang ? ' total untuk ' + d.penumpang + ' penumpang' : ' total') + ' · ' + ((Array.isArray(d.maskapai) ? d.maskapai : []).join(', ') || 'maskapai ?') + ' · ' + d.berangkat + '–' + d.tiba +
      ' · ' + (d.transit ? d.transit + ' transit' : 'langsung') + ' · diambil ' + d.diambil;
  }
  if (location.protocol === 'http:' && (location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    fetch('api/sehat', { cache: 'no-store', credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.ok === true) { serverHarga = true; if (tautan.length) tampilHasil(); } }).catch(function () { /* bukan server laptop */ });
  }

  function tampilPeringkat() {
    var h = hargaTampil(), nama = {};
    C.SITUS.forEach(function (s) { nama[s.id] = s.nama; });
    var urut = C.urutHarga(Object.keys(h).filter(function (k) { return nama[k]; }).map(function (k) { return { id: k, harga: h[k] }; }));
    var tb = $('peringkat'); tb.textContent = '';
    if (!urut.length) { var tr = el('tr'); var td = el('td', 'Belum ada harga dicatat.'); td.colSpan = 3; tr.appendChild(td); tb.appendChild(tr); return; }
    urut.forEach(function (c, i) {
      var tr = el('tr', null, i === 0 ? 'termurah' : ''); tr.appendChild(el('td', String(i + 1))); tr.appendChild(el('td', nama[c.id])); tr.appendChild(el('td', C.rupiah(c.harga), 'angka')); tb.appendChild(tr);
    });
  }

  $('cari').addEventListener('submit', function (ev) {
    ev.preventDefault(); if (!akunTampilAktif()) return;
    var q = bacaForm(), g = $('galat');
    try { tautan = C.buatSemua(q, hariIni()); } catch (err) {
      g.textContent = ''; (err.daftar || [err.message]).forEach(function (m) { g.appendChild(el('div', m)); }); g.hidden = false; return;
    }
    g.hidden = true;
    var s = muat(); var kunciCari = [q.asal, q.tujuan, q.pergi, q.pulang, q.dewasa, q.anak, q.bayi, q.kelas].join('|');
    if (s.kunciCari !== kunciCari) s.harga = {}; // harga lama tidak berlaku untuk pencarian lain
    s.q = q; s.kunciCari = kunciCari; simpan(s);
    layar.q = q; layar.kunciCari = kunciCari; layar.nomor++;
    tampilHasil();
  });

  $('bukaSemua').addEventListener('click', function () {
    tautan.forEach(function (t) { if (aman(t.url)) window.open(t.url, '_blank', 'noopener,noreferrer'); });
  });
  // PWA: service worker hanya di https/localhost (file:// tetap berjalan tanpa SW)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* luring/diblokir: aplikasi tetap jalan */ });
  }
  $('hapusCatatan').addEventListener('click', function () { if (!hasilBerlaku()) return; layar.nomor++; var s = muat(); s.harga = {}; simpan(s); tampilHasil(); });
})();
