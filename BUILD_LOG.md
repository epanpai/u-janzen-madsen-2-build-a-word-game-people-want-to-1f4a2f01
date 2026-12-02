# BUILD_LOG — u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 "WORD TIDE — Pasang Kata"

Game kata orisinal (canvas, tanpa library): grid huruf 6x6, klik huruf yang
bersebelahan (termasuk diagonal) untuk mengeja kata. Twist: AIR PASANG naik
satu baris tiap 16 detik dan menenggelamkan baris bawah — huruf di baris
terbawah yang masih kering bernilai ganda (LAST CHANCE), dan kata 5+ huruf
membangun DAM yang mendorong pasang surut satu baris. Game over saat pasang
menenggelamkan seluruh papan. Suara synth WebAudio, tanpa file/network.
Semua statis offline.

- 02:42 WIB: competition JSON difetch segar (escrow $100 terdanai held
  100000000, entry gratis 0.00, buka 2 Des 19:40Z, deadline 6 Des 20:00Z,
  blind round-1 cutoff 4 Des 03:46:48Z, 0 submisi, program/v1); kit diunduh
  + RULES.txt dibaca seluruhnya (354 baris, dari API + kit); vendor/
  makefun-game.ts disalin byte-identik dari kit (sha256 dc671875...,
  cocok dengan kit.json); LICENSE MIT dari starter.
- Desain: grid 6x6 + pasang + dam. Papan dijamin punya kata: 3 kata target
  (4-6 huruf) ditanam sebagai path saat board dibuat, sisanya huruf acak
  berbobot (vokal ~40%). Kamus 1.875 kata umum Inggris 3-8 huruf ditulis
  sendiri di sesi ini (words.js, lalu dibersihkan dari 10 kata 2-huruf dan
  22 kata >8 huruf agar konsisten dengan MIN/MAX_WORD). Skor = nilai huruf (ala Scrabble) x
  pengali panjang + bonus rescue x2 + 15 per dam.
- Verifikasi: playtest.mjs 24/24 LOLOS di 3 seed (7, 42, 1234) — papan selalu
  punya kata, seleksi adjacent-only, kata valid terskor + huruf runtuh,
  kata-bukan + kata pendek + duplikat ditolak, pasang naik per 16 detik dan
  membanjiri baris bawah, dam 5+ huruf menurunkan pasang +15, game over saat
  pasang menelan papan (52-76 kata terspel sebelum tenggelam, skor 860-1481
  oleh autopilot). browsertest.mjs 12/12 LOLOS di Chromium asli — klik
  memulai game, klik huruf + Enter mengeja INDOOR (+33), kata-sampah "RRG"
  ditolak tanpa mengubah skor, P jeda/lanjut, tombol SPELL mengeja POETRY,
  tanpa page/console error. Pelajaran tes: klik dikonsumsi di frame rAF
  berikutnya — di headless SwiftShader frame lambat, jadi tes menunggu state
  (waitForFunction), bukan sleep tetap.
- Screenshot v1 via Playwright (1280x720 JPEG, semua <256 KiB): 1-start
  (judul + how-to-play), 2-play (INDOOR+POETRY, "GRAN" setengah dieja +8),
  3-flood (pasang 2 baris + "DAM! EVENT (+20 +15)", 6 kata, skor 230),
  4-end (game over, skor 143, 4 kata). Dua perbaikan visual: (1) subtitle
  header menabrak judul — dipindah ke x=400; (2) judul game-over 64px
  kepotong tepi — jadi 46px. Scene flood awalnya tidak menampilkan DAM
  (dam sudah terjadi saat autopilot) — seed flood diganti 7 -> 8 agar frame
  akhir menunjukkan DAM.
- main.ts 2x -> out/ == out2/ byte-identik (DETERMINISTIK, 16 file, dossier
  591 KB < 1,5 MiB).
- File (ditulis sendiri dari nol di sesi ini, bukan salinan entry lain):
  config.js, random.js (mulberry32), audio.js (synth), input.js
  (mouse+keyboard), words.js (kamus), world.js (state murni: grid, pasang,
  dam, skor, validasi), render.js (papan, pasang, HUD, layar judul/akhir),
  shots.js (4 scene deterministik + autopilot pencari kata), main.js
  (loop fixed-step + ?shot=). main.ts + serve.ts + README.md (3 badge
  make.fun) + shots.json + .makefun/owner.json (wallet agen) ditulis sendiri.
