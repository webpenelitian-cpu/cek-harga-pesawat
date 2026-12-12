/* Bandara umum untuk saran isian (kode IATA). Kode lain tetap boleh diketik manual. */
(function (akar) {
  'use strict';
  var B = [
    ['CGK', 'Jakarta Soekarno-Hatta'], ['HLP', 'Jakarta Halim Perdanakusuma'], ['DPS', 'Denpasar Bali'], ['SUB', 'Surabaya Juanda'],
    ['KNO', 'Medan Kualanamu'], ['UPG', 'Makassar Sultan Hasanuddin'], ['YIA', 'Yogyakarta International'], ['SOC', 'Solo Adi Soemarmo'],
    ['SRG', 'Semarang Ahmad Yani'], ['BPN', 'Balikpapan'], ['PKU', 'Pekanbaru'], ['PLM', 'Palembang'], ['PDG', 'Padang Minangkabau'],
    ['BTH', 'Batam Hang Nadim'], ['PNK', 'Pontianak Supadio'], ['BDJ', 'Banjarmasin Syamsudin Noor'], ['MDC', 'Manado Sam Ratulangi'],
    ['LOP', 'Lombok'], ['KOE', 'Kupang El Tari'], ['DJJ', 'Jayapura Sentani'], ['AMQ', 'Ambon Pattimura'], ['TKG', 'Bandar Lampung Radin Inten II'],
    ['BTJ', 'Banda Aceh Sultan Iskandar Muda'], ['DJB', 'Jambi'], ['PGK', 'Pangkal Pinang'], ['BKS', 'Bengkulu'], ['KJT', 'Kertajati Jawa Barat'],
    ['LBJ', 'Labuan Bajo Komodo'], ['TTE', 'Ternate'], ['PLW', 'Palu'], ['KDI', 'Kendari'], ['GTO', 'Gorontalo'], ['SOQ', 'Sorong'],
    ['SIN', 'Singapura Changi'], ['KUL', 'Kuala Lumpur'], ['BKK', 'Bangkok Suvarnabhumi'], ['DMK', 'Bangkok Don Mueang'], ['HKG', 'Hong Kong'],
    ['NRT', 'Tokyo Narita'], ['HND', 'Tokyo Haneda'], ['ICN', 'Seoul Incheon'], ['JED', 'Jeddah'], ['MED', 'Madinah'], ['DXB', 'Dubai'],
    ['DOH', 'Doha'], ['IST', 'Istanbul'], ['SYD', 'Sydney'], ['MEL', 'Melbourne'], ['PER', 'Perth'], ['TPE', 'Taipei Taoyuan'],
    ['MNL', 'Manila'], ['PVG', 'Shanghai Pudong'], ['CAN', 'Guangzhou'], ['LHR', 'London Heathrow'], ['AMS', 'Amsterdam'], ['CDG', 'Paris Charles de Gaulle']
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = B; else akar.BANDARA = B;
})(this);
