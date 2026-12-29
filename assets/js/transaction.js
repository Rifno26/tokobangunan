(function () {
  "use strict";

  function requireLoginCard(message) {
    const next = encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search);
    return `
      <div class="empty-state">
        <div class="empty-state-icon">!</div>
        <h3>Perlu Masuk Akun</h3>
        <p>${BM.esc(message)}</p>
        <a class="btn btn-primary" href="login.html?next=${next}">Masuk Sekarang</a>
      </div>
    `;
  }

  async function initLogin() {
    const form = document.getElementById("loginForm");
    const alertBox = document.getElementById("authAlert");
    const btn = document.getElementById("loginSubmitBtn");
    const nextUrl = new URLSearchParams(window.location.search).get("next");

    if (BMApp.state.user) {
      window.location.href = BMApp.state.user.role === "ADMIN" ? "admin.html" : "index.html";
      return;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      alertBox.innerHTML = "";
      btn.disabled = true;
      btn.textContent = "Memverifikasi...";
      try {
        const res = await BM.request("auth_login.php", {
          method: "POST",
          body: {
            email: document.getElementById("loginEmail").value.trim(),
            password: document.getElementById("loginPassword").value,
          },
        });
        BM.toast("Login berhasil!", "ok");
        const safeNext = nextUrl && /^[a-zA-Z0-9._-]+\.html(\?.*)?$/.test(nextUrl) ? nextUrl : null;
        window.location.href = safeNext || (res && res.user && res.user.role === "ADMIN" ? "admin.html" : "index.html");
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
        btn.disabled = false;
        btn.textContent = "Masuk ke Akun";
      }
    });
  }

  async function initRegister() {
    const form = document.getElementById("registerForm");
    const alertBox = document.getElementById("authAlert");
    const btn = document.getElementById("regSubmitBtn");

    if (BMApp.state.user) {
      window.location.href = "index.html";
      return;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      alertBox.innerHTML = "";
      btn.disabled = true;
      btn.textContent = "Mendaftarkan...";
      try {
        await BM.request("auth_register.php", {
          method: "POST",
          body: {
            fullName: document.getElementById("regName").value.trim(),
            email: document.getElementById("regEmail").value.trim(),
            phone: document.getElementById("regPhone").value.trim(),
            address: document.getElementById("regAddress").value.trim(),
            password: document.getElementById("regPassword").value,
          },
        });
        BM.toast("Akun berhasil dibuat!", "ok");
        window.location.href = "index.html";
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
        btn.disabled = false;
        btn.textContent = "Buat Akun";
      }
    });
  }

  async function initCart() {
    const container = document.getElementById("cartContainer");
    if (!BMApp.state.user) {
      container.innerHTML = requireLoginCard("Silakan login untuk melihat dan mengelola keranjang belanja Anda.");
      return;
    }

    async function render() {
      try {
        const cart = await BM.request("cart.php");
        const items = (cart && cart.items) || [];
        const badge = document.getElementById("navCartCount");
        if (badge) badge.textContent = String((cart && cart.totalItems) || 0);

        if (items.length === 0) {
          container.innerHTML = `
            <div class="empty-state">
              <div class="empty-state-icon">0</div>
              <h3>Keranjang Anda Masih Kosong</h3>
              <p>Jelajahi katalog material BangunMart dan tambahkan produk ke keranjang.</p>
              <a class="btn btn-primary" href="katalog.html">Lihat Katalog</a>
            </div>
          `;
          return;
        }

        container.innerHTML = `
          <div class="split-layout">
            <div class="card">
              ${items.map((item) => {
                const imgUrl = BM.safeImgUrl(item.imageUrl);
                const thumb = imgUrl
                  ? `<img src="${BM.esc(imgUrl)}" alt="${BM.esc(item.productName)}">`
                  : BM.esc(item.sku);
                return `
                  <div class="cart-item" data-cart-id="${item.id}">
                    <div class="cart-thumb">${thumb}</div>
                    <div>
                      <a class="cart-item-title" href="produk.html?id=${encodeURIComponent(item.productId)}">${BM.esc(item.productName)}</a>
                      <div class="muted" style="font-size:0.82rem;">${BM.esc(item.categoryName)} &bull; Stok ${item.availableStock} ${BM.esc(item.unit)}</div>
                      <div class="cart-item-price">${BM.rupiah(item.unitPrice)} / ${BM.esc(item.unit)}</div>
                      ${!item.productActive ? `<span class="badge badge-err mt-1">Produk nonaktif</span>` : ""}
                    </div>
                    <div class="cart-item-controls">
                      <div class="qty-picker">
                        <button type="button" data-qty-step="-1" data-id="${item.id}">-</button>
                        <input type="number" min="1" max="${Math.max(1, item.availableStock)}" value="${item.quantity}" data-qty-input="${item.id}">
                        <button type="button" data-qty-step="1" data-id="${item.id}">+</button>
                      </div>
                      <strong style="font-size:0.95rem;">${BM.rupiah(item.lineTotal)}</strong>
                      <button class="btn btn-danger btn-sm" type="button" data-remove="${item.id}">Hapus</button>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>

            <aside class="card summary-card">
              <h3>Ringkasan Keranjang</h3>
              <div class="summary-row"><span>Total Item</span><strong>${cart.totalItems}</strong></div>
              <div class="summary-row"><span>Estimasi Berat</span><strong>${Number(cart.totalWeightKg || 0).toFixed(2)} kg</strong></div>
              <div class="summary-row summary-total"><span>Subtotal</span><span>${BM.rupiah(cart.subtotal)}</span></div>
              <p class="form-hint mt-2">Ongkos kirim dihitung saat memilih area pada halaman Checkout.</p>
              <a class="btn btn-primary btn-lg btn-block mt-3" href="checkout.html">Lanjut ke Checkout</a>
              <button class="btn btn-outline btn-sm btn-block mt-2" id="clearCartBtn" type="button">Kosongkan Keranjang</button>
            </aside>
          </div>
        `;

        container.querySelectorAll("[data-qty-step]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const id = btn.getAttribute("data-id");
            const step = Number(btn.getAttribute("data-qty-step"));
            const input = container.querySelector(`[data-qty-input="${id}"]`);
            const nextQty = Math.max(1, Number(input.value || 1) + step);
            try {
              await BM.request("cart.php", { method: "PUT", params: { id }, body: { quantity: nextQty } });
              await render();
            } catch (err) {
              BM.toast(err.message, "err");
            }
          });
        });

        container.querySelectorAll("[data-qty-input]").forEach((input) => {
          input.addEventListener("change", async () => {
            const id = input.getAttribute("data-qty-input");
            const nextQty = Math.max(1, Number(input.value || 1));
            try {
              await BM.request("cart.php", { method: "PUT", params: { id }, body: { quantity: nextQty } });
              await render();
            } catch (err) {
              BM.toast(err.message, "err");
              await render();
            }
          });
        });

        container.querySelectorAll("[data-remove]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            try {
              await BM.request("cart.php", { method: "DELETE", params: { id: btn.getAttribute("data-remove") } });
              BM.toast("Item dihapus.", "ok");
              await render();
            } catch (err) {
              BM.toast(err.message, "err");
            }
          });
        });

        document.getElementById("clearCartBtn").addEventListener("click", async () => {
          try {
            await BM.request("cart.php", { method: "DELETE" });
            BM.toast("Keranjang dikosongkan.", "ok");
            await render();
          } catch (err) {
            BM.toast(err.message, "err");
          }
        });
      } catch (err) {
        container.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
      }
    }

    await render();
  }

  async function initCheckout() {
    const container = document.getElementById("checkoutContainer");
    if (!BMApp.state.user) {
      container.innerHTML = requireLoginCard("Silakan masuk terlebih dahulu untuk melakukan checkout pesanan.");
      return;
    }

    try {
      const [cart, rates] = await Promise.all([
        BM.request("cart.php"),
        BM.request("shipping_rates.php"),
      ]);
      const items = (cart && cart.items) || [];
      const rateList = Array.isArray(rates) ? rates : [];

      if (items.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">0</div>
            <h3>Tidak Ada Item untuk Checkout</h3>
            <p>Tambahkan minimal satu produk ke keranjang terlebih dahulu.</p>
            <a class="btn btn-primary" href="katalog.html">Buka Katalog</a>
          </div>
        `;
        return;
      }

      const u = BMApp.state.user;
      const subtotal = Number(cart.subtotal || 0);

      container.innerHTML = `
        <div class="split-layout">
          <form class="card card-body" id="checkoutForm">
            <div id="checkoutAlert"></div>
            <h2 style="font-size:1.15rem;" class="mb-2">1. Pilih Metode Pengambilan / Pengiriman</h2>
            <div class="method-grid">
              <label class="method-card selected" id="labelPickup">
                <input type="radio" name="deliveryMethod" value="PICKUP" checked>
                <strong>Ambil di Toko (PICKUP)</strong>
                <p>Gratis ongkir (Rp 0). Ambil langsung saat status siap.</p>
              </label>
              <label class="method-card" id="labelDelivery">
                <input type="radio" name="deliveryMethod" value="DELIVERY">
                <strong>Kirim ke Alamat (DELIVERY)</strong>
                <p>Ongkir dihitung otomatis dari tabel shipping_rates.</p>
              </label>
            </div>

            <div id="deliveryFields" class="hidden">
              <div class="form-group">
                <label class="form-label" for="shippingRateSelect">Area Tujuan Pengiriman *</label>
                <select class="form-control" id="shippingRateSelect">
                  <option value="">-- Pilih Area Pengiriman --</option>
                  ${rateList.map((r) => `
                    <option value="${r.id}">
                      ${BM.esc(r.areaName)}${r.district ? ` (${BM.esc(r.district)})` : ""} — ${BM.rupiah(r.flatFee)} (${BM.esc(r.estimatedDays)})
                    </option>
                  `).join("")}
                </select>
                ${rateList.length === 0 ? `<p class="form-hint" style="color:var(--err-text);">Belum ada tarif ongkir aktif di database. Tambahkan lewat Panel Admin atau pilih PICKUP.</p>` : ""}
              </div>
              <div class="form-group">
                <label class="form-label" for="shippingAddress">Alamat Lengkap Pengiriman *</label>
                <textarea class="form-control" id="shippingAddress" placeholder="Jalan, RT/RW, patokan lokasi, kecamatan...">${BM.esc(u.address || "")}</textarea>
              </div>
            </div>

            <h2 style="font-size:1.15rem;" class="mb-2 mt-3">2. Data Penerima</h2>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="recipientName">Nama Penerima *</label>
                <input class="form-control" id="recipientName" required maxlength="120" value="${BM.esc(u.fullName || "")}">
              </div>
              <div class="form-group">
                <label class="form-label" for="recipientPhone">No. Telepon / WA *</label>
                <input class="form-control" id="recipientPhone" required maxlength="30" value="${BM.esc(u.phone || "")}" placeholder="08xxxxxxxxxx">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="orderNotes">Catatan Pesanan (Opsional)</label>
              <textarea class="form-control" id="orderNotes" placeholder="Jadwal pengambilan, akses truk, dll..."></textarea>
            </div>

            <button class="btn btn-primary btn-lg btn-block mt-2" id="checkoutSubmitBtn" type="submit">Buat Pesanan Sekarang</button>
          </form>

          <aside class="card summary-card">
            <h3>Ringkasan Pesanan</h3>
            <div class="mb-3" style="display:grid;gap:8px;">
              ${items.map((i) => `
                <div style="display:flex;justify-content:space-between;gap:10px;font-size:0.86rem;">
                  <span>${BM.esc(i.productName)} &times; ${i.quantity} ${BM.esc(i.unit)}</span>
                  <strong>${BM.rupiah(i.lineTotal)}</strong>
                </div>
              `).join("")}
            </div>
            <div class="summary-row"><span>Subtotal</span><strong id="sumSubtotal">${BM.rupiah(subtotal)}</strong></div>
            <div class="summary-row"><span>Ongkos Kirim</span><strong id="sumShipping">${BM.rupiah(0)}</strong></div>
            <div class="summary-row" id="sumFreeHintRow" style="display:none;"><span class="badge badge-ok" id="sumFreeHint">Gratis ongkir terpenuhi</span></div>
            <div class="summary-row summary-total"><span>Total Bayar</span><span id="sumTotal">${BM.rupiah(subtotal)}</span></div>
            <p class="form-hint mt-2">Total akhir selalu divalidasi ulang di backend Spring Boot menggunakan harga dan tarif database terkini.</p>
          </aside>
        </div>
      `;

      const deliveryFields = document.getElementById("deliveryFields");
      const rateSelect = document.getElementById("shippingRateSelect");
      const labelPickup = document.getElementById("labelPickup");
      const labelDelivery = document.getElementById("labelDelivery");
      const sumShipping = document.getElementById("sumShipping");
      const sumTotal = document.getElementById("sumTotal");
      const sumFreeHintRow = document.getElementById("sumFreeHintRow");

      function currentMethod() {
        const checked = document.querySelector('input[name="deliveryMethod"]:checked');
        return checked ? checked.value : "PICKUP";
      }

      function recalc() {
        const method = currentMethod();
        labelPickup.classList.toggle("selected", method === "PICKUP");
        labelDelivery.classList.toggle("selected", method === "DELIVERY");
        deliveryFields.classList.toggle("hidden", method !== "DELIVERY");

        let fee = 0;
        let freeApplied = false;
        if (method === "DELIVERY" && rateSelect.value) {
          const found = rateList.find((r) => String(r.id) === String(rateSelect.value));
          if (found) {
            if (found.minOrderFreeShipping !== null && subtotal >= Number(found.minOrderFreeShipping)) {
              fee = 0;
              freeApplied = true;
            } else {
              fee = Number(found.flatFee || 0);
            }
          }
        }
        sumShipping.textContent = BM.rupiah(fee);
        sumTotal.textContent = BM.rupiah(subtotal + fee);
        sumFreeHintRow.style.display = freeApplied ? "flex" : "none";
      }

      document.querySelectorAll('input[name="deliveryMethod"]').forEach((r) => r.addEventListener("change", recalc));
      rateSelect.addEventListener("change", recalc);

      document.getElementById("checkoutForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const alertBox = document.getElementById("checkoutAlert");
        const btn = document.getElementById("checkoutSubmitBtn");
        alertBox.innerHTML = "";
        const method = currentMethod();

        const payload = {
          deliveryMethod: method,
          shippingRateId: method === "DELIVERY" && rateSelect.value ? Number(rateSelect.value) : null,
          recipientName: document.getElementById("recipientName").value.trim(),
          recipientPhone: document.getElementById("recipientPhone").value.trim(),
          shippingAddress: method === "DELIVERY" ? document.getElementById("shippingAddress").value.trim() : null,
          notes: document.getElementById("orderNotes").value.trim() || null,
        };

        btn.disabled = true;
        btn.textContent = "Memproses Pesanan...";
        try {
          const order = await BM.request("orders.php", { method: "POST", body: payload });
          BM.toast(`Pesanan ${order.orderCode} berhasil dibuat!`, "ok");
          window.location.href = "pesanan.html";
        } catch (err) {
          alertBox.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
          btn.disabled = false;
          btn.textContent = "Buat Pesanan Sekarang";
        }
      });
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
    }
  }

  async function initOrders() {
    const container = document.getElementById("ordersContainer");
    if (!BMApp.state.user) {
      container.innerHTML = requireLoginCard("Silakan masuk terlebih dahulu untuk melihat riwayat pesanan Anda.");
      return;
    }

    async function render() {
      try {
        const list = await BM.request("orders.php");
        const orders = Array.isArray(list) ? list : [];
        if (orders.length === 0) {
          container.innerHTML = `
            <div class="empty-state">
              <div class="empty-state-icon">0</div>
              <h3>Belum Ada Pesanan</h3>
              <p>Pesanan yang Anda buat melalui checkout akan muncul di sini beserta status real-time.</p>
              <a class="btn btn-primary" href="katalog.html">Mulai Belanja</a>
            </div>
          `;
          return;
        }

        container.innerHTML = `<div class="order-list">${orders.map((o) => {
          const meta = BM.statusMeta(o.status);
          const canCancel = o.status === "PENDING" || o.status === "CONFIRMED";
          return `
            <article class="order-card">
              <div class="order-card-head">
                <div>
                  <div class="order-code">${BM.esc(o.orderCode)}</div>
                  <div class="muted" style="font-size:0.82rem;">${BM.formatDate(o.createdAt)} &bull; ${BM.esc(o.deliveryMethod)}${o.shippingAreaName ? ` (${BM.esc(o.shippingAreaName)})` : ""}</div>
                </div>
                <span class="badge ${meta.cls}">${BM.esc(meta.label)}</span>
              </div>
              <div class="order-card-body">
                <div>
                  ${(o.items || []).map((i) => `
                    <div class="order-item-line">
                      <span>${BM.esc(i.productName)} (${BM.esc(i.productSku)}) &times; ${i.quantity} ${BM.esc(i.unit)}</span>
                      <strong>${BM.rupiah(i.lineTotal)}</strong>
                    </div>
                  `).join("")}
                </div>
                <div class="muted" style="font-size:0.85rem;">
                  <strong>Penerima:</strong> ${BM.esc(o.recipientName)} (${BM.esc(o.recipientPhone)})<br>
                  <strong>Alamat/Pickup:</strong> ${BM.esc(o.shippingAddress || "-")}
                  ${o.notes ? `<br><strong>Catatan:</strong> ${BM.esc(o.notes)}` : ""}
                </div>
              </div>
              <div class="order-card-foot">
                <div style="font-size:0.88rem;">
                  Subtotal ${BM.rupiah(o.subtotal)} &bull; Ongkir ${BM.rupiah(o.shippingFee)}
                  &nbsp;&mdash;&nbsp;<span class="order-total-val">${BM.rupiah(o.totalAmount)}</span>
                </div>
                ${canCancel ? `<button class="btn btn-danger btn-sm" type="button" data-cancel-order="${o.id}">Batalkan Pesanan</button>` : ""}
              </div>
            </article>
          `;
        }).join("")}</div>`;

        container.querySelectorAll("[data-cancel-order]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            if (!window.confirm("Batalkan pesanan ini? Stok barang akan dikembalikan otomatis.")) return;
            try {
              await BM.request("order_cancel.php", {
                method: "POST",
                body: { id: Number(btn.getAttribute("data-cancel-order")) },
              });
              BM.toast("Pesanan dibatalkan dan stok dikembalikan.", "ok");
              await render();
            } catch (err) {
              BM.toast(err.message, "err");
            }
          });
        });
      } catch (err) {
        container.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
      }
    }

    await render();
  }

  async function initProfile() {
    const container = document.getElementById("profileContainer");
    if (!BMApp.state.user) {
      container.innerHTML = requireLoginCard("Silakan login untuk mengelola profil akun Anda.");
      return;
    }
    const u = BMApp.state.user;
    const initials = (u.fullName || "BM").trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();

    container.innerHTML = `
      <div class="profile-grid">
        <aside class="card profile-summary">
          <div class="profile-avatar">${BM.esc(initials)}</div>
          <h3>${BM.esc(u.fullName)}</h3>
          <p class="muted" style="font-size:0.88rem;">${BM.esc(u.email)}</p>
          <div class="mt-2"><span class="badge ${u.role === "ADMIN" ? "badge-terracotta" : "badge-navy"}">${BM.esc(u.role)}</span></div>
          <p class="form-hint mt-3">Bergabung: ${BM.formatDate(u.createdAt)}</p>
          ${u.role === "ADMIN" ? `<a class="btn btn-navy btn-sm btn-block mt-3" href="admin.html">Buka Panel Admin</a>` : ""}
          <button class="btn btn-outline btn-sm btn-block mt-2" id="profileLogoutBtn" type="button">Keluar</button>
        </aside>

        <section class="card card-body">
          <h2 style="font-size:1.2rem;" class="mb-3">Perbarui Informasi Profil</h2>
          <div id="profileAlert"></div>
          <form id="profileForm">
            <div class="form-group">
              <label class="form-label" for="profName">Nama Lengkap</label>
              <input class="form-control" id="profName" required maxlength="120" value="${BM.esc(u.fullName || "")}">
            </div>
            <div class="form-group">
              <label class="form-label" for="profPhone">Nomor Telepon / WA</label>
              <input class="form-control" id="profPhone" maxlength="30" value="${BM.esc(u.phone || "")}">
            </div>
            <div class="form-group">
              <label class="form-label" for="profAddress">Alamat Pengiriman Default</label>
              <textarea class="form-control" id="profAddress">${BM.esc(u.address || "")}</textarea>
            </div>
            <button class="btn btn-primary" id="profSaveBtn" type="submit">Simpan Perubahan</button>
          </form>
        </section>
      </div>
    `;

    document.getElementById("profileLogoutBtn").addEventListener("click", BMApp.handleLogout);
    document.getElementById("profileForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById("profileAlert");
      const btn = document.getElementById("profSaveBtn");
      alertBox.innerHTML = "";
      btn.disabled = true;
      try {
        await BM.request("auth_me.php", {
          method: "PUT",
          body: {
            fullName: document.getElementById("profName").value.trim(),
            phone: document.getElementById("profPhone").value.trim(),
            address: document.getElementById("profAddress").value.trim(),
          },
        });
        await BMApp.refreshSession();
        alertBox.innerHTML = `<div class="alert alert-ok">Profil berhasil diperbarui.</div>`;
        BM.toast("Profil disimpan.", "ok");
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
      } finally {
        btn.disabled = false;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    await BMApp.ready;
    const page = document.body.getAttribute("data-page");
    if (page === "login") await initLogin();
    else if (page === "register") await initRegister();
    else if (page === "keranjang") await initCart();
    else if (page === "checkout") await initCheckout();
    else if (page === "pesanan") await initOrders();
    else if (page === "profil") await initProfile();
  });
})();
