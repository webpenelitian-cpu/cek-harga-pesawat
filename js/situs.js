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
    var g = [];
    if (!/^[A-Z]{3}$/.test(q.asal || '')) g.push('Kode bandara asal harus 3 huruf IATA, misalnya CGK.');
    if (!/^[A-Z]{3}$/.test(q.tujuan || '')) g.push('Kode bandara tujuan harus 3 huruf IATA, misalnya DPS.');
    if (q.asal && q.asal === q.tujuan) g.push('Bandara asal dan tujuan tidak boleh sama.');
    var p = urai(q.pergi);
    if (!p) g.push('Tanggal pergi tidak valid.');
    else if (hariIni && iso(p) < hariIni) g.push('Tanggal pergi sudah lewat.');
    if (q.pulang) {
      var r = urai(q.pulang);
      if (!r) g.push('Tanggal pulang tidak valid.');
      else if (p && iso(r) < iso(p)) g.push('Tanggal pulang tidak boleh sebelum tanggal pergi.');
    }
    var a = q.dewasa, c = q.anak, b = q.bayi;
    if (!(a >= 1 && a <= 9 && a % 1 === 0)) g.push('Penumpang dewasa 1 sampai 9.');
    if (!(c >= 0 && c <= 8 && c % 1 === 0)) g.push('Penumpang anak 0 sampai 8.');
    if (!(b >= 0 && b % 1 === 0) || b > a) g.push('Jumlah bayi tidak boleh melebihi jumlah dewasa.');
    if (a + c > 9) g.push('Total penumpang dewasa dan anak paling banyak 9.');
    if (!KELAS[q.kelas]) g.push('Kelas kabin tidak dikenal.');
    return g;
  }

  /* Daftar situs. Setiap buat(q, P, R) mengembalikan URL; P = tanggal pergi, R = tanggal pulang atau null. */
  var SITUS = [
    { id: 'google', nama: 'Google Flights', buat: function (q, P, R) {
      var teks = 'Flights from ' + q.asal + ' to ' + q.tujuan + ' on ' + iso(P) + (R ? ' through ' + iso(R) : ' one way') +
        ' ' + (q.dewasa + q.anak + q.bayi) + ' passengers ' + { economy: 'economy', premium: 'premium economy', business: 'business class', first: 'first class' }[q.kelas];
      return 'https://www.google.com/travel/flights?q=' + e(teks) + '&hl=id&gl=ID&curr=IDR';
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
