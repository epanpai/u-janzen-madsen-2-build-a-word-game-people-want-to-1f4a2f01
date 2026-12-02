[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/epanpai/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/epanpai/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# 🌊 Word Tide — Pasang Kata

Game kata orisinal untuk [make.fun — Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

Kamu mengeja kata di grid huruf 6×6 — tapi laut tidak menunggu. **Air pasang
naik satu baris tiap 16 detik** dan menenggelamkan baris bawah papan. Huruf di
baris terbawah yang masih kering bernilai **ganda** (selamatkan dulu!), dan kata
5+ huruf membangun **DAM** yang mendorong pasang surut satu baris (+15 poin).
Game over saat laut menelan seluruh papan.

- Klik huruf yang bersebelahan (termasuk diagonal) untuk mengeja kata 3+
  huruf, lalu ENTER. Kata lebih panjang dan huruf langka membayar lebih.
- Setiap papan dijamin punya kata: 3 kata ditanam sebagai path saat papan
  dibuat. Kamus 1.875 kata umum Inggris (3–8 huruf).
- Huruf yang terpakai runtuh dan huruf baru turun dari atas — papan tidak
  pernah habis kata sebelum laut datang.
- Layar akhir menampilkan skor, kata terbaik, kata terpanjang, jumlah dam,
  dan huruf yang diselamatkan.
- Semua art digambar prosedural di canvas, semua suara disintesis WebAudio —
  tanpa file eksternal, tanpa network request.

## Main

```sh
node serve.ts   # lalu buka http://localhost:8080
```

Kontrol: klik huruf · Enter mengeja · Backspace menghapus pilihan ·
P jeda · M bisu.

## Struktur

- `game/index.html` — halaman game
- `game/src/config.js` — konstanta, nilai huruf, palet, tuning
- `game/src/random.js` — RNG seed (mulberry32) untuk scene deterministik
- `game/src/audio.js` — synth suara WebAudio
- `game/src/input.js` — keyboard + mouse
- `game/src/words.js` — kamus 1.875 kata + prefix set untuk autopilot
- `game/src/world.js` — state, grid, pasang, dam, skor, validasi kata
- `game/src/render.js` — semua gambar + HUD + layar judul/jeda/akhir
- `game/src/shots.js` — scene deterministik untuk screenshot + autopilot
- `game/src/main.js` — boot + loop 60 Hz + klik/tombol
- `main.ts` — program make.fun: menyalin `game/` + `screenshots/` ke `/output`
  dan menulis `dossier.json`
- `screenshots/` — 4 screenshot asli dari kode game (judul, tengah permainan,
  pasang tinggi + dam, akhir permainan)

Lisensi: MIT.
