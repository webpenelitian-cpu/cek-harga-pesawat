(function () {
  'use strict';
  var C = window.CekHarga, $ = function (id) { return document.getElementById(id); };
  var KUNCI = 'cekHargaPesawat.v1';
  var tautan = [];

  function hariIni() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function el(tag, teks, kelas) { var x = document.createElement(tag); if (teks != null) x.textContent = teks; if (kelas) x.className = kelas; return x; }
  function aman(url) { return /^https:\/\//.test(url); }
  function tautanBaru(url, teks) { var a = el('a', teks); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }

  // Penyimpanan per akun: { aktif, akun: { <nama>: { q, kunciCari, harga, login: { <situs>: <label akun> } } } }
  function muatSemua() {
    var s; try { s = JSON.parse(localStorage.getItem(KUNCI) || '{}'); } catch (_) { s = {}; }
    if (!s || typeof s !== 'object') s = {};
    if (!s.akun || typeof s.akun !== 'object' || Array.isArray(s.akun)) s.akun = {};
    if (!Object.keys(s.akun).length) s.akun.Utama = {};
    // hasOwnProperty: nama warisan (__proto__, toString) dari penyimpanan yang diubah tidak boleh dipakai
    if (typeof s.aktif !== 'string' || !Object.prototype.hasOwnProperty.call(s.akun, s.aktif) ||
        !s.akun[s.aktif] || typeof s.akun[s.aktif] !== 'object') s.aktif = Object.keys(s.akun)[0];
    if (!s.akun[s.aktif] || typeof s.akun[s.aktif] !== 'object') s.akun[s.aktif] = {};
    return s;
  }
  function simpanSemua(s) { try { localStorage.setItem(KUNCI, JSON.stringify(s)); } catch (_) { /* penyimpanan penuh/diblokir */ } }
  function muat() { var s = muatSemua(); return s.akun[s.aktif]; }
  function simpan(d) { var s = muatSemua(); s.akun[s.aktif] = d; simpanSemua(s); }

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
      li.appendChild(el('span', ' ' + s.login.catatan + ' ', 'kecil'));
      var lab = el('label', 'Akun yang login di sini ', 'kecil');
      var inp = document.createElement('input'); inp.maxLength = 80; inp.autocomplete = 'off'; inp.placeholder = 'mis. email/nama akun (tanpa kata sandi)';
      inp.setAttribute('aria-label', 'Akun yang login di ' + s.nama);
      inp.value = label[s.id] || '';
      inp.addEventListener('change', function () { var d = muat(); d.login = d.login || {}; var v = inp.value.trim(); if (v) d.login[s.id] = v; else delete d.login[s.id]; simpan(d); });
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
    var s = muatSemua(); if (Object.keys(s.akun).length < 2) return;
    if (!window.confirm('Hapus akun "' + s.aktif + '" beserta catatan harganya dari aplikasi ini? Login di situs tidak terpengaruh.')) return;
    delete s.akun[s.aktif]; s.aktif = Object.keys(s.akun)[0]; simpanSemua(s); gantiAkun();
  });
  gantiAkun();

  function bacaForm() {
    return { asal: $('asal').value.trim().toUpperCase(), tujuan: $('tujuan').value.trim().toUpperCase(), pergi: $('pergi').value, pulang: $('pulang').value,
      dewasa: parseInt($('dewasa').value, 10), anak: parseInt($('anak').value, 10) || 0, bayi: parseInt($('bayi').value, 10) || 0, kelas: $('kelas').value };
  }

  function tampilHasil() {
    var ul = $('daftar'); ul.textContent = '';
    var catatan = (muat().harga || {});
    tautan.forEach(function (t) {
      if (!aman(t.url)) return;
      var li = el('li');
      li.appendChild(tautanBaru(t.url, 'Cek di ' + t.nama));
      var lab = el('label', 'Harga termurah (Rp) ', 'kecil');
      var inp = document.createElement('input'); inp.type = 'number'; inp.min = '1'; inp.step = '1000'; inp.inputMode = 'numeric';
      inp.setAttribute('aria-label', 'Harga termurah di ' + t.nama);
      if (catatan[t.id]) inp.value = catatan[t.id];
      inp.addEventListener('change', function () { var s = muat(); s.harga = s.harga || {}; var n = Number(inp.value); if (n > 0) s.harga[t.id] = n; else delete s.harga[t.id]; simpan(s); tampilPeringkat(); });
      lab.appendChild(inp); li.appendChild(lab);
      if (!t.login.wajib) li.appendChild(el('span', 'Tanpa login', 'bebas'));
      ul.appendChild(li);
    });
    $('hasil').hidden = false; $('catatan').hidden = false; tampilPeringkat();
  }

  function tampilPeringkat() {
    var h = muat().harga || {}, nama = {};
    C.SITUS.forEach(function (s) { nama[s.id] = s.nama; });
    var urut = C.urutHarga(Object.keys(h).filter(function (k) { return nama[k]; }).map(function (k) { return { id: k, harga: h[k] }; }));
    var tb = $('peringkat'); tb.textContent = '';
    if (!urut.length) { var tr = el('tr'); var td = el('td', 'Belum ada harga dicatat.'); td.colSpan = 3; tr.appendChild(td); tb.appendChild(tr); return; }
    urut.forEach(function (c, i) {
      var tr = el('tr', null, i === 0 ? 'termurah' : ''); tr.appendChild(el('td', String(i + 1))); tr.appendChild(el('td', nama[c.id])); tr.appendChild(el('td', C.rupiah(c.harga))); tb.appendChild(tr);
    });
  }

  $('cari').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var q = bacaForm(), g = $('galat');
    try { tautan = C.buatSemua(q, hariIni()); } catch (err) {
      g.textContent = ''; (err.daftar || [err.message]).forEach(function (m) { g.appendChild(el('div', m)); }); g.hidden = false; return;
    }
    g.hidden = true;
    var s = muat(); var kunciCari = [q.asal, q.tujuan, q.pergi, q.pulang, q.dewasa, q.anak, q.bayi, q.kelas].join('|');
    if (s.kunciCari !== kunciCari) s.harga = {}; // harga lama tidak berlaku untuk pencarian lain
    s.q = q; s.kunciCari = kunciCari; simpan(s);
    tampilHasil();
  });

  $('bukaSemua').addEventListener('click', function () {
    tautan.forEach(function (t) { if (aman(t.url)) window.open(t.url, '_blank', 'noopener,noreferrer'); });
  });
  // PWA: service worker hanya di https/localhost (file:// tetap berjalan tanpa SW)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* luring/diblokir: aplikasi tetap jalan */ });
  }
  $('hapusCatatan').addEventListener('click', function () { var s = muat(); s.harga = {}; simpan(s); tampilHasil(); });
})();
