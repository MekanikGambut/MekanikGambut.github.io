/*
 * Animasi layar "Tentang" aplikasi Mekanik Gambut, versi website (16 Des 2026).
 *
 * Setiap adegan disalin dari kode gambar Compose di aplikasinya, dengan angka yang sama
 * (1 dp di HP = 1 px CSS di sini):
 *   dns      MG DnsPro     DeveloperDialog.kt      perisai, radar, iklan ditangkis
 *   kalender KalenderLunar TentangDialog.kt        bulan berganti fase, bintang, lampion
 *   pos      MG POS        TentangAplikasiDialog   satu nota: Kasir, Struk, Stok, Laporan
 *   player   MG Player Pro DialogTentang.kt        piringan hitam, equalizer, not musik
 *   service  MG Service    KartuPengembang.kt      roda gigi mengait di atas jalan
 *   router   MG Router     KartuPengembang.kt      WiFi, paket data, prompt mengetik
 *   parents  MG Parents    DeveloperDialog.kt      jam boleh pakai, perintah kunci/buka
 *
 * Pakai: <canvas class="mg-anim" data-anim="dns"></canvas> di dalam elemen yang punya --accent.
 * Ketuk kanvas = sama dengan ketuk gambar di aplikasi. prefers-reduced-motion = gambar diam,
 * sama dengan aplikasi saat animasi sistem dimatikan. Kanvas yang tidak terlihat tidak digambar.
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var DERAJAT = Math.PI / 180;
  var animasi = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var POPPINS = 'Poppins, system-ui, sans-serif';
  var SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var MONO = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace';

  // ------------------------------------------------------------------ alat bantu

  function rgb(teks) {
    var h = String(teks || '').trim().replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return [214, 69, 51];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function batas(v, a, b) { return v < a ? a : v > b ? b : v; }
  function w(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : batas(a, 0, 1)) + ')'; }
  function campur(a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); }
  function floorMod(a, b) { return ((a % b) + b) % b; }
  function gradasiTegak(c, atas, bawah) { return 'linear-gradient(180deg,' + w(c, atas) + ',' + w(c, bawah) + ')'; }

  function lingkaran(ctx, x, y, r, isi) {
    if (r <= 0) return;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = isi; ctx.fill();
  }
  function cincin(ctx, x, y, r, gores, tebal) {
    if (r <= 0) return;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = gores; ctx.lineWidth = tebal; ctx.stroke();
  }
  function garis(ctx, x1, y1, x2, y2, gores, tebal, ujung) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = gores; ctx.lineWidth = tebal; ctx.lineCap = ujung || 'butt'; ctx.stroke();
  }
  function jalurKotak(ctx, x, y, lebar, tinggi, r) {
    r = Math.max(0, Math.min(r, lebar / 2, tinggi / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + lebar, y, x + lebar, y + tinggi, r);
    ctx.arcTo(x + lebar, y + tinggi, x, y + tinggi, r);
    ctx.arcTo(x, y + tinggi, x, y, r);
    ctx.arcTo(x, y, x + lebar, y, r);
    ctx.closePath();
  }
  function kotak(ctx, x, y, lebar, tinggi, r, isi) {
    if (lebar <= 0 || tinggi <= 0) return;
    jalurKotak(ctx, x, y, lebar, tinggi, r); ctx.fillStyle = isi; ctx.fill();
  }
  function oval(ctx, x, y, lebar, tinggi) {
    ctx.beginPath(); ctx.ellipse(x + lebar / 2, y + tinggi / 2, Math.max(0, lebar / 2), Math.max(0, tinggi / 2), 0, 0, TAU);
  }
  /** Busur seperti drawArc Compose: sudut dalam derajat, searah jarum jam dari arah jam 3. */
  function juring(ctx, cx, cy, r, mulai, sapu) {
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, mulai * DERAJAT, (mulai + sapu) * DERAJAT); ctx.closePath();
  }
  /** Putar sekitar titik (derajat), jalankan isi, kembalikan. */
  function putar(ctx, sudut, px, py, isi) {
    ctx.save(); ctx.translate(px, py); ctx.rotate(sudut * DERAJAT); ctx.translate(-px, -py); isi(); ctx.restore();
  }
  function skala(ctx, s, px, py, isi) {
    ctx.save(); ctx.translate(px, py); ctx.scale(s, s); ctx.translate(-px, -py); isi(); ctx.restore();
  }
  /** Lencana penghitung di pojok kanan bawah (Iklan ditangkis / Perintah terkirim). */
  function lencana(ctx, teks, kanan, bawah, warnaTeks) {
    ctx.font = '500 12px ' + POPPINS;
    var lebar = ctx.measureText(teks).width + 20, tinggi = 22;
    kotak(ctx, kanan - lebar, bawah - tinggi, lebar, tinggi, tinggi / 2, 'rgba(23,23,26,.85)');
    ctx.fillStyle = warnaTeks; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(teks, kanan - lebar / 2, bawah - tinggi / 2 + 1);
  }
  /** Kurva cubic-bezier CSS (x1, y1, x2, y2). */
  function kurva(x1, y1, x2, y2) {
    function bx(t) { var u = 1 - t; return 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t; }
    function by(t) { var u = 1 - t; return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var lo = 0, hi = 1;
      for (var i = 0; i < 22; i++) { var m = (lo + hi) / 2; if (bx(m) < x) lo = m; else hi = m; }
      return by((lo + hi) / 2);
    };
  }
  /** Angka acak berbenih (bintang Kalender Lunar). */
  function acakBenih(benih) {
    var a = benih >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var ADEGAN = {};

  // ================================================================== MG DnsPro
  // Permintaan DNS mengalir dari kiri; iklan (merah) ditangkis perisai dan terpental, yang aman
  // (hijau) lolos; radar berputar dan penghitung iklan naik. Ketuk = percepat.
  ADEGAN.dns = function (aksen) {
    var JALUR = 7, TUMBUK = 0.55;
    var MERAH = rgb('#f2695c'), HIJAU = rgb('#5fd38a');
    var wadah = w(campur(aksen, [12, 12, 14], 0.55)), diWadah = w(campur(aksen, [255, 255, 255], 0.8));
    var perisai = new Path2D('M12 2 4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm6 9.09c0 4-2.55 7.7-6 8.83-3.45-1.13-6-4.82-6-8.83v-4.7l6-2.25 6 2.25v4.7z');
    function periode(i) { return 2.3 + i * 0.21; }
    function geserFase(i) { return (i * 0.37) % 1; }
    function iklan(i, k) { return floorMod(k + i, 3) !== 0; }
    function hitungDitangkis(t) {
      var n = 0;
      for (var i = 0; i < JALUR; i++) {
        var tumbukan = Math.floor(t / periode(i) + geserFase(i) - TUMBUK) + 1;
        if (tumbukan <= 0) continue;
        n += tumbukan - (Math.floor((tumbukan - 1 + i) / 3) - Math.floor((i - 1) / 3));
      }
      return n;
    }
    function denyutTumbuk(t) {
      var maks = 0;
      for (var i = 0; i < JALUR; i++) {
        var siklus = t / periode(i) + geserFase(i), k = Math.floor(siklus);
        if (!iklan(i, k)) continue;
        var f = siklus - k;
        if (f >= TUMBUK && f <= TUMBUK + 0.12) maks = Math.max(maks, 1 - (f - TUMBUK) / 0.12);
      }
      return maks;
    }
    var waktu = 0, cepat = 0;
    return {
      latar: gradasiTegak(aksen, 0.13, 0.03),
      langkah: function (dt) {
        waktu += dt * (1 + cepat * 2.5);
        cepat = Math.max(0, cepat - dt * 0.6);
      },
      ketuk: function () { cepat = 1; },
      gambar: function (ctx, W, H) {
        var t = waktu, cx = W / 2, cy = H / 2, rPerisai = 31, rRadar = H * 0.46;
        var cahaya = ctx.createRadialGradient(cx, cy, 0, cx, cy, rRadar);
        cahaya.addColorStop(0, w(aksen, 0.22)); cahaya.addColorStop(1, w(aksen, 0));
        lingkaran(ctx, cx, cy, rRadar, cahaya);
        cincin(ctx, cx, cy, rRadar, w(aksen, 0.18), 1.5);
        cincin(ctx, cx, cy, rRadar * 0.72, w(aksen, 0.18), 1.5);
        if (animasi) {
          putar(ctx, (t * 90) % 360, cx, cy, function () {
            var isi = w(aksen, 0.16);
            if (ctx.createConicGradient) {
              isi = ctx.createConicGradient(0, cx, cy);
              isi.addColorStop(0, w(aksen, 0)); isi.addColorStop(0.74, w(aksen, 0));
              isi.addColorStop(0.99, w(aksen, 0.32)); isi.addColorStop(1, w(aksen, 0.32));
            }
            juring(ctx, cx, cy, rRadar, -88, 84); ctx.fillStyle = isi; ctx.fill();
          });
        }
        for (var i = 0; i < JALUR; i++) {
          var yJalur = H * (0.12 + 0.76 * i / (JALUR - 1));
          var siklus = animasi ? t / periode(i) + geserFase(i) : geserFase(i) * 0.9;
          var k = Math.floor(siklus), f = siklus - k;
          var iklanIni = iklan(i, k), warna = iklanIni ? MERAH : HIJAU;
          var xTumbuk = cx - rPerisai - 4, yTumbuk = cy + (yJalur - cy) * 0.35;
          var px, py, a, u;
          if (f < TUMBUK) {
            u = f / TUMBUK;
            px = -8 + (xTumbuk + 8) * u; py = yJalur + (yTumbuk - yJalur) * u; a = Math.min(1, u * 4);
          } else if (iklanIni) {
            u = (f - TUMBUK) / (1 - TUMBUK);
            if (u < 0.25) cincin(ctx, xTumbuk, yTumbuk, 4 + 14 * (u / 0.25), w(MERAH, 0.5 * (1 - u / 0.25)), 2);
            var arah = yJalur < cy ? -1 : 1;
            px = xTumbuk - 70 * u; py = yTumbuk + arah * 34 * u + Math.sin(u * 9) * 2; a = 1 - u;
          } else {
            u = (f - TUMBUK) / (1 - TUMBUK);
            px = xTumbuk + (W + 8 - xTumbuk) * u; py = yTumbuk + (yJalur - yTumbuk) * u;
            a = u < 0.35 ? 0.35 + u : Math.min(1, (1 - u) * 4);
          }
          garis(ctx, px, py, px - 10, py, w(warna, 0.25 * a), 3, 'round');
          lingkaran(ctx, px, py, 4, w(warna, a));
        }
        var s = 1 + 0.12 * (animasi ? denyutTumbuk(t) : 0);
        skala(ctx, s, cx, cy, function () {
          lingkaran(ctx, cx, cy, 31, wadah);
          ctx.save(); ctx.translate(cx - 17, cy - 17); ctx.scale(34 / 24, 34 / 24);
          ctx.fillStyle = diWadah; ctx.fill(perisai, 'evenodd'); ctx.restore();
        });
        lencana(ctx, 'Iklan ditangkis: ' + hitungDitangkis(t), W - 8, H - 8, w(MERAH));
      },
    };
  };

  // ================================================================== Kalender Lunar
  // Langit malam Imlek: bulan sabit → purnama → sabit, bintang berkelip, dua lampion berayun,
  // bintang jatuh tiap 6 detik. Ketuk = bintang jatuh.
  ADEGAN.kalender = function () {
    var EMAS = rgb('#FFD700'), BULAN = rgb('#FFE6A3'), MERAH = rgb('#E53935'), KAWAH = rgb('#A07820'), RUSUK = rgb('#B71C1C');
    var acak = acakBenih(11);
    var bintang = [];
    for (var i = 0; i < 30; i++) bintang.push([acak(), acak() * 0.85, acak() * 6.28]);
    var waktu = 0, meteorKetuk = -99;

    function meteor(ctx, W, H, umur, posisi) {
      var lama = 1.1;
      if (umur > lama || umur < 0) return;
      var u = umur / lama;
      var mx = W * (0.25 + 0.5 * posisi), my = H * 0.05, ax = W * 0.42, ay = H * 0.34;
      var kx = mx + ax * u, ky = my + ay * u, ex = kx - ax * 0.35, ey = ky - ay * 0.35;
      var a = u < 0.2 ? u / 0.2 : (1 - u) / 0.8;
      var g = ctx.createLinearGradient(ex, ey, kx, ky);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,' + batas(a, 0, 1) + ')');
      garis(ctx, ex, ey, kx, ky, g, 2, 'round');
      lingkaran(ctx, kx, ky, 2.2, 'rgba(255,255,255,' + batas(a, 0, 1) + ')');
    }
    function lampion(ctx, kx, ky, tali, sudut, t) {
      putar(ctx, sudut, kx, ky, function () {
        var px = kx, py = ky + tali + 18, lebar = 30, tinggi = 34;
        garis(ctx, kx, ky, px, py - tinggi / 2 - 3, w(EMAS, 0.7), 1.5);
        var nyala = animasi ? 0.75 + 0.25 * Math.sin(t * 3.1) : 1;
        var g = ctx.createRadialGradient(px, py, 0, px, py, lebar * 1.3);
        g.addColorStop(0, w(MERAH, 0.35 * nyala)); g.addColorStop(1, w(MERAH, 0));
        lingkaran(ctx, px, py, lebar * 1.3, g);
        oval(ctx, px - lebar / 2, py - tinggi / 2, lebar, tinggi); ctx.fillStyle = w(MERAH); ctx.fill();
        [-0.28, 0, 0.28].forEach(function (k) {
          var lr = lebar * (0.5 - Math.abs(k));
          oval(ctx, px - lr / 2 + k * lebar * 0.9, py - tinggi / 2, lr, tinggi);
          ctx.strokeStyle = w(RUSUK, 0x55 / 255); ctx.lineWidth = 1; ctx.stroke();
        });
        var tw = lebar * 0.55, th = 5;
        ctx.fillStyle = w(EMAS);
        ctx.fillRect(px - tw / 2, py - tinggi / 2 - th + 1, tw, th);
        ctx.fillRect(px - tw / 2, py + tinggi / 2 - 1, tw, th);
        var bawah = py + tinggi / 2 + th;
        garis(ctx, px, bawah, px, bawah + 12, w(EMAS), 2, 'round');
      });
    }
    return {
      latar: 'linear-gradient(180deg,#0A0E1A,#1A2744)',
      langkah: function (dt) { waktu += dt; },
      ketuk: function () { meteorKetuk = waktu; },
      gambar: function (ctx, W, H) {
        var t = waktu;
        bintang.forEach(function (b) {
          var a = animasi ? 0.2 + 0.7 * ((Math.sin(t * 1.4 + b[2]) + 1) / 2) : 0.6;
          lingkaran(ctx, b[0] * W, b[1] * H, 1.2 + (b[2] % 1), 'rgba(255,255,255,' + a + ')');
        });
        if (animasi) {
          meteor(ctx, W, H, t % 6, (Math.floor(t / 6) * 0.37) % 1);
          meteor(ctx, W, H, t - meteorKetuk, 0.62);
        }
        // Bulan: fase berjalan sabit → purnama → sabit.
        var cx = W / 2, cy = H * 0.48, r = H * 0.22;
        var p = animasi ? (t / 9 + 0.18) % 1 : 0.5;
        var terang = 0.5 - 0.5 * Math.cos(TAU * p);
        var halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.4);
        halo.addColorStop(0, w(BULAN, 0.10 + 0.30 * terang)); halo.addColorStop(1, w(BULAN, 0));
        lingkaran(ctx, cx, cy, r * 2.4, halo);
        lingkaran(ctx, cx, cy, r, 'rgba(255,255,255,.07)');
        // Bagian terang = setengah lingkaran sisi terang + garis terminator (separuh elips).
        var bertambah = p < 0.5, sabit = p < 0.25 || p > 0.75;
        var rx = r * Math.abs(Math.cos(TAU * p));
        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, !bertambah);
        if (bertambah === sabit) ctx.ellipse(cx, cy, rx, r, 0, Math.PI / 2, -Math.PI / 2, true);
        else ctx.ellipse(cx, cy, rx, r, 0, Math.PI / 2, Math.PI * 1.5, false);
        ctx.closePath(); ctx.fillStyle = w(BULAN); ctx.fill();
        lingkaran(ctx, cx - r * 0.30, cy - r * 0.22, r * 0.16, w(KAWAH, (0x22 / 255) * terang));
        lingkaran(ctx, cx + r * 0.25, cy + r * 0.32, r * 0.10, w(KAWAH, (0x22 / 255) * terang));
        var ayun = animasi ? Math.sin(t * 1.7) * 9 : 0;
        lampion(ctx, W * 0.13, 0, 54, ayun, t);
        lampion(ctx, W * 0.87, 0, 40, -ayun * 0.8, t + 1.3);
      },
    };
  };

  // ================================================================== MG POS
  // Satu nota diikuti lewat 4 adegan (Kasir, Struk, Stok, Laporan); semua angka dihitung dari
  // nota-nota yang sama. Ketuk = isi adegan langsung lengkap, ketuk lagi = adegan berikutnya.
  ADEGAN.pos = function (aksen) {
    var SATUAN = 0.1, GANTI = 0.3, AWAL_KASIR = 0.2, PER_BARANG = 0.8, PER_TAMBAH = 0.6;
    var LEBAR_STRUK = 32, BARIS_DORONG = 1, PERIODE_BARIS = 0.1, JEDA_KETUKAN = 0.2;
    var TAHAN_STRUK = 0.8, ANTISIPASI = 0.1, KELUAR = 0.3, BATAS_MENIPIS = 3, ISI_ULANG = 24;
    var MASUK = kurva(0.2, 0, 0, 1), PERGI = kurva(0.7, 0, 0.84, 0);
    var JUDUL = ['Kasir', 'Struk', 'Stok', 'Laporan'];
    var KATALOG = [
      ['Air mineral', 3500], ['Kopi sachet', 1500], ['Sabun mandi', 4500], ['Baterai AA', 9000],
      ['Buku tulis', 4000], ['Pulpen', 2500], ['Lampu LED', 18000], ['Tisu', 12500],
      ['Gula pasir', 17500], ['Lakban', 8000], ['Korek api', 2000], ['Teh kotak', 4000],
    ];
    var C = {
      kertas: '#121215', tinta: '#e6e1e6', redup: '#a9a5ae', garis: '#3b3a41', utama: w(aksen), utamaRgb: aksen,
      diAtasUtama: '#ffffff', sukses: '#5fd38a', badan: '#e3e0e6', celah: '#727075',
      amber: '#f0b34a', amberLatar: '#4d3a12', amberTeks: '#ffd88a',
    };
    function huruf(ukuran, tebal) { return (tebal ? '700 ' : '400 ') + ukuran + 'px ' + SANS; }
    var P = {
      kecil: [huruf(9), C.tinta], tebal: [huruf(9, 1), C.tinta], redup: [huruf(8.5), C.redup],
      mini: [huruf(7.5), C.redup], miniTebal: [huruf(7.5, 1), C.tinta], sedang: [huruf(10.5, 1), C.tinta],
      angka: [huruf(13, 1), C.tinta], tabAktif: [huruf(10, 1), C.utama], tabPasif: [huruf(10), C.redup],
      tombol: [huruf(9.5, 1), C.diAtasUtama],
    };

    // ---- data nota (sama dengan aplikasi)
    function acak(n, k, b) {
      var x = Math.imul(n, 73856093) ^ Math.imul(k, 19349663);
      x = x ^ (x >>> 13);
      x = Math.imul(x, 0x5bd1e995);
      x = x ^ (x >>> 15);
      return floorMod(x, b);
    }
    function isiNota(n) {
      var banyak = 2 + acak(n, 0, 2), dipilih = [], k = 1;
      while (dipilih.length < banyak) { var i = acak(n, k++, KATALOG.length); if (dipilih.indexOf(i) < 0) dipilih.push(i); }
      return dipilih.map(function (i, j) {
        var jumlah = [1, 1, 1, 2, 2, 3][acak(n, 50 + j, 6)];
        return { indeks: i, jumlah: jumlah, nama: KATALOG[i][0], harga: KATALOG[i][1], subtotal: jumlah * KATALOG[i][1] };
      });
    }
    function totalNota(n) { return isiNota(n).reduce(function (s, b) { return s + b.subtotal; }, 0); }
    function uangTunai(n, total) {
      if (acak(n, 99, 4) === 0) return total;
      var p = [5000, 10000, 20000, 50000, 100000].filter(function (v) { return v >= total; })[0];
      return p || Math.ceil(total / 50000) * 50000;
    }
    function susunHari(jamSekarang) {
      var jam = [];
      for (var h = Math.max(0, jamSekarang - 7); h <= jamSekarang; h++) jam.push(h);
      var n = 0;
      var omzet = jam.map(function (h) {
        var banyak = h === jamSekarang ? acak(h, 7, 3) : 1 + acak(h, 7, 4), jumlah = 0;
        for (var i = 0; i < banyak; i++) jumlah += totalNota(n++);
        return jumlah;
      });
      return { jam: jam, omzetDasar: omzet, notaAwal: n };
    }
    function ketukanKasir(barang) {
      var hasil = [], t = AWAL_KASIR;
      barang.forEach(function (b, i) {
        for (var ke = 1; ke <= b.jumlah; ke++) { hasil.push({ barang: i, ke: ke, mulai: t }); t += ke === b.jumlah ? PER_BARANG : PER_TAMBAH; }
      });
      return hasil;
    }
    function ubinKasir(n, barang) {
      var ubin = barang.map(function (b) { return b.indeks; }), k = acak(n, 77, KATALOG.length);
      while (ubin.length < 6) { if (ubin.indexOf(k) < 0) ubin.push(k); k = (k + 5) % KATALOG.length; }
      return ubin.sort(function (a, b) { return a - b; });
    }
    function stokSebelum(n, barang) {
      var stok = KATALOG.map(function (_, i) { return 8 + acak(i, 3, 17); });
      function isiUlang(b) { if (stok[b.indeks] < b.jumlah) stok[b.indeks] += ISI_ULANG; }
      for (var m = 0; m < n; m++) isiNota(m).forEach(function (b) { isiUlang(b); stok[b.indeks] -= b.jumlah; });
      return barang.map(function (b) { isiUlang(b); return stok[b.indeks]; });
    }
    function kelompokBaris(banyak) {
      var k = [3];
      for (var i = 0; i < banyak; i++) k.push(2);
      k.push(4, 1, BARIS_DORONG);
      return k;
    }
    function lamaCetak(kelompok) { return kelompok.reduce(function (s, j) { return s + j * PERIODE_BARIS + JEDA_KETUKAN; }, 0); }
    function barisKeluar(t, kelompok) {
      var mulai = 0, keluar = 0;
      for (var g = 0; g < kelompok.length; g++) {
        for (var i = 0; i < kelompok[g]; i++) {
          var s = t - mulai;
          if (s < PERIODE_BARIS) return keluar + (s > 0 ? MASUK(s / PERIODE_BARIS) : 0);
          keluar++; mulai += PERIODE_BARIS;
        }
        mulai += JEDA_KETUKAN;
      }
      return keluar;
    }
    function ribuan(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
    function bulatkanRatus(v) { return Math.round(v / 100) * 100; }
    function dua(v) { return (v < 10 ? '0' : '') + v; }
    function formatJam(d) {
      return dua(d.getDate()) + '/' + dua(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + dua(d.getHours()) + ':' + dua(d.getMinutes());
    }
    function kiriKanan(kiri, kanan) { return kiri + ' '.repeat(Math.max(1, LEBAR_STRUK - kiri.length - kanan.length)) + kanan; }
    function tengah(teks) { return ' '.repeat(Math.max(0, Math.floor((LEBAR_STRUK - teks.length) / 2))) + teks; }
    function barisStruk(nota, jam) {
      var garisStruk = '-'.repeat(LEBAR_STRUK), hasil = [];
      hasil.push([tengah('MG POS SYSTEM'), 'tebal']);
      hasil.push([kiriKanan(jam, 'No. ' + ('000' + (nota.n + 1)).slice(-4)), 'redup']);
      hasil.push([garisStruk, 'redup']);
      nota.barang.forEach(function (b) {
        hasil.push([b.nama, 'biasa']);
        hasil.push([kiriKanan('  ' + b.jumlah + ' x ' + ribuan(b.harga), ribuan(b.subtotal)), 'biasa']);
      });
      hasil.push([garisStruk, 'redup']);
      hasil.push([kiriKanan('TOTAL', ribuan(nota.total)), 'tebal']);
      hasil.push([kiriKanan('TUNAI', ribuan(nota.tunai)), 'biasa']);
      hasil.push([kiriKanan('KEMBALI', ribuan(nota.tunai - nota.total)), 'biasa']);
      hasil.push([tengah('Terima kasih'), 'redup']);
      return hasil;
    }

    var hari = susunHari(new Date().getHours());
    var simpanan = {};
    function nota(siklus) {
      if (simpanan[siklus]) return simpanan[siklus];
      var n = hari.notaAwal + siklus, barang = isiNota(n);
      var total = barang.reduce(function (s, b) { return s + b.subtotal; }, 0), sebelumnya = 0;
      for (var m = hari.notaAwal; m < n; m++) sebelumnya += totalNota(m);
      var omzet = hari.omzetDasar.map(function (v, i) { return i === hari.omzetDasar.length - 1 ? v + sebelumnya : v; });
      var data = {
        n: n, barang: barang, total: total, tunai: uangTunai(n, total), ubin: ubinKasir(n, barang),
        stokSebelum: stokSebelum(n, barang), omzetSebelum: omzet, kelompok: kelompokBaris(barang.length),
        ketukan: ketukanKasir(barang),
      };
      data.struk = barisStruk(data, formatJam(new Date()));
      delete simpanan[siklus - 3];
      simpanan[siklus] = data;
      return data;
    }

    // ---- jadwal adegan
    function bayarKasir(barang) {
      return AWAL_KASIR + barang.reduce(function (s, b) { return s + PER_BARANG + (b.jumlah - 1) * PER_TAMBAH; }, 0) + 3 * SATUAN;
    }
    function gulirStok(i) { return 5 * SATUAN + 2 * SATUAN * i; }
    function selesaiIsi(adegan, barang) {
      return GANTI + [bayarKasir(barang) + 6 * SATUAN, 2 * SATUAN + lamaCetak(kelompokBaris(barang.length)),
        gulirStok(barang.length - 1) + 6 * SATUAN, 19 * SATUAN][adegan];
    }
    function durasiAdegan(adegan, barang) {
      return selesaiIsi(adegan, barang) + [10 * SATUAN, TAHAN_STRUK + ANTISIPASI + KELUAR + 2 * SATUAN, 13 * SATUAN, 12 * SATUAN][adegan];
    }
    function maju(t, mulai, lama) { return MASUK(batas((t - mulai) / lama, 0, 1)); }
    function skalaTekan(s) {
      if (s < 0 || s >= 3 * SATUAN) return 1;
      if (s < SATUAN) return 1 - 0.05 * maju(s, 0, SATUAN);
      return 0.95 + 0.05 * maju(s, SATUAN, 2 * SATUAN);
    }
    function busur(a, k, b, t) {
      var s = 1 - t;
      return [a[0] * s * s + k[0] * 2 * s * t + b[0] * t * t, a[1] * s * s + k[1] * 2 * s * t + b[1] * t * t];
    }

    // ---- gambar
    var A = 1; // tembus pandang lapisan adegan (saat pergantian)
    function tulis(ctx, teks, gaya, x, y, rata, alpha, warna, lebarMaks) {
      alpha = alpha === undefined ? 1 : alpha;
      if (alpha <= 0.01) return;
      ctx.font = gaya[0]; ctx.fillStyle = warna || gaya[1];
      ctx.textBaseline = 'top'; ctx.textAlign = rata || 'left';
      if (lebarMaks && ctx.measureText(teks).width > lebarMaks) {
        while (teks.length > 1 && ctx.measureText(teks + '…').width > lebarMaks) teks = teks.slice(0, -1);
        teks += '…';
      }
      ctx.globalAlpha = A * batas(alpha, 0, 1);
      ctx.fillText(teks, x, y + 1.5);
      ctx.globalAlpha = A;
    }
    function potong(ctx, x, y, lebar, tinggi, isi) {
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, lebar, tinggi); ctx.clip(); isi(); ctx.restore();
    }

    function barisTab(ctx, W, aktif, dari, kemajuan) {
      var kiri = 10, slot = (W - 2 * kiri) / 4;
      garis(ctx, kiri, 26, W - kiri, 26, C.garis, 1);
      JUDUL.forEach(function (j, i) { tulis(ctx, j, i === aktif ? P.tabAktif : P.tabPasif, kiri + slot * (i + 0.5), 8, 'center'); });
      var x = kiri + slot * (dari + (aktif - dari) * kemajuan + 0.5);
      kotak(ctx, x - 14, 23.5, 28, 2.5, 1.25, C.utama);
    }

    function adeganKasir(ctx, u, nota, ar) {
      var c = u - GANTI, celah = 6;
      var lebarGrid = ar.w * 0.54, lebarUbin = (lebarGrid - celah) / 2, tinggiUbin = (ar.h - 2 * celah) / 3;
      function kotakUbin(j) { return { x: ar.l + (j % 2) * (lebarUbin + celah), y: ar.t + Math.floor(j / 2) * (tinggiUbin + celah), w: lebarUbin, h: tinggiUbin }; }
      function titikKetuk(r) { return [r.x + r.w * 0.62, r.y + r.h * 0.6]; }
      var tiba = 4 * SATUAN;
      nota.ubin.forEach(function (indeks, j) {
        var r = kotakUbin(j), i = -1;
        nota.barang.forEach(function (b, bi) { if (b.indeks === indeks) i = bi; });
        var terakhir = null;
        nota.ketukan.forEach(function (k) { if (k.barang === i && k.mulai <= c) terakhir = k; });
        var s = i >= 0 && terakhir ? c - terakhir.mulai : -1;
        skala(ctx, skalaTekan(s), r.x + r.w / 2, r.y + r.h / 2, function () {
          kotak(ctx, r.x, r.y, r.w, r.h, 8, C.kertas);
          tulis(ctx, KATALOG[indeks][0], P.tebal, r.x + 6, r.y + 6, 'left', 1, null, r.w - 12);
          tulis(ctx, ribuan(KATALOG[indeks][1]), P.redup, r.x + 6, r.y + 19);
          if (s >= 0 && s < 3 * SATUAN) {
            var q = maju(s, 0, 3 * SATUAN), tk = titikKetuk(r);
            potong(ctx, r.x, r.y, r.w, r.h, function () { lingkaran(ctx, tk[0], tk[1], 6 + 22 * q, 'rgba(230,225,230,' + 0.12 * (1 - q) + ')'); });
          }
        });
      });
      var kr = { x: ar.l + lebarGrid + celah * 1.5, y: ar.t };
      kr.w = ar.r - kr.x; kr.h = ar.b - kr.y;
      kotak(ctx, kr.x, kr.y, kr.w, kr.h, 10, C.kertas);
      var kx = kr.x + 7, kxKanan = kr.x + kr.w - 7;
      tulis(ctx, 'Keranjang', P.redup, kx, kr.y + 6);
      var yBaris = kr.y + 21, tinggiBaris = 13;
      nota.barang.forEach(function (b, i) {
        var pertama = nota.ketukan.filter(function (k) { return k.barang === i; })[0];
        var q = maju(c, pertama.mulai + tiba, 2 * SATUAN);
        if (q > 0) {
          var jumlah = Math.max(1, nota.ketukan.filter(function (k) { return k.barang === i && c >= k.mulai + tiba; }).length);
          var y = yBaris + i * tinggiBaris;
          tulis(ctx, jumlah + '× ' + b.nama, P.kecil, kx + 8 * (1 - q), y, 'left', q, null, kr.w * 0.6);
          tulis(ctx, ribuan(jumlah * b.harga), P.kecil, kxKanan, y, 'right', q);
        }
      });
      var total = 0;
      nota.ketukan.forEach(function (k) { total += nota.barang[k.barang].harga * maju(c, k.mulai + tiba, 3 * SATUAN); });
      var yTotal = kr.y + kr.h - 48;
      garis(ctx, kx, yTotal - 5, kxKanan, yTotal - 5, C.garis, 1);
      tulis(ctx, 'Total', P.redup, kx, yTotal + 1);
      tulis(ctx, ribuan(bulatkanRatus(total)), P.sedang, kxKanan, yTotal, 'right');
      var bayar = bayarKasir(nota.barang);
      var tb = { x: kx, y: kr.y + kr.h - 30, w: kxKanan - kx, h: 20 };
      var hilang = maju(c, bayar + 3 * SATUAN, 2 * SATUAN);
      if (hilang < 1) {
        skala(ctx, skalaTekan(c - bayar), tb.x + tb.w / 2, tb.y + tb.h / 2, function () {
          kotak(ctx, tb.x, tb.y, tb.w, tb.h, 6, w(C.utamaRgb, 1 - hilang));
          tulis(ctx, 'Bayar', P.tombol, tb.x + tb.w / 2, tb.y + 3.5, 'center', 1 - hilang);
          var s = c - bayar;
          if (s >= 0 && s < 3 * SATUAN) {
            var q = maju(s, 0, 3 * SATUAN);
            potong(ctx, tb.x, tb.y, tb.w, tb.h, function () { lingkaran(ctx, tb.x + tb.w / 2, tb.y + tb.h / 2, 4 + 30 * q, 'rgba(255,255,255,' + 0.25 * (1 - q) + ')'); });
          }
        });
      }
      var q1 = maju(c, bayar + 3 * SATUAN, 2 * SATUAN), q2 = maju(c, bayar + 4 * SATUAN, 2 * SATUAN);
      var y1 = tb.y - 2 + 6 * (1 - q1), y2 = tb.y + 10 + 6 * (1 - q2);
      tulis(ctx, 'Tunai', P.redup, kx, y1, 'left', q1);
      tulis(ctx, ribuan(nota.tunai), P.kecil, kxKanan, y1, 'right', q1);
      tulis(ctx, 'Kembali', P.tebal, kx, y2, 'left', q2, C.sukses);
      tulis(ctx, ribuan(nota.tunai - nota.total), P.tebal, kxKanan, y2, 'right', q2, C.sukses);
      // Keping "+1" melengkung dari ubin ke barisnya di keranjang.
      nota.ketukan.forEach(function (k) {
        var s = c - k.mulai - SATUAN;
        if (s < 0 || s > tiba) return;
        var b = nota.barang[k.barang];
        var dari = titikKetuk(kotakUbin(nota.ubin.indexOf(b.indeks)));
        var ke = [kx + 10, yBaris + k.barang * tinggiBaris + 6];
        var kendali = [(dari[0] + ke[0]) / 2, Math.min(dari[1], ke[1]) - 26];
        var pos = busur(dari, kendali, ke, MASUK(s / tiba));
        var a = 1 - maju(s, 3 * SATUAN, SATUAN);
        skala(ctx, 1 - 0.3 * maju(s, 2 * SATUAN, 2 * SATUAN), pos[0], pos[1], function () {
          kotak(ctx, pos[0] - 11, pos[1] - 6.5, 22, 13, 6.5, w(C.utamaRgb, a));
          tulis(ctx, '+1', P.miniTebal, pos[0], pos[1] - 5, 'center', a, C.diAtasUtama);
        });
      });
    }

    function bentukKertas(ctx, x, atas, lebar, tinggi, gerigiBawah, gerigi) {
      var gigi = Math.max(1, Math.floor(lebar / (gerigi * 2))), langkah = lebar / gigi, bawah = atas + tinggi, i;
      ctx.beginPath();
      ctx.moveTo(x, atas + gerigi);
      for (i = 0; i < gigi; i++) { ctx.lineTo(x + langkah * (i + 0.5), atas); ctx.lineTo(x + langkah * (i + 1), atas + gerigi); }
      if (gerigiBawah) {
        ctx.lineTo(x + lebar, bawah - gerigi);
        for (i = gigi - 1; i >= 0; i--) { ctx.lineTo(x + langkah * (i + 0.5), bawah); ctx.lineTo(x + langkah * i, bawah - gerigi); }
      } else {
        ctx.lineTo(x + lebar, bawah); ctx.lineTo(x, bawah);
      }
      ctx.closePath();
    }
    function adeganStruk(ctx, W, H, u, nota) {
      var t = u - GANTI - 2 * SATUAN, selesai = lamaCetak(nota.kelompok) + TAHAN_STRUK;
      var tSobek = t >= selesai ? t - selesai : -1;
      var padX = 9, tepiAtas = 7, gerigi = 2.5, tinggiBaris = 10.5;
      ctx.font = '400 9px ' + MONO;
      var lebarTeks = ctx.measureText('0'.repeat(LEBAR_STRUK)).width;
      var lebarKertas = lebarTeks + padX * 2, xKertas = (W - lebarKertas) / 2;
      var tinggiPrinter = 22, celahY = H - tinggiPrinter;
      var keluar = barisKeluar(t, nota.kelompok);
      var panjang = tepiAtas * Math.min(keluar, 1) + keluar * tinggiBaris;
      var sobek = tSobek >= ANTISIPASI, geserY;
      if (tSobek < 0) geserY = 0;
      else if (tSobek < ANTISIPASI) geserY = 2 * MASUK(tSobek / ANTISIPASI);
      else geserY = 2 - PERGI(batas((tSobek - ANTISIPASI) / KELUAR, 0, 1)) * (celahY + 6);
      var bawahKertas = celahY + geserY, atasKertas = bawahKertas - panjang;
      if (panjang > gerigi * 2 && bawahKertas > 0) {
        potong(ctx, -50, -50, W + 100, celahY + 50, function () {
          ctx.save(); ctx.translate(1, 1.5);
          bentukKertas(ctx, xKertas, atasKertas, lebarKertas, panjang, sobek, gerigi);
          ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
          bentukKertas(ctx, xKertas, atasKertas, lebarKertas, panjang, sobek, gerigi);
          ctx.fillStyle = C.kertas; ctx.fill();
          ctx.strokeStyle = 'rgba(230,225,230,.14)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          nota.struk.forEach(function (baris, i) {
            ctx.font = (baris[1] === 'tebal' ? '700 ' : '400 ') + '9px ' + MONO;
            ctx.fillStyle = baris[1] === 'redup' ? C.redup : C.tinta;
            ctx.fillText(baris[0], xKertas + padX, atasKertas + tepiAtas + i * tinggiBaris + tinggiBaris / 2);
          });
        });
      }
      var pecahan = keluar - Math.floor(keluar);
      var getar = pecahan > 0 ? Math.sin(Math.PI * pecahan) * 0.6 : 0;
      var atasPrinter = celahY + getar, lebarPrinter = lebarKertas + 30, xPrinter = (W - lebarPrinter) / 2;
      kotak(ctx, xPrinter, atasPrinter, lebarPrinter, tinggiPrinter + 10, 8, C.badan);
      kotak(ctx, xKertas - 4, atasPrinter - 1, lebarKertas + 8, 3, 1.5, C.celah);
      lingkaran(ctx, xPrinter + lebarPrinter - 12, atasPrinter + tinggiPrinter / 2 + 1, 2.5, C.sukses);
    }

    function adeganStok(ctx, u, nota, ar) {
      var c = u - GANTI, lebar = Math.min(ar.w, 270), tinggiBaris = 22;
      var tinggi = 26 + nota.barang.length * tinggiBaris + 4;
      var x0 = ar.l + ar.w / 2 - lebar / 2, y0 = ar.t + Math.max(0, (ar.h - tinggi) / 2);
      kotak(ctx, x0, y0, lebar, tinggi, 10, C.kertas);
      var xNama = x0 + 10, xAngka = x0 + lebar - 10;
      tulis(ctx, 'Stok barang', P.tebal, xNama, y0 + 8);
      tulis(ctx, 'Sisa', P.redup, xAngka, y0 + 8, 'right');
      nota.barang.forEach(function (b, i) {
        var muncul = maju(c, i * SATUAN, 2 * SATUAN);
        if (muncul <= 0) return;
        var yb = y0 + 26 + i * tinggiBaris, geser = 6 * (1 - muncul);
        ctx.globalAlpha = A * muncul; garis(ctx, xNama, yb, xAngka, yb, C.garis, 1); ctx.globalAlpha = A;
        var g = gulirStok(i), q = maju(c, g, 3 * SATUAN);
        var sebelum = nota.stokSebelum[i], sesudah = sebelum - b.jumlah, menipis = sesudah <= BATAS_MENIPIS;
        var yTeks = yb + 6 + geser;
        tulis(ctx, b.nama, P.kecil, xNama, yTeks, 'left', muncul, null, lebar - 110);
        tulis(ctx, '−' + b.jumlah, P.redup, xAngka - 26, yTeks, 'right', maju(c, g, 2 * SATUAN));
        potong(ctx, xAngka - 22, yb + 2, 24, tinggiBaris - 3, function () {
          tulis(ctx, String(sebelum), P.sedang, xAngka, yb + 4 + geser - 10 * q, 'right', muncul * (1 - q));
          tulis(ctx, String(sesudah), P.sedang, xAngka, yb + 4 + 10 * (1 - q), 'right', q, menipis ? C.amber : null);
        });
        if (menipis) {
          var qb = maju(c, g + 4 * SATUAN, 2 * SATUAN);
          if (qb > 0) {
            ctx.font = P.miniTebal[0];
            var lw = ctx.measureText('Menipis').width + 10, lh = 7.5 * 1.35 + 4;
            var kanan = xAngka - 44, atas = yb + (tinggiBaris - lh) / 2;
            skala(ctx, 0.96 + 0.04 * qb, kanan - lw / 2, atas + lh / 2, function () {
              ctx.globalAlpha = A * qb; kotak(ctx, kanan - lw, atas, lw, lh, lh / 2, C.amberLatar); ctx.globalAlpha = A;
              tulis(ctx, 'Menipis', P.miniTebal, kanan - lw + 5, atas + 0.5, 'left', qb, C.amberTeks);
            });
          }
        }
      });
    }

    function grafikBatang(ctx, r, omzet, tambah, kemajuan, skalaNilai, jam) {
      var m = omzet.length;
      if (!m) return;
      var slot = r.w / m, lebarBatang = slot * 0.62;
      garis(ctx, r.x, r.y + r.h, r.x + r.w, r.y + r.h, C.garis, 1);
      omzet.forEach(function (v, i) {
        var jamIni = i === m - 1;
        var nilai = v + (jamIni ? tambah * kemajuan : 0), h = r.h * (nilai / skalaNilai);
        var x = r.x + slot * i + (slot - lebarBatang) / 2;
        if (h > 0.5) kotak(ctx, x, r.y + r.h - h, lebarBatang, h, Math.min(2, lebarBatang / 2), w(C.utamaRgb, jamIni ? 1 : 0.35));
        if (jam) tulis(ctx, dua(jam[i]), P.mini, x + lebarBatang / 2, r.y + r.h + 2, 'center');
      });
    }
    function adeganLaporan(ctx, u, nota, ar) {
      var c = u - GANTI, tumbuh = maju(c, 3 * SATUAN, 6 * SATUAN), tiba = maju(c, 16 * SATUAN, 3 * SATUAN);
      var akhir = nota.omzetSebelum.length - 1;
      var skalaNilai = Math.max(1, Math.max.apply(null, nota.omzetSebelum.map(function (v, i) { return i === akhir ? v + nota.total : v; }))) * 1.15;
      var hariSebelum = nota.omzetSebelum.reduce(function (s, v) { return s + v; }, 0);
      var tablet = { x: ar.l + 2, y: ar.t + 2 };
      tablet.w = ar.l + ar.w * 0.6 - tablet.x; tablet.h = ar.b - 14 - tablet.y;
      kotak(ctx, tablet.x, tablet.y, tablet.w, tablet.h, 9, C.badan);
      var ly = { x: tablet.x + 4, y: tablet.y + 4, w: tablet.w - 8, h: tablet.h - 8 };
      kotak(ctx, ly.x, ly.y, ly.w, ly.h, 5, C.kertas);
      tulis(ctx, 'Penjualan hari ini', P.redup, ly.x + 7, ly.y + 5, 'left', 1, null, ly.w - 14);
      tulis(ctx, 'Rp ' + ribuan(bulatkanRatus(hariSebelum + nota.total * tumbuh)), P.angka, ly.x + 7, ly.y + 16, 'left', 1, null, ly.w - 14);
      grafikBatang(ctx, { x: ly.x + 7, y: ly.y + 38, w: ly.w - 14, h: ly.h - 50 }, nota.omzetSebelum, nota.total, tumbuh, skalaNilai, hari.jam);
      tulis(ctx, 'Kasir', P.redup, tablet.x + tablet.w / 2, tablet.y + tablet.h + 2, 'center');
      var lebarHp = Math.min(ar.w * 0.2, 56), tinggiHp = Math.min(tablet.h * 0.95, lebarHp * 1.9);
      var hp = { x: ar.r - 4 - lebarHp, y: tablet.y + tablet.h / 2 - tinggiHp / 2, w: lebarHp, h: tinggiHp };
      kotak(ctx, hp.x, hp.y, hp.w, hp.h, 8, C.badan);
      var lh = { x: hp.x + 3, y: hp.y + 3, w: hp.w - 6, h: hp.h - 6 };
      kotak(ctx, lh.x, lh.y, lh.w, lh.h, 5, C.kertas);
      tulis(ctx, ribuan(bulatkanRatus(hariSebelum + nota.total * tiba)), P.miniTebal, lh.x + lh.w / 2, lh.y + 6, 'center', 1, null, lh.w - 4);
      grafikBatang(ctx, { x: lh.x + 4, y: lh.y + 20, w: lh.w - 8, h: lh.h - 26 }, nota.omzetSebelum, nota.total, tiba, skalaNilai, null);
      tulis(ctx, 'HP pemilik', P.redup, hp.x + hp.w / 2, tablet.y + tablet.h + 2, 'center');
      var s = c - 12 * SATUAN;
      if (s >= 0 && s <= 4 * SATUAN) {
        var dari = [tablet.x + tablet.w, tablet.y + tablet.h / 2], ke = [hp.x, hp.y + hp.h / 2];
        var pos = busur(dari, [(dari[0] + ke[0]) / 2, dari[1] - 18], ke, MASUK(s / (4 * SATUAN)));
        var a = maju(s, 0, SATUAN) * (1 - maju(s, 3 * SATUAN, SATUAN));
        kotak(ctx, pos[0] - 5, pos[1] - 3.5, 10, 7, 2, w(C.utamaRgb, a));
      }
    }

    function gambarAdegan(ctx, W, H, adegan, u, data, ar) {
      if (adegan === 0) adeganKasir(ctx, u, data, ar);
      else if (adegan === 1) adeganStruk(ctx, W, H, u, data);
      else if (adegan === 2) adeganStok(ctx, u, data, ar);
      else adeganLaporan(ctx, u, data, ar);
    }

    var waktu = 0, siklus = 0, adegan = animasi ? 0 : 1, mulaiAdegan = 0, adeganKeluar = -1, siklusKeluar = 0, uKeluar = 0;
    function pindah() {
      adeganKeluar = adegan; siklusKeluar = siklus; uKeluar = waktu - mulaiAdegan;
      if (adegan === 3) { adegan = 0; siklus++; } else adegan++;
      mulaiAdegan = waktu;
    }
    return {
      tinggiDesain: 220,
      latar: '#1e1e22',
      langkah: function (dt) {
        waktu += dt;
        if (waktu - mulaiAdegan >= durasiAdegan(adegan, nota(siklus).barang)) pindah();
      },
      ketuk: function () {
        var u = waktu - mulaiAdegan;
        if (u < GANTI) return;
        var lengkap = selesaiIsi(adegan, nota(siklus).barang);
        if (u < lengkap) mulaiAdegan = waktu - lengkap; else pindah();
      },
      gambar: function (ctx, W, H) {
        var data = nota(siklus);
        var u = animasi ? waktu - mulaiAdegan : GANTI + 2 * SATUAN + lamaCetak(data.kelompok);
        var ar = { l: 10, t: 32, r: W - 10, b: H - 10 };
        ar.w = ar.r - ar.l; ar.h = ar.b - ar.t;
        var masuk = adeganKeluar < 0 ? 1 : MASUK(batas(u / GANTI, 0, 1));
        A = 1; ctx.globalAlpha = 1;
        barisTab(ctx, W, adegan, adeganKeluar < 0 ? adegan : adeganKeluar, masuk);
        potong(ctx, -50, 27, W + 100, H, function () {
          function lapis(alpha, dx, adg, uu, dt) {
            if (alpha <= 0.001) return;
            ctx.save(); A = alpha; ctx.globalAlpha = alpha; ctx.translate(dx, 0);
            gambarAdegan(ctx, W, H, adg, uu, dt, ar);
            ctx.restore(); A = 1;
          }
          if (adeganKeluar >= 0 && u < GANTI) {
            var pergi = PERGI(u / GANTI);
            lapis(1 - pergi, -16 * pergi, adeganKeluar, uKeluar, nota(siklusKeluar));
          }
          lapis(masuk, 16 * (1 - masuk), adegan, u, data);
        });
      },
    };
  };

  // ================================================================== MG Player Pro
  // Piringan hitam berputar 33⅓ rpm dengan lengan jarum, equalizer memantul, not musik melayang.
  // Ketuk = scratch (putaran cepat lalu melambat).
  ADEGAN.player = function (aksen) {
    var PUTIH = [255, 255, 255], KEDUA = rgb('#cac1e7'), KETIGA = rgb('#eeb8cb'), TINTA = rgb('#e6e1e8');
    var BATANG_EQ = 9;
    var waktu = 0, sudut = 0, scratch = 0;
    function not(ctx, x, y, warna, alpha, ganda) {
      var c = w(warna, alpha), kw = 9, kh = 7;
      oval(ctx, x - kw / 2, y - kh / 2, kw, kh); ctx.fillStyle = c; ctx.fill();
      var ax = x + kw / 2 - 1, ay = y - 18;
      garis(ctx, ax, y, ax, ay, c, 1.8, 'round');
      if (ganda) {
        var x2 = x + 12, y2 = y - 3;
        oval(ctx, x2 - kw / 2, y2 - kh / 2, kw, kh); ctx.fillStyle = c; ctx.fill();
        var ax2 = x2 + kw / 2 - 1, ay2 = y2 - 18;
        garis(ctx, ax2, y2, ax2, ay2, c, 1.8, 'round');
        garis(ctx, ax, ay, ax2, ay2, c, 3, 'round');
      } else {
        garis(ctx, ax, ay, ax + 6, ay + 6, c, 2, 'round');
      }
    }
    return {
      latar: 'linear-gradient(180deg,' + w(campur(aksen, [16, 15, 20], 0.55)) + ',#1c1b20)',
      langkah: function (dt) {
        waktu += dt;
        sudut = (sudut + (200 + scratch) * dt) % 360;
        scratch = Math.max(0, scratch - scratch * 2.2 * dt);
      },
      ketuk: function () { scratch = 1100; },
      gambar: function (ctx, W, H) {
        var t = waktu, r = H * 0.40, cx = W * 0.30, cy = H / 2;
        lingkaran(ctx, cx, cy + 3, r * 1.04, 'rgba(0,0,0,.18)');
        lingkaran(ctx, cx, cy, r, 'rgba(0,0,0,.92)');
        for (var k = 1; k <= 6; k++) cincin(ctx, cx, cy, r * (0.45 + k * 0.085), w(PUTIH, 0.07 + (k % 2) * 0.04), 1);
        putar(ctx, sudut, cx, cy, function () {
          juring(ctx, cx, cy, r * 0.95, -30, 38); ctx.fillStyle = w(PUTIH, 0.16); ctx.fill();
          juring(ctx, cx, cy, r * 0.95, 150, 30); ctx.fillStyle = w(PUTIH, 0.10); ctx.fill();
          lingkaran(ctx, cx, cy, r * 0.34, w(aksen));
          juring(ctx, cx, cy, r * 0.34, -90, 120); ctx.fillStyle = w(KEDUA); ctx.fill();
          lingkaran(ctx, cx, cy - r * 0.2, r * 0.06, w(PUTIH, 0.9));
        });
        lingkaran(ctx, cx, cy, r * 0.05, '#000');
        // Lengan jarum, berayun sedikit saat scratch.
        var poX = cx + r * 1.05, poY = cy - r * 0.92;
        var sudutLengan = 28 + (scratch / 1100) * 6 * Math.sin(t * 30);
        putar(ctx, sudutLengan, poX, poY, function () {
          var uy = poY + r * 1.25;
          garis(ctx, poX, poY, poX, uy, w(PUTIH, 0.9), 6, 'round');
          garis(ctx, poX, poY, poX, uy, w(aksen), 3.5, 'round');
          kotak(ctx, poX - 6, poY + r * 1.20 - 1, 12, 16, 3, w(PUTIH, 0.9));
          kotak(ctx, poX - 5, poY + r * 1.20, 10, 14, 2, w(KEDUA));
          lingkaran(ctx, poX, poY, 9, w(aksen));
          lingkaran(ctx, poX, poY, 3.5, w(PUTIH));
        });
        // Equalizer
        var kiriEq = W * 0.60, lebarEq = W * 0.34, lebarBatang = lebarEq / (BATANG_EQ * 1.6), dasar = H * 0.82;
        var g = ctx.createLinearGradient(0, dasar - H * 0.62, 0, dasar);
        g.addColorStop(0, w(KETIGA)); g.addColorStop(1, w(aksen));
        for (var i = 0; i < BATANG_EQ; i++) {
          var nilai;
          if (animasi) {
            var a = Math.abs(Math.sin(t * (3.1 + i * 0.37) + i * 1.3));
            var b = Math.abs(Math.sin(t * (1.7 + i * 0.21) + i * 0.7));
            nilai = (0.25 + 0.75 * (0.6 * a + 0.4 * b)) * Math.min(1 + scratch / 2500, 1.35);
          } else nilai = 0.3 + 0.5 * Math.abs(Math.sin(i * 1.1));
          var tinggi = Math.min(H * 0.62 * nilai, H * 0.72);
          kotak(ctx, kiriEq + i * lebarBatang * 1.6, dasar - tinggi, lebarBatang, tinggi, lebarBatang / 2, g);
        }
        garis(ctx, kiriEq - 4, dasar + 3, kiriEq + lebarEq, dasar + 3, w(TINTA, 0.2), 2, 'round');
        if (animasi) {
          for (var n = 0; n < 4; n++) {
            var periode = 3.2 + n * 0.5, f = ((t / periode) + n * 0.27) % 1;
            var ax0 = cx + r * 0.6, ay0 = cy - r * 0.2;
            var px = ax0 + W * 0.22 * f + Math.sin(f * 9 + n) * 6, py = ay0 - H * 0.55 * f;
            var al = f < 0.15 ? f / 0.15 : 1 - (f - 0.15) / 0.85;
            not(ctx, px, py, n % 2 === 0 ? aksen : KETIGA, al, n % 2 === 1);
          }
        }
      },
    };
  };

  // ================================================================== MG Service
  // Dua roda gigi saling mengait berputar di atas garis jalan yang bergerak. Ketuk = ngegas.
  ADEGAN.service = function (aksen) {
    var TINTA = rgb('#e6e6e8'), GIGI_BESAR = 12, GIGI_KECIL = 8;
    var sudut = 0, dorongan = 0, jalan = 0;
    function rodaGigi(ctx, cx, cy, r, gigi, modul, warna, lubang) {
      var ujung = r + modul * 0.95, akar = r - modul * 1.15, pitch = TAU / gigi;
      ctx.beginPath();
      for (var k = 0; k < gigi; k++) {
        var a = k * pitch;
        [[akar, a - pitch * 0.30], [ujung, a - pitch * 0.17], [ujung, a + pitch * 0.17], [akar, a + pitch * 0.30]].forEach(function (p, i) {
          var x = cx + p[0] * Math.cos(p[1]), y = cy + p[0] * Math.sin(p[1]);
          if (k === 0 && i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        var b = a + pitch * 0.70;
        ctx.lineTo(cx + akar * Math.cos(b), cy + akar * Math.sin(b));
      }
      ctx.closePath(); ctx.fillStyle = warna; ctx.fill();
      // Lubang di antara ruji dan poros dibolongi, latar kartu terlihat lewat lubangnya.
      ctx.save(); ctx.globalCompositeOperation = 'destination-out';
      for (var j = 0; j < 4; j++) {
        var s = j * Math.PI / 2 + Math.PI / 4;
        lingkaran(ctx, cx + r * 0.66 * Math.cos(s), cy + r * 0.66 * Math.sin(s), r * 0.10, '#000');
      }
      lingkaran(ctx, cx, cy, lubang, '#000');
      ctx.restore();
    }
    return {
      latar: gradasiTegak(aksen, 0.12, 0.03),
      langkah: function (dt) {
        var kecepatan = 32 + dorongan;
        sudut = (sudut + kecepatan * dt) % 360;
        jalan = (jalan + kecepatan * 1.6 * dt) % 1000;
        dorongan = Math.max(0, dorongan - dorongan * 1.8 * dt);
      },
      ketuk: function () { dorongan = Math.min(900, dorongan + 420); },
      gambar: function (ctx, W, H) {
        // Jalan: garis tengah putus-putus bergeser ke kiri + garis kecepatan.
        var y = H - 14, panjang = 18, langkah = 32, geser = jalan % langkah;
        garis(ctx, 0, y + 7, W, y + 7, w(aksen, 0.18), 2);
        for (var x = -geser; x < W; x += langkah) garis(ctx, x, y, x + panjang, y, w(aksen, 0.45), 3, 'round');
        for (var i = 0; i <= 2; i++) {
          var yy = H * (0.30 + i * 0.17), awal = (jalan * (1.3 + i * 0.4)) % (W * 0.5);
          garis(ctx, W * 0.5 - awal, yy, W * 0.5 - awal - 26, yy, w(aksen, 0.16), 2, 'round');
        }
        // Roda gigi: modul sama supaya giginya mengait; yang kecil berputar berlawanan, 12/8 kali lebih cepat.
        var modul = 3, rBesar = modul * GIGI_BESAR, rKecil = modul * GIGI_KECIL;
        var bx = W / 2 - 22, by = H / 2 + 6, arah = -30 * DERAJAT, jarak = rBesar + rKecil;
        var kx = bx + jarak * Math.cos(arah), ky = by + jarak * Math.sin(arah);
        var sudutKecil = -sudut * GIGI_BESAR / GIGI_KECIL + (-30 + 180 + 360 / GIGI_KECIL / 2);
        putar(ctx, sudut, bx, by, function () { rodaGigi(ctx, bx, by, rBesar, GIGI_BESAR, modul, w(aksen), rBesar * 0.45); });
        cincin(ctx, bx, by, rBesar * 0.45, w(aksen, 0.35), 1.5);
        putar(ctx, sudutKecil, kx, ky, function () { rodaGigi(ctx, kx, ky, rKecil, GIGI_KECIL, modul, w(TINTA, 0.55), rKecil * 0.38); });
        cincin(ctx, kx, ky, rKecil * 0.38, w(TINTA, 0.55 * 0.35), 1.5);
        ctx.font = '800 17px ' + POPPINS; ctx.fillStyle = w(aksen); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';
        ctx.fillText('MG', bx, by + 1);
        if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      },
    };
  };

  // ================================================================== MG Router
  // Router memancarkan gelombang WiFi, paket data mengalir ke empat perangkat dan kembali, lalu
  // prompt RouterOS mengetik sendiri. Ketuk = semburan paket.
  ADEGAN.router = function () {
    var MERAH = rgb('#E6453C'), HIJAU = rgb('#1F9D55'), GARIS = rgb('#e6e6e8'), HIJAU_PROMPT = '#7CE38B';
    var PROMPT = '[admin@MekanikGambut] > /system identity print';
    var waktu = 0, semburan = 0, jam = 0;
    var TINGGI_PROMPT = 30;
    function ikonRouter(ctx, cx, cy, ukuran) {
      var x0 = cx - ukuran / 2, y0 = cy - ukuran / 2, s = ukuran, badanAtas = y0 + s * 0.45, tebal = s * 0.06;
      jalurKotak(ctx, x0 + s * 0.08, badanAtas, s * 0.84, s * 0.4, s * 0.1);
      ctx.strokeStyle = w(GARIS); ctx.lineWidth = tebal; ctx.stroke();
      garis(ctx, x0 + s * 0.25, badanAtas, x0 + s * 0.18, y0 + s * 0.12, w(GARIS), tebal, 'round');
      garis(ctx, x0 + s * 0.75, badanAtas, x0 + s * 0.82, y0 + s * 0.12, w(GARIS), tebal, 'round');
      [0.38, 0.5, 0.62].forEach(function (x) { lingkaran(ctx, x0 + s * x, badanAtas + s * 0.2, s * 0.05, w(MERAH)); });
    }
    return {
      latar: gradasiTegak(MERAH, 0.20, 0.02),
      langkah: function (dt) {
        waktu += dt * (1 + semburan * 2.5);
        semburan = Math.max(0, semburan - dt * 0.9);
        jam += dt;
      },
      ketuk: function () { semburan = 1; },
      gambar: function (ctx, W, H) {
        var Hn = H - TINGGI_PROMPT, cx = W / 2, cy = Hn / 2, maks = Hn * 0.48;
        if (animasi) {
          for (var i = 0; i < 3; i++) {
            var f = ((waktu * 0.45) + i / 3) % 1;
            cincin(ctx, cx, cy, maks * (0.35 + 0.65 * f), w(MERAH, (1 - f) * (0.35 + semburan * 0.3)), 2);
          }
        } else {
          cincin(ctx, cx, cy, maks * 0.9, w(MERAH, 0.18), 2);
          cincin(ctx, cx, cy, maks * 0.6, w(MERAH, 0.32), 2);
        }
        var dx = W * 0.36, dy = Hn * 0.30, jari = 30;
        var simpul = [[cx - dx, cy - dy], [cx + dx, cy - dy], [cx - dx, cy + dy], [cx + dx, cy + dy]];
        function tepi(s) { var vx = s[0] - cx, vy = s[1] - cy, d = Math.sqrt(vx * vx + vy * vy); return [cx + vx * jari / d, cy + vy * jari / d]; }
        ctx.save(); ctx.setLineDash([5, 5]); ctx.lineDashOffset = animasi ? -waktu * 30 : 0;
        simpul.forEach(function (s) { var e = tepi(s); garis(ctx, e[0], e[1], s[0], s[1], w(GARIS, 0.22), 2, 'round'); });
        ctx.restore();
        if (animasi) {
          var jumlah = semburan > 0.05 ? 3 : 1;
          simpul.forEach(function (s, i) {
            for (var k = 0; k < jumlah; k++) {
              var x = waktu * 0.55 + i * 0.23 + k / 3, f = x % 1;
              var keluar = (Math.floor(x) + i) % 2 === 0;
              var dari = keluar ? tepi(s) : s, ke = keluar ? s : tepi(s);
              var px = dari[0] + (ke[0] - dari[0]) * f, py = dari[1] + (ke[1] - dari[1]) * f, c = keluar ? MERAH : HIJAU;
              lingkaran(ctx, px, py, 6, w(c, 0.25)); lingkaran(ctx, px, py, 3, w(c));
            }
          });
        }
        simpul.forEach(function (s, i) {
          var lebar = 18, tinggi = 28, kx = s[0] - lebar / 2, ky = s[1] - tinggi / 2;
          kotak(ctx, kx, ky, lebar, tinggi, 5, w(GARIS, 0.10));
          jalurKotak(ctx, kx, ky, lebar, tinggi, 5); ctx.strokeStyle = w(GARIS, 0.55); ctx.lineWidth = 1.8; ctx.stroke();
          var nyala = animasi ? 0.5 + 0.5 * Math.sin(waktu * 4 + i * 1.7) : 1;
          lingkaran(ctx, s[0], s[1] + tinggi / 2 - 5, 2.6, w(HIJAU, 0.35 + 0.65 * nyala));
          garis(ctx, s[0] - 4, ky + 5, s[0] + 4, ky + 5, w(GARIS, 0.35), 1.5, 'round');
        });
        lingkaran(ctx, cx, cy, jari, w(MERAH, 0.10));
        cincin(ctx, cx, cy, jari, w(MERAH, 0.35), 1.5);
        ikonRouter(ctx, cx, cy, 46);
        // Prompt RouterOS yang mengetik sendiri (0,6 dtk diam, 45 md per huruf, 4,2 dtk diam).
        ctx.fillStyle = '#17151A'; ctx.fillRect(0, Hn, W, TINGGI_PROMPT);
        var siklus = 0.6 + PROMPT.length * 0.045 + 4.2, p = jam % siklus;
        var banyak = !animasi ? PROMPT.length : p < 0.6 ? 0 : Math.min(PROMPT.length, Math.floor((p - 0.6) / 0.045) + 1);
        var kursor = !animasi || (jam % 1) < 0.5 ? '▌' : ' ';
        var ukuran = Math.min(11.5, (W - 24) / ((PROMPT.length + 1) * 0.62));
        ctx.font = '400 ' + ukuran + 'px ' + MONO; ctx.fillStyle = HIJAU_PROMPT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(PROMPT.slice(0, banyak) + kursor, 12, Hn + TINGGI_PROMPT / 2);
      },
    };
  };

  // ================================================================== MG Parents
  // Logo (HP orang tua) mengirim perintah ke empat HP anak: kunci (oranye) = layar bergembok,
  // buka (hijau) = layar menyala. Cincin = jam 24 jam, jam boleh pakai 06:00–21:00; jarum satu
  // jam per detik, di luar jam boleh pakai semua HP terkunci. Ketuk = percepat.
  ADEGAN.parents = function (aksen) {
    var KUNCI = rgb('#ffb870'), BUKA = rgb('#9be07a'), BADAN = rgb('#e6e6e8'), LAYAR = rgb('#17171a');
    var JUMLAH_HP = 4, TIBA = 0.45, MULAI_BOLEH = 6, SELESAI_BOLEH = 21;
    var POSISI_HP = [[0.12, 0.30], [0.88, 0.72], [0.12, 0.72], [0.88, 0.30]];
    function periode(i) { return 2.6 + i * 0.37; }
    function geserFase(i) { return (i * 0.29) % 1; }
    function perintahKunci(i, k) { return floorMod(k + i, 2) === 0; }
    function hitungTerkirim(t) {
      var n = 0;
      for (var i = 0; i < JUMLAH_HP; i++) n += Math.max(0, Math.floor(t / periode(i) + geserFase(i) - TIBA) + 1);
      return n;
    }
    function denyutKirim(t) {
      var maks = 0;
      for (var i = 0; i < JUMLAH_HP; i++) {
        var s = t / periode(i) + geserFase(i), f = s - Math.floor(s);
        if (f < 0.1) maks = Math.max(maks, 1 - f / 0.1);
      }
      return maks;
    }
    var logo = {
      kotak: new Path2D('M24,0 L84,0 A24,24 0 0,1 108,24 L108,84 A24,24 0 0,1 84,108 L24,108 A24,24 0 0,1 0,84 L0,24 A24,24 0 0,1 24,0 Z'),
      perisai: new Path2D('M54,25 C60.5,29.5 68.5,31.8 76,31.8 L76,51 C76,66 66,76.5 54,82 C42,76.5 32,66 32,51 L32,31.8 C39.5,31.8 47.5,29.5 54,25 Z'),
      centang: new Path2D('M49.2,48.4 L54,52.6 L59.6,44.6'),
    };
    function gambarLogo(ctx, cx, cy, ukuran) {
      ctx.save(); ctx.translate(cx - ukuran / 2, cy - ukuran / 2); ctx.scale(ukuran / 108, ukuran / 108);
      var g = ctx.createLinearGradient(0, 0, 108, 108);
      g.addColorStop(0, '#1BB5A3'); g.addColorStop(1, '#0A6A7C');
      ctx.fillStyle = g; ctx.fill(logo.kotak);
      ctx.translate(54, 53.5); ctx.scale(1.12, 1.12); ctx.translate(-54, -53.5);
      ctx.fillStyle = '#fff'; ctx.fill(logo.perisai);
      lingkaran(ctx, 54, 52.5, 15, '#0C7C78');
      cincin(ctx, 54, 52.5, 12.6, 'rgba(255,255,255,.35)', 0.9);
      [[54, 42.6], [63.9, 52.5], [54, 62.4], [44.1, 52.5]].forEach(function (p) { lingkaran(ctx, p[0], p[1], 1.25, '#fff'); });
      ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(logo.centang);
      lingkaran(ctx, 54, 52.6, 1.1, '#fff');
      ctx.restore();
    }
    function gambarHp(ctx, cx, cy, lw, lh, terkunci) {
      var x = cx - lw / 2, y = cy - lh / 2, tepi = 2.5, warna = terkunci ? KUNCI : BUKA;
      kotak(ctx, x, y, lw, lh, 5, w(BADAN, 0.85));
      var lx = x + tepi, ly = y + tepi * 1.6, lebar = lw - tepi * 2, tinggi = lh - tepi * 3.2;
      kotak(ctx, lx, ly, lebar, tinggi, 2.5, w(LAYAR));
      kotak(ctx, lx, ly, lebar, tinggi, 2.5, w(warna, 0.22));
      if (terkunci) {
        var gw = 9, gh = 7, atas = cy - gh / 2 + 2, r = 3;
        ctx.beginPath(); ctx.arc(cx, atas, r, Math.PI, 0); ctx.strokeStyle = w(warna); ctx.lineWidth = 1.6; ctx.stroke();
        kotak(ctx, cx - gw / 2, atas, gw, gh, 1.5, w(warna));
      } else {
        var s = 5, jarak = 2;
        for (var b = 0; b <= 1; b++) for (var k = 0; k <= 1; k++) {
          kotak(ctx, cx - s - jarak / 2 + k * (s + jarak), cy - s - jarak / 2 + b * (s + jarak), s, s, 1.5, w(warna, 0.85));
        }
      }
    }
    var waktu = 1.7, cepat = 0;
    return {
      latar: gradasiTegak(aksen, 0.13, 0.03),
      langkah: function (dt) {
        waktu += dt * (1 + cepat * 2.5);
        cepat = Math.max(0, cepat - dt * 0.6);
      },
      ketuk: function () { cepat = 1; },
      gambar: function (ctx, W, H) {
        var t = waktu, cx = W / 2, cy = H / 2, rLogo = 33, rJam = H * 0.40, tebal = 5, lebarHp = 22, tinggiHp = 38;
        var cahaya = ctx.createRadialGradient(cx, cy, 0, cx, cy, rJam * 1.15);
        cahaya.addColorStop(0, w(aksen, 0.20)); cahaya.addColorStop(1, w(aksen, 0));
        lingkaran(ctx, cx, cy, rJam * 1.15, cahaya);
        var mulai = -90 + MULAI_BOLEH * 15, sapu = (SELESAI_BOLEH - MULAI_BOLEH) * 15;
        ctx.lineCap = 'round'; ctx.lineWidth = tebal;
        ctx.beginPath(); ctx.arc(cx, cy, rJam, (mulai + 3) * DERAJAT, (mulai + sapu - 3) * DERAJAT); ctx.strokeStyle = w(aksen, 0.35); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, rJam, (mulai + sapu + 3) * DERAJAT, (mulai + 360 - 3) * DERAJAT); ctx.strokeStyle = w(KUNCI, 0.30); ctx.stroke();
        for (var h = 0; h < 24; h++) {
          var sd = (-90 + h * 15) * DERAJAT, ax = Math.cos(sd), ay = Math.sin(sd), utama = h % 6 === 0;
          var rl = rJam - tebal, pj = utama ? 6 : 3;
          garis(ctx, cx + ax * rl, cy + ay * rl, cx + ax * (rl - pj), cy + ay * (rl - pj), w(aksen, utama ? 0.5 : 0.25), 1.5, 'round');
        }
        var jamIni = (MULAI_BOLEH + t) % 24, boleh = jamIni >= MULAI_BOLEH && jamIni < SELESAI_BOLEH;
        var sj = (-90 + jamIni * 15) * DERAJAT, jx = Math.cos(sj), jy = Math.sin(sj), wj = boleh ? aksen : KUNCI;
        garis(ctx, cx + jx * rLogo, cy + jy * rLogo, cx + jx * (rJam - tebal - 1), cy + jy * (rJam - tebal - 1), w(wj, 0.8), 2, 'round');
        lingkaran(ctx, cx + jx * rJam, cy + jy * rJam, 3.5, w(wj));
        POSISI_HP.forEach(function (pos, i) {
          var hx = W * pos[0], hy = H * pos[1], vx = hx - cx, vy = hy - cy, d = Math.sqrt(vx * vx + vy * vy);
          var ux = vx / d, uy = vy / d;
          var awal = [cx + ux * rLogo, cy + uy * rLogo], akhir = [hx - ux * lebarHp * 0.8, hy - uy * lebarHp * 0.8];
          ctx.save(); ctx.setLineDash([4, 4]); garis(ctx, awal[0], awal[1], akhir[0], akhir[1], w(aksen, 0.18), 1.5); ctx.restore();
          var s = t / periode(i) + geserFase(i), k = Math.floor(s), f = s - k;
          var kunciIni = perintahKunci(i, k), wp = kunciIni ? KUNCI : BUKA;
          if (f < TIBA) {
            var u = f / TIBA, ue = Math.max(0, u - 0.15);
            var px = awal[0] + (akhir[0] - awal[0]) * u, py = awal[1] + (akhir[1] - awal[1]) * u;
            garis(ctx, awal[0] + (akhir[0] - awal[0]) * ue, awal[1] + (akhir[1] - awal[1]) * ue, px, py, w(wp, 0.35), 3, 'round');
            lingkaran(ctx, px, py, 4, w(wp));
          } else if (f < TIBA + 0.2) {
            var v = (f - TIBA) / 0.2;
            cincin(ctx, hx, hy, tinggiHp * 0.55 + 12 * v, w(wp, 0.5 * (1 - v)), 2);
          }
          var terkunci = !boleh || (f >= TIBA ? kunciIni : perintahKunci(i, k - 1));
          gambarHp(ctx, hx, hy, lebarHp, tinggiHp, terkunci);
        });
        var sk = 1 + 0.10 * (animasi ? denyutKirim(t) : 0);
        skala(ctx, sk, cx, cy, function () { gambarLogo(ctx, cx, cy, 62); });
        lencana(ctx, 'Perintah terkirim: ' + hitungTerkirim(t), W - 8, H - 8, w(aksen));
      },
    };
  };

  // ------------------------------------------------------------------ penggerak

  var semua = [];
  var berjalan = false, lalu = 0;
  var dpr = Math.min(window.devicePixelRatio || 1, 2.5);

  function gambarSatu(o) {
    if (!o.W || !o.H) return;
    var s = o.a.tinggiDesain ? Math.min(1, o.H / o.a.tinggiDesain) : 1;
    var ctx = o.ctx;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, o.W / s, o.H / s);
    o.a.gambar(ctx, o.W / s, o.H / s);
  }
  function ukur(o) {
    var r = o.kanvas.getBoundingClientRect();
    o.W = Math.round(r.width); o.H = Math.round(r.height);
    o.kanvas.width = Math.max(1, Math.round(o.W * dpr));
    o.kanvas.height = Math.max(1, Math.round(o.H * dpr));
    gambarSatu(o);
  }
  function bingkai(sekarang) {
    var dt = lalu ? Math.min(0.05, (sekarang - lalu) / 1000) : 0;
    lalu = sekarang;
    var ada = false;
    semua.forEach(function (o) {
      if (!o.tampak) return;
      ada = true;
      if (dt > 0) o.a.langkah(dt);
      gambarSatu(o);
    });
    if (ada && !document.hidden) requestAnimationFrame(bingkai);
    else { berjalan = false; lalu = 0; }
  }
  function mulai() {
    if (!animasi || berjalan || document.hidden) return;
    if (!semua.some(function (o) { return o.tampak; })) return;
    berjalan = true; lalu = 0;
    requestAnimationFrame(bingkai);
  }

  function pasang(kanvas) {
    var buat = ADEGAN[kanvas.getAttribute('data-anim')];
    if (!buat || !kanvas.getContext) return;
    var aksen = rgb(getComputedStyle(kanvas).getPropertyValue('--accent'));
    var o = { kanvas: kanvas, ctx: kanvas.getContext('2d'), a: buat(aksen), tampak: !('IntersectionObserver' in window), W: 0, H: 0 };
    if (o.a.latar) kanvas.style.background = o.a.latar;
    semua.push(o);
    if (animasi) {
      kanvas.addEventListener('click', function () { o.a.ketuk(); mulai(); });
    } else {
      kanvas.style.cursor = 'default';
    }
    ukur(o);
  }

  function siapkan() {
    Array.prototype.forEach.call(document.querySelectorAll('canvas.mg-anim'), pasang);
    if (!semua.length) return;
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function (isi) {
        isi.forEach(function (e) { semua.forEach(function (o) { if (o.kanvas === e.target) ukur(o); }); });
      });
      semua.forEach(function (o) { ro.observe(o.kanvas); });
    } else {
      window.addEventListener('resize', function () { semua.forEach(ukur); });
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (isi) {
        isi.forEach(function (e) { semua.forEach(function (o) { if (o.kanvas === e.target) o.tampak = e.isIntersecting; }); });
        mulai();
      }, { rootMargin: '80px' });
      semua.forEach(function (o) { io.observe(o.kanvas); });
    }
    document.addEventListener('visibilitychange', mulai);
    // Huruf Poppins dimuat belakangan: gambar ulang gambar diam setelah huruf siap.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { semua.forEach(gambarSatu); });
    mulai();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', siapkan);
  else siapkan();
})();
