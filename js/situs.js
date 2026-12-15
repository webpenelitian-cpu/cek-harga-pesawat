/* Pembuat tautan pencarian tiket pesawat ke situs resmi. Fungsi murni, tanpa jaringan.
   Aplikasi TIDAK mengambil harga secara otomatis (scraping dilarang ketentuan situs);
   harga dibaca pengguna di situs aslinya. */
(function (akar) {
  'use strict';

  var KELAS = { economy: 'Ekonomi', premium: 'Ekonomi Premium', business: 'Bisnis', first: 'Utama' };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function urai(tgl) { // 'YYYY-MM-DD' -> {y,m,d} atau null
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tgl || '');
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3], t = new Date(Date.UTC(y, mo - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
    return { y: y, m: mo, d: d };
  }
  function yymmdd(t) { return String(t.y).slice(2) + pad(t.m) + pad(t.d); }
  function ddmmyyyy(t) { return pad(t.d) + '-' + pad(t.m) + '-' + t.y; }
  function mmddyyyy(t) { return pad(t.m) + '/' + pad(t.d) + '/' + t.y; }
  function iso(t) { return t.y + '-' + pad(t.m) + '-' + pad(t.d); }
  var e = encodeURIComponent;

  /* Validasi masukan. hariIni: 'YYYY-MM-DD' (zona waktu pengguna). Mengembalikan daftar pesan galat. */
  function validasi(q, hariIni) {
    var g = galatRute(q).concat(galatTanggal(q, hariIni), galatPenumpang(q));
    // hasOwnProperty: nama warisan seperti 'constructor' bukan kelas kabin
    if (!Object.prototype.hasOwnProperty.call(KELAS, q.kelas)) g.push('Kelas kabin tidak dikenal.');
    return g;
  }
  function galatRute(q) {
    var g = [];
    if (!/^[A-Z]{3}$/.test(q.asal || '')) g.push('Kode bandara asal harus 3 huruf IATA, misalnya CGK.');
    if (!/^[A-Z]{3}$/.test(q.tujuan || '')) g.push('Kode bandara tujuan harus 3 huruf IATA, misalnya DPS.');
    if (q.asal && q.asal === q.tujuan) g.push('Bandara asal dan tujuan tidak boleh sama.');
    return g;
  }
  function galatTanggal(q, hariIni) {
    var g = [], p = urai(q.pergi);
    if (!p) g.push('Tanggal pergi tidak valid.');
    else if (hariIni && iso(p) < hariIni) g.push('Tanggal pergi sudah lewat.');
    if (q.pulang) {
      var r = urai(q.pulang);
      if (!r) g.push('Tanggal pulang tidak valid.');
      else if (p && iso(r) < iso(p)) g.push('Tanggal pulang tidak boleh sebelum tanggal pergi.');
    }
    return g;
  }
  function bulat(n, min, maks) { return n >= min && n <= maks && n % 1 === 0; }
  function galatPenumpang(q) {
    var g = [], a = q.dewasa, c = q.anak, b = q.bayi;
    if (!bulat(a, 1, 9)) g.push('Penumpang dewasa 1 sampai 9.');
    if (!bulat(c, 0, 8)) g.push('Penumpang anak 0 sampai 8.');
    if (!bulat(b, 0, Infinity) || b > a) g.push('Jumlah bayi tidak boleh melebihi jumlah dewasa.');
    if (a + c > 9) g.push('Total penumpang dewasa dan anak paling banyak 9.');
    return g;
  }

  /* Daftar situs. Setiap buat(q, P, R) mengembalikan URL; P = tanggal pergi, R = tanggal pulang atau null. */
  var SITUS = [
    { id: 'google', nama: 'Google Flights', buat: function (q, P, R) {
      // Parameter tfs (protobuf base64) memisahkan dewasa/anak/bayi; teks "N passengers" membuat semua jadi dewasa.
      return 'https://www.google.com/travel/flights/search?tfs=' + e(googleTfs(q, P, R)) + '&hl=id&gl=ID&curr=IDR';
    } },
    { id: 'traveloka', nama: 'Traveloka', buat: function (q, P, R) {
      var sc = { economy: 'ECONOMY', premium: 'PREMIUM_ECONOMY', business: 'BUSINESS', first: 'FIRST' }[q.kelas];
      return 'https://www.traveloka.com/id-id/flight/fullsearch?ap=' + q.asal + '.' + q.tujuan +
        '&dt=' + ddmmyyyy(P) + '.' + (R ? ddmmyyyy(R) : 'NA') + '&ps=' + q.dewasa + '.' + q.anak + '.' + q.bayi + '&sc=' + sc;
    } },
    { id: 'tiket', nama: 'tiket.com', buat: function (q, P, R) {
      var k = { economy: 'economy', premium: 'premium_economy', business: 'business', first: 'first' }[q.kelas];
      return 'https://www.tiket.com/pesawat/search?d=' + q.asal + '&a=' + q.tujuan + '&date=' + iso(P) +
        (R ? '&returnDate=' + iso(R) : '') + '&adult=' + q.dewasa + '&child=' + q.anak + '&infant=' + q.bayi +
        '&class=' + k + '&dType=AIRPORT&aType=AIRPORT';
    } },
    { id: 'booking', nama: 'Booking.com', buat: function (q, P, R) {
      var cc = { economy: 'ECONOMY', premium: 'PREMIUM_ECONOMY', business: 'BUSINESS', first: 'FIRST' }[q.kelas];
      var anak = []; for (var i = 0; i < q.anak; i++) anak.push('10'); for (var j = 0; j < q.bayi; j++) anak.push('0');
      return 'https://flights.booking.com/flights/' + q.asal + '.AIRPORT-' + q.tujuan + '.AIRPORT/?type=' + (R ? 'ROUNDTRIP' : 'ONEWAY') +
        '&adults=' + q.dewasa + '&cabinClass=' + cc + '&children=' + e(anak.join(',')) + '&from=' + q.asal + '.AIRPORT&to=' + q.tujuan +
        '.AIRPORT&depart=' + iso(P) + (R ? '&return=' + iso(R) : '') + '&sort=CHEAPEST&locale=id';
    } },
    { id: 'skyscanner', nama: 'Skyscanner', buat: function (q, P, R) {
      var k = { economy: 'economy', premium: 'premiumeconomy', business: 'business', first: 'first' }[q.kelas];
      var usia = []; for (var i = 0; i < q.anak; i++) usia.push('10'); for (var j = 0; j < q.bayi; j++) usia.push('1');
      return 'https://www.skyscanner.co.id/transport/flights/' + q.asal.toLowerCase() + '/' + q.tujuan.toLowerCase() + '/' + yymmdd(P) + '/' +
        (R ? yymmdd(R) + '/' : '') + '?adultsv2=' + q.dewasa + (usia.length ? '&childrenv2=' + e(usia.join('|')) : '') +
        '&cabinclass=' + k + '&rtn=' + (R ? 1 : 0) + '&preferdirects=false';
    } },
    { id: 'trip', nama: 'Trip.com', buat: function (q, P, R) {
      var k = { economy: 'y', premium: 'w', business: 'c', first: 'f' }[q.kelas];
      return 'https://id.trip.com/flights/showfarefirst?dcity=' + q.asal.toLowerCase() + '&acity=' + q.tujuan.toLowerCase() +
        '&ddate=' + iso(P) + (R ? '&rdate=' + iso(R) + '&triptype=rt' : '&triptype=ow') + '&class=' + k +
        '&quantity=' + q.dewasa + '&childqty=' + q.anak + '&babyqty=' + q.bayi + '&searchboxarg=t&locale=id-ID&curr=IDR';
    } },
    { id: 'kayak', nama: 'KAYAK', buat: function (q, P, R) {
      return 'https://www.kayak.co.id/flights/' + q.asal + '-' + q.tujuan + '/' + iso(P) + (R ? '/' + iso(R) : '') + kayakEkor(q) + '?sort=price_a';
    } },
    { id: 'momondo', nama: 'momondo', buat: function (q, P, R) {
      return 'https://www.momondo.com/flight-search/' + q.asal + '-' + q.tujuan + '/' + iso(P) + (R ? '/' + iso(R) : '') + kayakEkor(q) + '?sort=price_a';
    } },
    { id: 'expedia', nama: 'Expedia', buat: function (q, P, R) {
      var k = { economy: 'economy', premium: 'premium', business: 'business', first: 'first' }[q.kelas];
      var anak = []; for (var i = 0; i < q.anak; i++) anak.push('10'); for (var j = 0; j < q.bayi; j++) anak.push('1');
      return 'https://www.expedia.co.id/Flights-Search?trip=' + (R ? 'roundtrip' : 'oneway') +
        '&leg1=' + e('from:' + q.asal + ',to:' + q.tujuan + ',departure:' + mmddyyyy(P) + 'TANYT') +
        (R ? '&leg2=' + e('from:' + q.tujuan + ',to:' + q.asal + ',departure:' + mmddyyyy(R) + 'TANYT') : '') +
        '&passengers=' + e('adults:' + q.dewasa + (anak.length ? ',children:' + q.anak + (q.bayi ? ',infantinlap:Y' : '') : '') + (anak.length ? ',childrenAges:' + anak.join(';') : '')) +
        '&options=' + e('cabinclass:' + k) + '&mode=search';
    } }
  ];

  /* Google Flights tfs: Info{ 3: FlightData (berulang), 8: penumpang (1 dewasa, 2 anak, 4 bayi dipangku),
     9: kursi (1 ekonomi, 2 ekonomi premium, 3 bisnis, 4 utama), 19: perjalanan (1 pulang-pergi, 2 sekali jalan) },
     FlightData{ 2: tanggal, 13: Bandara asal, 14: Bandara tujuan }, Bandara{ 2: kode IATA }. */
  function pbVarint(n) { var o = []; while (n > 127) { o.push((n & 127) | 128); n = Math.floor(n / 128); } o.push(n); return o; }
  function pbTeks(no, s) { var b = []; for (var i = 0; i < s.length; i++) b.push(s.charCodeAt(i) & 255); return pbPesan(no, b); }
  function pbPesan(no, b) { return pbVarint(no * 8 + 2).concat(pbVarint(b.length), b); }
  function pbAngka(no, n) { return pbVarint(no * 8).concat(pbVarint(n)); }
  function googleTfs(q, P, R) {
    function leg(t, dari, ke) { return pbPesan(3, pbTeks(2, iso(t)).concat(pbPesan(13, pbTeks(2, dari)), pbPesan(14, pbTeks(2, ke)))); }
    var b = leg(P, q.asal, q.tujuan);
    if (R) b = b.concat(leg(R, q.tujuan, q.asal));
    var i;
    for (i = 0; i < q.dewasa; i++) b = b.concat(pbAngka(8, 1));
    for (i = 0; i < q.anak; i++) b = b.concat(pbAngka(8, 2));
    for (i = 0; i < q.bayi; i++) b = b.concat(pbAngka(8, 4));
    b = b.concat(pbAngka(9, { economy: 1, premium: 2, business: 3, first: 4 }[q.kelas]), pbAngka(19, R ? 1 : 2));
    var s = ''; for (i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }

  /* Kebutuhan login per situs. masuk = halaman resmi tempat pengguna login sendiri di perambannya.
     Aplikasi tidak pernah meminta, menerima, atau menyimpan kata sandi. */
  var LOGIN = {
    google: { wajib: false, masuk: 'https://accounts.google.com/ServiceLogin?continue=' + e('https://www.google.com/travel/flights'), catatan: 'Login Google hanya untuk menyimpan pencarian dan memantau harga (Lacak harga).' },
    traveloka: { wajib: false, masuk: 'https://www.traveloka.com/id-id', catatan: 'Login lewat tombol "Masuk" di pojok kanan atas; dibutuhkan saat memesan dan untuk promo/poin akun.' },
    tiket: { wajib: false, masuk: 'https://www.tiket.com/', catatan: 'Login lewat tombol "Masuk" di pojok kanan atas; dibutuhkan saat memesan dan untuk promo/poin akun.' },
    booking: { wajib: false, masuk: 'https://account.booking.com/sign-in', catatan: 'Login dibutuhkan saat memesan; pencarian harga bisa tanpa akun.' },
    skyscanner: { wajib: false, masuk: 'https://www.skyscanner.co.id/', catatan: 'Login hanya untuk menyimpan pencarian dan peringatan harga.' },
    trip: { wajib: false, masuk: 'https://id.trip.com/', catatan: 'Login dibutuhkan saat memesan dan untuk Trip Coins/promo anggota.' },
    kayak: { wajib: false, masuk: 'https://www.kayak.co.id/', catatan: 'Login hanya untuk peringatan harga dan menyimpan pencarian.' },
    momondo: { wajib: false, masuk: 'https://www.momondo.com/', catatan: 'Login hanya untuk peringatan harga dan menyimpan pencarian.' },
    expedia: { wajib: false, masuk: 'https://www.expedia.co.id/', catatan: 'Login dibutuhkan saat memesan dan untuk harga anggota.' }
  };
  SITUS.forEach(function (s) { s.login = LOGIN[s.id]; });

  function kayakEkor(q) {
    var s = '';
    if (q.kelas !== 'economy') s += '/' + { premium: 'premium', business: 'business', first: 'first' }[q.kelas];
    if (q.dewasa > 1) s += '/' + q.dewasa + 'adults';
    if (q.anak || q.bayi) {
      var a = []; for (var i = 0; i < q.anak; i++) a.push('11'); for (var j = 0; j < q.bayi; j++) a.push('1L');
      s += '/children-' + a.join('-');
    }
    return s;
  }

  /* Membuat semua tautan. Melempar Error bila masukan tidak valid. */
  function buatSemua(q, hariIni) {
    var g = validasi(q, hariIni);
    if (g.length) { var err = new Error(g.join(' ')); err.daftar = g; throw err; }
    var P = urai(q.pergi), R = q.pulang ? urai(q.pulang) : null;
    return SITUS.map(function (s) { return { id: s.id, nama: s.nama, url: s.buat(q, P, R), login: s.login }; });
  }

  /* Normalisasi daftar harga catatan pengguna -> urut termurah. Nilai tak valid dibuang. */
  function urutHarga(catatan) {
    return (catatan || []).filter(function (c) { return c && typeof c.harga === 'number' && isFinite(c.harga) && c.harga > 0; })
      .slice().sort(function (x, y) { return x.harga - y.harga; });
  }

  function rupiah(n) { return 'Rp ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  var api = { SITUS: SITUS, KELAS: KELAS, validasi: validasi, buatSemua: buatSemua, urutHarga: urutHarga, rupiah: rupiah };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else akar.CekHarga = api;
})(this);
