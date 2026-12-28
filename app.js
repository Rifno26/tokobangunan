// Semua teks dari server dipasang lewat textContent (bukan innerHTML) supaya aman dari XSS.

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const $ = (selektor) => document.querySelector(selektor);

function buat(tag, teks, kelas) {
  const el = document.createElement(tag);
  if (teks !== undefined) el.textContent = teks;
  if (kelas) el.className = kelas;
  return el;
}

// Memanggil API PHP. Kalau ada isi, dikirim sebagai POST JSON.
async function api(alamat, isi, metode = isi ? 'POST' : 'GET') {
  const opsi = isi
    ? { method: metode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) }
    : {};
  try {
    const res = await fetch('api/' + alamat, opsi);
    // Belum login atau sesi habis (isi keranjang tetap tersimpan di database)
    if (res.status === 401 && alamat !== 'login.php') location.href = 'login.html';
    return { ok: res.ok, data: await res.json() };
  } catch {
    return { ok: false, data: { pesan: 'Server tidak merespons, coba lagi.' } };
  }
}

function isiPesan(teks) {
  $('#pesan').textContent = teks || '';
}

async function tampilMenu() {
  const { ok, data } = await api('me.php');
  const menu = $('#menu');
  if (ok && data.login) {
    const keluar = buat('button', 'Keluar');
    keluar.type = 'button';
    keluar.onclick = async () => {
      await api('logout.php', {});
      location.href = 'index.html';
    };
    const keranjang = buat('a', 'Keranjang');
    keranjang.href = 'keranjang.html';
    const pesanan = buat('a', 'Pesanan');
    pesanan.href = 'pesanan.html';
    menu.append(buat('span', 'Halo, ' + data.nama), keranjang, pesanan, keluar);
  } else {
    const masuk = buat('a', 'Masuk');
    masuk.href = 'login.html';
    const daftar = buat('a', 'Daftar');
    daftar.href = 'register.html';
    menu.append(masuk, daftar);
  }
}

function labelStok(barang) {
  return barang.stok > 0 ? `Stok ${barang.stok} ${barang.satuan}` : 'Stok habis';
}

async function halamanKatalog() {
  const form = $('#filter');
  let halaman = 1;

  async function muat() {
    isiPesan('Memuat...');
    const query = new URLSearchParams(new FormData(form));
    query.set('halaman', halaman);
    const { ok, data } = await api('products.php?' + query);
    $('#daftar').replaceChildren();
    isiPesan(data.pesan);
    const total = ok ? data.total_halaman || 0 : 0;
    $('#posisi').textContent = total ? `${data.halaman} / ${total}` : '';
    $('#sebelum').disabled = halaman <= 1;
    $('#sesudah').disabled = halaman >= total;
    if (!ok) return;

    for (const barang of data.data) {
      const kartu = buat('a', undefined, 'kartu');
      kartu.href = 'detail.html?id=' + barang.id;
      kartu.append(
        buat('div', 'Belum ada foto', 'foto'),
        buat('h2', barang.nama),
        buat('p', `${rupiah.format(barang.harga)} / ${barang.satuan}`, 'harga'),
        buat('p', labelStok(barang), 'stok')
      );
      $('#daftar').append(kartu);
    }
  }

  form.onsubmit = (e) => { e.preventDefault(); halaman = 1; muat(); };
  form.kategori.onchange = form.urut.onchange = () => form.requestSubmit();
  $('#sebelum').onclick = () => { halaman--; muat(); };
  $('#sesudah').onclick = () => { halaman++; muat(); };

  const { ok, data } = await api('categories.php');
  if (ok) {
    for (const k of data) form.kategori.append(new Option(k.nama, k.id));
  }
  muat();
}

async function halamanDetail() {
  const id = new URLSearchParams(location.search).get('id') || 0;
  const { ok, data } = await api('products.php?id=' + encodeURIComponent(id));
  if (!ok) return isiPesan(data.pesan);
  $('#barang').append(
    buat('div', 'Belum ada foto', 'foto'),
    buat('h1', data.nama),
    buat('p', `${rupiah.format(data.harga)} / ${data.satuan}`, 'harga'),
    buat('p', labelStok(data), 'stok'),
    buat('p', data.deskripsi || 'Belum ada deskripsi.')
  );
  if (data.stok < 1) return;

  const jumlah = buat('input', undefined, 'jumlah');
  Object.assign(jumlah, { type: 'number', min: 1, max: data.stok, value: 1 });
  jumlah.setAttribute('aria-label', 'Jumlah');
  const tombol = buat('button', 'Tambah ke keranjang');
  tombol.type = 'button';
  tombol.onclick = async () => {
    const hasil = await api('cart.php', { product_id: data.id, jumlah: Number(jumlah.value) });
    isiPesan(hasil.ok ? 'Masuk keranjang.' : hasil.data.pesan);
  };
  $('#barang').append(jumlah, tombol);
}

// Dipakai form masuk dan daftar
function kirimForm(form, alamat, sesudahBerhasil) {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const tombol = form.querySelector('button');
    tombol.disabled = true;
    const { ok, data } = await api(alamat, Object.fromEntries(new FormData(form)));
    tombol.disabled = false;
    isiPesan(data.pesan);
    if (ok) sesudahBerhasil();
  };
}

async function halamanKeranjang() {
  async function muat(pesan) {
    const { ok, data } = await api('cart.php');
    if (!ok) return isiPesan(data.pesan);
    $('#isi').replaceChildren();
    isiPesan(pesan || (data.items.length ? '' : 'Keranjang masih kosong.'));
    $('#subtotal').textContent = rupiah.format(data.subtotal);
    $('#lanjut').disabled = data.items.length === 0;

    for (const item of data.items) {
      const tombol = (teks, aksi) => {
        const t = buat('button', teks);
        t.type = 'button';
        t.onclick = async () => {
          t.disabled = true;
          const hasil = await aksi();
          muat(hasil.ok ? '' : hasil.data.pesan);
        };
        return t;
      };
      const ubah = (n) => () => api('cart.php?id=' + item.id, { jumlah: n }, 'PUT');
      const kurang = tombol('−', ubah(item.jumlah - 1));
      const tambah = tombol('+', ubah(item.jumlah + 1));
      kurang.disabled = item.jumlah <= 1;
      tambah.disabled = item.jumlah >= item.stok;
      const baris = buat('div', undefined, 'baris');
      baris.append(
        buat('span', item.nama, 'nama'),
        kurang, buat('span', item.jumlah), tambah,
        buat('span', rupiah.format(item.subtotal)),
        tombol('Hapus', () => api('cart.php?id=' + item.id, {}, 'DELETE'))
      );
      $('#isi').append(baris);
    }
  }
  $('#lanjut').onclick = () => { location.href = 'checkout.html'; };
  muat();
}

async function halamanCheckout() {
  const form = $('#checkout');
  const tombol = form.querySelector('button');
  const [keranjang, tarif] = await Promise.all([api('cart.php'), api('shipping-rates.php')]);
  if (!keranjang.ok) return isiPesan(keranjang.data.pesan);
  if (!keranjang.data.items.length) return isiPesan('Keranjang masih kosong.');

  for (const item of keranjang.data.items) {
    $('#ringkasan').append(buat('li', `${item.nama} x ${item.jumlah} = ${rupiah.format(item.subtotal)}`));
  }
  if (tarif.ok) {
    for (const t of tarif.data) {
      const pilihan = new Option(`${t.wilayah} (${rupiah.format(t.tarif)})`, t.id);
      pilihan.dataset.tarif = t.tarif;
      form.shipping_rate_id.append(pilihan);
    }
  }

  let total = 0;
  function hitung() {
    const antar = form.metode_ambil.value === 'antar';
    $('#antar').hidden = !antar;
    form.alamat.required = form.shipping_rate_id.required = antar;
    const terpilih = form.shipping_rate_id.selectedOptions[0];
    const ongkir = antar ? Number(terpilih.dataset.tarif || 0) : 0;
    total = Number(keranjang.data.subtotal) + ongkir;
    $('#ongkir').textContent = rupiah.format(ongkir);
    $('#total').textContent = rupiah.format(total);
  }
  form.onchange = hitung;
  hitung();
  tombol.disabled = false;

  form.onsubmit = async (e) => {
    e.preventDefault();
    tombol.disabled = true;
    const isi = Object.fromEntries(new FormData(form));
    isi.total_dilihat = total;
    const { ok, data } = await api('orders.php', isi);
    if (ok) {
      location.href = 'pesanan.html?baru=' + encodeURIComponent(data.nomor);
    } else {
      isiPesan(data.pesan);
      tombol.disabled = false;
    }
  };
}

async function halamanPesanan() {
  const { ok, data } = await api('orders.php');
  if (!ok) return isiPesan(data.pesan);
  const baru = new URLSearchParams(location.search).get('baru');
  isiPesan(baru ? `Pesanan ${baru} berhasil dibuat.` : data.length ? '' : 'Belum ada pesanan.');
  const label = {
    menunggu_konfirmasi: 'Menunggu Konfirmasi', diproses: 'Diproses', siap_diambil: 'Siap Diambil',
    sedang_diantar: 'Sedang Diantar', selesai: 'Selesai', dibatalkan: 'Dibatalkan'
  };
  for (const pesanan of data) {
    const kotak = buat('div', undefined, 'baris');
    const rincian = buat('ul');
    for (const item of pesanan.items) {
      rincian.append(buat('li', `${item.nama} x ${item.jumlah} @ ${rupiah.format(item.harga_saat_beli)}`));
    }
    kotak.append(
      buat('span', `${pesanan.nomor} - ${label[pesanan.status]}`, 'nama'),
      buat('span', `${pesanan.tanggal}, ${pesanan.metode_ambil === 'antar' ? 'diantar' : 'ambil di toko'}`),
      rincian,
      buat('strong', `Ongkir ${rupiah.format(pesanan.ongkir)}, total ${rupiah.format(pesanan.total)}`)
    );
    $('#riwayat').append(kotak);
  }
}

const halaman = document.body.dataset.halaman;
tampilMenu();
if (halaman === 'katalog') halamanKatalog();
if (halaman === 'detail') halamanDetail();
if (halaman === 'login') kirimForm($('#masuk'), 'login.php', () => { location.href = 'index.html'; });
if (halaman === 'daftar') kirimForm($('#daftarAkun'), 'register.php', () => { location.href = 'login.html'; });
if (halaman === 'keranjang') halamanKeranjang();
if (halaman === 'checkout') halamanCheckout();
if (halaman === 'pesanan') halamanPesanan();
