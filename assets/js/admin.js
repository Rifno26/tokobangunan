(function () {
  "use strict";

  const content = document.getElementById("adminContent");
  const titleEl = document.getElementById("adminTabTitle");
  const userLabel = document.getElementById("adminUserLabel");
  const modalRoot = document.getElementById("adminModalRoot");
  const sidebar = document.getElementById("adminSidebar");

  let currentTab = "dashboard";
  let cachedCategories = [];
  let cachedProducts = [];

  function closeModal() {
    modalRoot.innerHTML = "";
  }

  function openModal(title, bodyHtml, onMount) {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="bmModalBackdrop">
        <div class="modal" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3 style="font-size:1.08rem;">${BM.esc(title)}</h3>
            <button class="modal-close" type="button" id="bmModalClose" aria-label="Tutup">&times;</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;
    document.getElementById("bmModalClose").addEventListener("click", closeModal);
    document.getElementById("bmModalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "bmModalBackdrop") closeModal();
    });
    if (onMount) onMount(modalRoot);
  }

  function setActiveNav(tab) {
    currentTab = tab;
    document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tab);
    });
    const labels = {
      dashboard: "Ringkasan",
      orders: "Pesanan",
      products: "Produk",
      categories: "Kategori",
      shipping: "Tarif Ongkir",
      stock: "Mutasi Stok",
      users: "Pengguna",
    };
    titleEl.textContent = labels[tab] || "Admin";
    sidebar.classList.remove("open");
  }

  async function loadTab(tab) {
    setActiveNav(tab);
    content.innerHTML = `<div class="loading-box"><span class="loader"></span><span>Memuat data...</span></div>`;
    try {
      if (tab === "dashboard") await renderDashboard();
      else if (tab === "orders") await renderOrders();
      else if (tab === "products") await renderProducts();
      else if (tab === "categories") await renderCategories();
      else if (tab === "shipping") await renderShipping();
      else if (tab === "stock") await renderStock();
      else if (tab === "users") await renderUsers();
    } catch (err) {
      content.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
    }
  }

  async function renderDashboard() {
    const d = await BM.request("admin_dashboard.php");
    const recent = (d && d.recentOrders) || [];
    content.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card accent"><div class="kpi-label">Pendapatan Selesai</div><div class="kpi-value">${BM.rupiah(d.completedRevenue)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Pesanan Menunggu</div><div class="kpi-value">${d.pendingOrders}</div></div>
        <div class="kpi-card"><div class="kpi-label">Pesanan Aktif</div><div class="kpi-value">${d.activeOrders}</div></div>
        <div class="kpi-card"><div class="kpi-label">Produk Aktif</div><div class="kpi-value">${d.activeProducts}</div></div>
        <div class="kpi-card accent"><div class="kpi-label">Stok Menipis (&le;5)</div><div class="kpi-value">${d.lowStockProducts}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Pelanggan</div><div class="kpi-value">${d.totalCustomers}</div></div>
      </div>

      <div class="card card-body">
        <div class="admin-panel-head">
          <h2 style="font-size:1.12rem;">Pesanan Terbaru</h2>
          <button class="btn btn-outline btn-sm" type="button" id="dashGoOrders">Lihat Semua Pesanan</button>
        </div>
        ${recent.length === 0
          ? `<div class="empty-state"><h3>Belum ada pesanan masuk</h3><p>Pesanan pelanggan akan muncul otomatis di sini.</p></div>`
          : `<div class="table-wrap"><table class="table">
              <thead><tr><th>Kode</th><th>Pelanggan</th><th>Metode</th><th>Total</th><th>Status</th><th>Tanggal</th></tr></thead>
              <tbody>${recent.map((o) => {
                const m = BM.statusMeta(o.status);
                return `<tr>
                  <td><strong>${BM.esc(o.orderCode)}</strong></td>
                  <td>${BM.esc(o.customerName)}</td>
                  <td>${BM.esc(o.deliveryMethod)}</td>
                  <td>${BM.rupiah(o.totalAmount)}</td>
                  <td><span class="badge ${m.cls}">${BM.esc(m.label)}</span></td>
                  <td>${BM.formatDate(o.createdAt)}</td>
                </tr>`;
              }).join("")}</tbody>
            </table></div>`
        }
      </div>
    `;
    document.getElementById("dashGoOrders").addEventListener("click", () => loadTab("orders"));
  }

  async function renderOrders(filterStatus = "", filterQ = "") {
    const orders = await BM.request("admin_orders.php", {
      params: { status: filterStatus, q: filterQ },
    });
    const list = Array.isArray(orders) ? orders : [];

    content.innerHTML = `
      <div class="card card-body">
        <div class="admin-panel-head">
          <div class="admin-filters">
            <select class="form-control" id="ordStatusFilter" style="width:auto;">
              <option value="">Semua Status</option>
              ${["PENDING","CONFIRMED","PROCESSING","READY_FOR_PICKUP","SHIPPED","COMPLETED","CANCELLED"].map((s) =>
                `<option value="${s}" ${filterStatus === s ? "selected" : ""}>${s}</option>`
              ).join("")}
            </select>
            <input class="form-control" id="ordSearch" type="search" placeholder="Cari kode / penerima..." value="${BM.esc(filterQ)}" style="width:220px;">
            <button class="btn btn-navy btn-sm" id="ordFilterBtn" type="button">Filter</button>
          </div>
        </div>
        ${list.length === 0
          ? `<div class="empty-state"><h3>Tidak ada pesanan</h3><p>Belum ada pesanan yang sesuai dengan filter.</p></div>`
          : `<div class="table-wrap"><table class="table">
              <thead><tr><th>Kode</th><th>Pelanggan</th><th>Metode</th><th>Total</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>${list.map((o) => {
                const m = BM.statusMeta(o.status);
                return `<tr>
                  <td><strong>${BM.esc(o.orderCode)}</strong><div class="muted" style="font-size:0.78rem;">${BM.formatDate(o.createdAt)}</div></td>
                  <td>${BM.esc(o.recipientName)}<div class="muted" style="font-size:0.78rem;">${BM.esc(o.customerEmail)}</div></td>
                  <td>${BM.esc(o.deliveryMethod)}${o.shippingAreaName ? `<div class="muted" style="font-size:0.78rem;">${BM.esc(o.shippingAreaName)}</div>` : ""}</td>
                  <td><strong>${BM.rupiah(o.totalAmount)}</strong></td>
                  <td><span class="badge ${m.cls}">${BM.esc(m.label)}</span></td>
                  <td>
                    <div class="action-group">
                      <button class="btn btn-outline btn-sm" type="button" data-ord-detail="${o.id}">Detail</button>
                      ${(o.allowedNextStatuses || []).length > 0
                        ? `<button class="btn btn-primary btn-sm" type="button" data-ord-status="${o.id}">Ubah Status</button>`
                        : ""}
                    </div>
                  </td>
                </tr>`;
              }).join("")}</tbody>
            </table></div>`
        }
      </div>
    `;

    document.getElementById("ordFilterBtn").addEventListener("click", () => {
      renderOrders(document.getElementById("ordStatusFilter").value, document.getElementById("ordSearch").value.trim());
    });

    content.querySelectorAll("[data-ord-detail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const o = list.find((x) => String(x.id) === btn.getAttribute("data-ord-detail"));
        if (!o) return;
        openModal(`Detail Pesanan ${o.orderCode}`, `
          <div style="display:grid;gap:10px;font-size:0.9rem;">
            <div><strong>Penerima:</strong> ${BM.esc(o.recipientName)} (${BM.esc(o.recipientPhone)})</div>
            <div><strong>Metode:</strong> ${BM.esc(o.deliveryMethod)} ${o.shippingAreaName ? `— ${BM.esc(o.shippingAreaName)}` : ""}</div>
            <div><strong>Alamat:</strong> ${BM.esc(o.shippingAddress || "-")}</div>
            <div><strong>Catatan:</strong> ${BM.esc(o.notes || "-")}</div>
            <div class="table-wrap mt-2"><table class="table">
              <thead><tr><th>Produk</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead>
              <tbody>${(o.items || []).map((i) => `<tr><td>${BM.esc(i.productName)}</td><td>${i.quantity} ${BM.esc(i.unit)}</td><td>${BM.rupiah(i.unitPrice)}</td><td>${BM.rupiah(i.lineTotal)}</td></tr>`).join("")}</tbody>
            </table></div>
            <div style="text-align:right;margin-top:8px;">
              Subtotal: ${BM.rupiah(o.subtotal)} | Ongkir: ${BM.rupiah(o.shippingFee)}<br>
              <strong style="font-size:1.1rem;color:var(--terracotta-600);">Total: ${BM.rupiah(o.totalAmount)}</strong>
            </div>
          </div>
        `);
      });
    });

    content.querySelectorAll("[data-ord-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const o = list.find((x) => String(x.id) === btn.getAttribute("data-ord-status"));
        if (!o) return;
        openModal(`Ubah Status: ${o.orderCode}`, `
          <form id="ordStatusForm">
            <p class="muted mb-2">Status saat ini: <strong>${BM.esc(o.status)}</strong> (${BM.esc(o.deliveryMethod)})</p>
            <div class="form-group">
              <label class="form-label" for="nextStatusSelect">Status Berikutnya (tervalidasi)</label>
              <select class="form-control" id="nextStatusSelect" required>
                ${(o.allowedNextStatuses || []).map((s) => `<option value="${BM.esc(s)}">${BM.esc(s)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="statusNote">Catatan (Opsional)</label>
              <input class="form-control" id="statusNote" type="text" placeholder="Contoh: Barang sudah dimuat truk">
            </div>
            <button class="btn btn-primary btn-block" type="submit">Simpan Status</button>
          </form>
        `, () => {
          document.getElementById("ordStatusForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            try {
              await BM.request("admin_order_status.php", {
                method: "PATCH",
                params: { id: o.id },
                body: {
                  status: document.getElementById("nextStatusSelect").value,
                  note: document.getElementById("statusNote").value.trim(),
                },
              });
              closeModal();
              BM.toast("Status pesanan diperbarui.", "ok");
              await renderOrders(filterStatus, filterQ);
            } catch (err) {
              BM.toast(err.message, "err");
            }
          });
        });
      });
    });
  }

  async function renderCategories() {
    const list = await BM.request("admin_categories.php");
    cachedCategories = Array.isArray(list) ? list : [];

    content.innerHTML = `
      <div class="card card-body">
        <div class="admin-panel-head">
          <p class="muted">${cachedCategories.length} kategori di database</p>
          <button class="btn btn-primary btn-sm" id="addCatBtn" type="button">+ Tambah Kategori</button>
        </div>
        ${cachedCategories.length === 0
          ? `<div class="empty-state"><h3>Belum ada kategori</h3><p>Tambahkan kategori pertama untuk mulai menginput produk.</p></div>`
          : `<div class="table-wrap"><table class="table">
              <thead><tr><th>Nama</th><th>Slug</th><th>Deskripsi</th><th>Aksi</th></tr></thead>
              <tbody>${cachedCategories.map((c) => `
                <tr>
                  <td><strong>${BM.esc(c.name)}</strong></td>
                  <td><code>${BM.esc(c.slug)}</code></td>
                  <td>${BM.esc(c.description || "-")}</td>
                  <td>
                    <div class="action-group">
                      <button class="btn btn-outline btn-sm" type="button" data-edit-cat="${c.id}">Edit</button>
                      <button class="btn btn-danger btn-sm" type="button" data-del-cat="${c.id}">Hapus</button>
                    </div>
                  </td>
                </tr>
              `).join("")}</tbody>
            </table></div>`
        }
      </div>
    `;

    function showCatForm(cat = null) {
      openModal(cat ? "Edit Kategori" : "Tambah Kategori", `
        <form id="catForm">
          <div class="form-group">
            <label class="form-label" for="catName">Nama Kategori *</label>
            <input class="form-control" id="catName" required value="${BM.esc(cat ? cat.name : "")}">
          </div>
          <div class="form-group">
            <label class="form-label" for="catSlug">Slug (opsional, otomatis dari nama)</label>
            <input class="form-control" id="catSlug" value="${BM.esc(cat ? cat.slug : "")}">
          </div>
          <div class="form-group">
            <label class="form-label" for="catDesc">Deskripsi</label>
            <textarea class="form-control" id="catDesc">${BM.esc(cat ? cat.description || "" : "")}</textarea>
          </div>
          <button class="btn btn-primary btn-block" type="submit">Simpan</button>
        </form>
      `, () => {
        document.getElementById("catForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const body = {
            name: document.getElementById("catName").value.trim(),
            slug: document.getElementById("catSlug").value.trim() || null,
            description: document.getElementById("catDesc").value.trim() || null,
          };
          try {
            if (cat) await BM.request("admin_categories.php", { method: "PUT", params: { id: cat.id }, body });
            else await BM.request("admin_categories.php", { method: "POST", body });
            closeModal();
            BM.toast("Kategori disimpan.", "ok");
            await renderCategories();
          } catch (err) {
            BM.toast(err.message, "err");
          }
        });
      });
    }

    document.getElementById("addCatBtn").addEventListener("click", () => showCatForm(null));
    content.querySelectorAll("[data-edit-cat]").forEach((b) => b.addEventListener("click", () => {
      showCatForm(cachedCategories.find((x) => String(x.id) === b.getAttribute("data-edit-cat")));
    }));
    content.querySelectorAll("[data-del-cat]").forEach((b) => b.addEventListener("click", async () => {
      if (!window.confirm("Hapus kategori ini?")) return;
      try {
        await BM.request("admin_categories.php", { method: "DELETE", params: { id: b.getAttribute("data-del-cat") } });
        BM.toast("Kategori dihapus.", "ok");
        await renderCategories();
      } catch (err) {
        BM.toast(err.message, "err");
      }
    }));
  }

  async function renderProducts() {
    const [cats, prods] = await Promise.all([
      BM.request("admin_categories.php"),
      BM.request("admin_products.php"),
    ]);
    cachedCategories = Array.isArray(cats) ? cats : [];
    cachedProducts = Array.isArray(prods) ? prods : [];

    content.innerHTML = `
      <div class="card card-body">
        <div class="admin-panel-head">
          <p class="muted">${cachedProducts.length} produk di database</p>
          <button class="btn btn-primary btn-sm" id="addProdBtn" type="button">+ Tambah Produk</button>
        </div>
        ${cachedProducts.length === 0
          ? `<div class="empty-state"><h3>Belum ada produk</h3><p>Pastikan minimal 1 kategori sudah tersedia, lalu tambahkan produk pertama.</p></div>`
          : `<div class="table-wrap"><table class="table">
              <thead><tr><th>SKU</th><th>Nama Produk</th><th>Kategori</th><th>Harga</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>${cachedProducts.map((p) => `
                <tr>
                  <td><code>${BM.esc(p.sku)}</code></td>
                  <td><strong>${BM.esc(p.name)}</strong></td>
                  <td>${BM.esc(p.categoryName)}</td>
                  <td>${BM.rupiah(p.price)} / ${BM.esc(p.unit)}</td>
                  <td><span class="badge ${p.stock <= 5 ? "badge-warn" : "badge-ok"}">${p.stock}</span></td>
                  <td><span class="badge ${p.isActive ? "badge-ok" : "badge-err"}">${p.isActive ? "Aktif" : "Nonaktif"}</span></td>
                  <td>
                    <div class="action-group">
                      <button class="btn btn-outline btn-sm" type="button" data-edit-prod="${p.id}">Edit</button>
                      <button class="btn btn-danger btn-sm" type="button" data-del-prod="${p.id}">Hapus</button>
                    </div>
                  </td>
                </tr>
              `).join("")}</tbody>
            </table></div>`
        }
      </div>
    `;

    function showProdForm(p = null) {
      if (cachedCategories.length === 0) {
        BM.toast("Buat minimal 1 kategori terlebih dahulu.", "err");
        return;
      }
      openModal(p ? "Edit Produk" : "Tambah Produk", `
        <form id="prodForm">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prodCategory">Kategori *</label>
              <select class="form-control" id="prodCategory" required>
                ${cachedCategories.map((c) => `<option value="${c.id}" ${p && p.categoryId === c.id ? "selected" : ""}>${BM.esc(c.name)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="prodSku">SKU *</label>
              <input class="form-control" id="prodSku" required value="${BM.esc(p ? p.sku : "")}">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="prodName">Nama Produk *</label>
            <input class="form-control" id="prodName" required value="${BM.esc(p ? p.name : "")}">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prodPrice">Harga (Rp) *</label>
              <input class="form-control" id="prodPrice" type="number" min="1" step="1" required value="${p ? Number(p.price) : ""}">
            </div>
            <div class="form-group">
              <label class="form-label" for="prodUnit">Satuan *</label>
              <input class="form-control" id="prodUnit" required placeholder="sak, batang, kaleng, pcs" value="${BM.esc(p ? p.unit : "pcs")}">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prodStock">Stok *</label>
              <input class="form-control" id="prodStock" type="number" min="0" required value="${p ? p.stock : 0}">
            </div>
            <div class="form-group">
              <label class="form-label" for="prodWeight">Berat (kg)</label>
              <input class="form-control" id="prodWeight" type="number" min="0" step="0.01" value="${p ? Number(p.weightKg || 0) : 0}">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="prodImg">URL Gambar (opsional)</label>
            <input class="form-control" id="prodImg" type="url" placeholder="https://..." value="${BM.esc(p ? p.imageUrl || "" : "")}">
          </div>
          <div class="form-group">
            <label class="form-label" for="prodDesc">Deskripsi</label>
            <textarea class="form-control" id="prodDesc">${BM.esc(p ? p.description || "" : "")}</textarea>
          </div>
          <div class="form-group">
            <label class="checkbox-row">
              <input type="checkbox" id="prodActive" ${!p || p.isActive ? "checked" : ""}>
              <span>Produk aktif dan tampil di katalog</span>
            </label>
          </div>
          <button class="btn btn-primary btn-block" type="submit">Simpan Produk</button>
        </form>
      `, () => {
        document.getElementById("prodForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const body = {
            categoryId: Number(document.getElementById("prodCategory").value),
            sku: document.getElementById("prodSku").value.trim(),
            name: document.getElementById("prodName").value.trim(),
            price: Number(document.getElementById("prodPrice").value),
            unit: document.getElementById("prodUnit").value.trim(),
            stock: Number(document.getElementById("prodStock").value),
            weightKg: Number(document.getElementById("prodWeight").value || 0),
            imageUrl: document.getElementById("prodImg").value.trim() || null,
            description: document.getElementById("prodDesc").value.trim() || null,
            isActive: document.getElementById("prodActive").checked,
          };
          try {
            if (p) await BM.request("admin_products.php", { method: "PUT", params: { id: p.id }, body });
            else await BM.request("admin_products.php", { method: "POST", body });
            closeModal();
            BM.toast("Produk disimpan.", "ok");
            await renderProducts();
          } catch (err) {
            BM.toast(err.message, "err");
          }
        });
      });
    }

    document.getElementById("addProdBtn").addEventListener("click", () => showProdForm(null));
    content.querySelectorAll("[data-edit-prod]").forEach((b) => b.addEventListener("click", () => {
      showProdForm(cachedProducts.find((x) => String(x.id) === b.getAttribute("data-edit-prod")));
    }));
    content.querySelectorAll("[data-del-prod]").forEach((b) => b.addEventListener("click", async () => {
      if (!window.confirm("Hapus produk ini dari database?")) return;
      try {
        await BM.request("admin_products.php", { method: "DELETE", params: { id: b.getAttribute("data-del-prod") } });
        BM.toast("Produk dihapus.", "ok");
        await renderProducts();
      } catch (err) {
        BM.toast(err.message, "err");
      }
    }));
  }

  async function renderShipping() {
    const list = await BM.request("admin_shipping_rates.php");
    const rates = Array.isArray(list) ? list : [];

    content.innerHTML = `
      <div class="card card-body">
        <div class="admin-panel-head">
          <p class="muted">${rates.length} tarif area pengiriman</p>
          <button class="btn btn-primary btn-sm" id="addRateBtn" type="button">+ Tambah Tarif Ongkir</button>
        </div>
        ${rates.length === 0
          ? `<div class="empty-state"><h3>Belum ada tarif ongkir</h3><p>Tambahkan area pengiriman untuk mengaktifkan metode DELIVERY saat checkout.</p></div>`
          : `<div class="table-wrap"><table class="table">
              <thead><tr><th>Area</th><th>Kecamatan</th><th>Estimasi</th><th>Tarif</th><th>Gratis Ongkir</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>${rates.map((r) => `
                <tr>
                  <td><strong>${BM.esc(r.areaName)}</strong></td>
                  <td>${BM.esc(r.district || "-")}</td>
                  <td>${BM.esc(r.estimatedDays)}</td>
                  <td>${BM.rupiah(r.flatFee)}</td>
                  <td>${r.minOrderFreeShipping !== null ? BM.rupiah(r.minOrderFreeShipping) : "-"}</td>
                  <td><span class="badge ${r.isActive ? "badge-ok" : "badge-err"}">${r.isActive ? "Aktif" : "Nonaktif"}</span></td>
                  <td>
                    <div class="action-group">
                      <button class="btn btn-outline btn-sm" type="button" data-edit-rate="${r.id}">Edit</button>
                      <button class="btn btn-danger btn-sm" type="button" data-del-rate="${r.id}">Hapus</button>
                    </div>
                  </td>
                </tr>
              `).join("")}</tbody>
            </table></div>`
        }
      </div>
    `;

    function showRateForm(r = null) {
      openModal(r ? "Edit Tarif Ongkir" : "Tambah Tarif Ongkir", `
        <form id="rateForm">
          <div class="form-group">
            <label class="form-label" for="rateArea">Nama Area *</label>
            <input class="form-control" id="rateArea" required value="${BM.esc(r ? r.areaName : "")}">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rateDistrict">Kecamatan / Keterangan</label>
              <input class="form-control" id="rateDistrict" value="${BM.esc(r ? r.district || "" : "")}">
            </div>
            <div class="form-group">
              <label class="form-label" for="rateEta">Estimasi *</label>
              <input class="form-control" id="rateEta" required placeholder="1 hari / 1-2 hari" value="${BM.esc(r ? r.estimatedDays : "1-2 hari")}">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rateFee">Tarif Flat (Rp) *</label>
              <input class="form-control" id="rateFee" type="number" min="0" required value="${r ? Number(r.flatFee) : 0}">
            </div>
            <div class="form-group">
              <label class="form-label" for="rateFree">Min. Gratis Ongkir (opsional)</label>
              <input class="form-control" id="rateFree" type="number" min="0" value="${r && r.minOrderFreeShipping !== null ? Number(r.minOrderFreeShipping) : ""}">
            </div>
          </div>
          <div class="form-group">
            <label class="checkbox-row">
              <input type="checkbox" id="rateActive" ${!r || r.isActive ? "checked" : ""}>
              <span>Aktifkan area pengiriman ini</span>
            </label>
          </div>
          <button class="btn btn-primary btn-block" type="submit">Simpan Tarif</button>
        </form>
      `, () => {
        document.getElementById("rateForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const freeVal = document.getElementById("rateFree").value.trim();
          const body = {
            areaName: document.getElementById("rateArea").value.trim(),
            district: document.getElementById("rateDistrict").value.trim() || null,
            estimatedDays: document.getElementById("rateEta").value.trim(),
            flatFee: Number(document.getElementById("rateFee").value),
            minOrderFreeShipping: freeVal === "" ? null : Number(freeVal),
            isActive: document.getElementById("rateActive").checked,
          };
          try {
            if (r) await BM.request("admin_shipping_rates.php", { method: "PUT", params: { id: r.id }, body });
            else await BM.request("admin_shipping_rates.php", { method: "POST", body });
            closeModal();
            BM.toast("Tarif ongkir disimpan.", "ok");
            await renderShipping();
          } catch (err) {
            BM.toast(err.message, "err");
          }
        });
      });
    }

    document.getElementById("addRateBtn").addEventListener("click", () => showRateForm(null));
    content.querySelectorAll("[data-edit-rate]").forEach((b) => b.addEventListener("click", () => {
      showRateForm(rates.find((x) => String(x.id) === b.getAttribute("data-edit-rate")));
    }));
    content.querySelectorAll("[data-del-rate]").forEach((b) => b.addEventListener("click", async () => {
      if (!window.confirm("Hapus tarif pengiriman ini?")) return;
      try {
        await BM.request("admin_shipping_rates.php", { method: "DELETE", params: { id: b.getAttribute("data-del-rate") } });
        BM.toast("Tarif dihapus.", "ok");
        await renderShipping();
      } catch (err) {
        BM.toast(err.message, "err");
      }
    }));
  }

  async function renderStock() {
    const [prods, moves] = await Promise.all([
      BM.request("admin_products.php"),
      BM.request("admin_stock_movements.php"),
    ]);
    cachedProducts = Array.isArray(prods) ? prods : [];
    const list = Array.isArray(moves) ? moves : [];

    content.innerHTML = `
      <div class="card card-body">
        <div class="admin-panel-head">
          <p class="muted">200 riwayat mutasi stok terbaru</p>
          <button class="btn btn-primary btn-sm" id="adjustStockBtn" type="button">+ Catat Mutasi Stok</button>
        </div>
        ${list.length === 0
          ? `<div class="empty-state"><h3>Belum ada mutasi stok</h3><p>Riwayat penambahan, pengurangan pesanan, dan penyesuaian stok tercatat di sini.</p></div>`
          : `<div class="table-wrap"><table class="table">
              <thead><tr><th>Waktu</th><th>Produk</th><th>Tipe</th><th>Perubahan</th><th>Sebelum &rarr; Sesudah</th><th>Ref</th><th>Catatan</th><th>Oleh</th></tr></thead>
              <tbody>${list.map((m) => `
                <tr>
                  <td style="white-space:nowrap;">${BM.formatDate(m.createdAt)}</td>
                  <td><strong>${BM.esc(m.productName)}</strong><div class="muted" style="font-size:0.78rem;">${BM.esc(m.productSku)}</div></td>
                  <td><span class="badge ${m.movementType === "IN" ? "badge-ok" : m.movementType === "OUT" ? "badge-err" : "badge-warn"}">${BM.esc(m.movementType)}</span></td>
                  <td><strong>${m.quantityChange > 0 ? "+" : ""}${m.quantityChange}</strong> ${BM.esc(m.unit)}</td>
                  <td>${m.stockBefore} &rarr; ${m.stockAfter}</td>
                  <td><code>${BM.esc(m.referenceType)}</code></td>
                  <td>${BM.esc(m.note || "-")}</td>
                  <td>${BM.esc(m.createdByName || "-")}</td>
                </tr>
              `).join("")}</tbody>
            </table></div>`
        }
      </div>
    `;

    document.getElementById("adjustStockBtn").addEventListener("click", () => {
      if (cachedProducts.length === 0) {
        BM.toast("Belum ada produk untuk disesuaikan stoknya.", "err");
        return;
      }
      openModal("Catat Mutasi Stok Manual", `
        <form id="stockForm">
          <div class="form-group">
            <label class="form-label" for="stkProd">Produk *</label>
            <select class="form-control" id="stkProd" required>
              ${cachedProducts.map((p) => `<option value="${p.id}">${BM.esc(p.name)} (Stok: ${p.stock} ${BM.esc(p.unit)})</option>`).join("")}
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="stkType">Tipe Mutasi *</label>
              <select class="form-control" id="stkType">
                <option value="IN">IN (Stok Masuk)</option>
                <option value="OUT">OUT (Stok Keluar)</option>
                <option value="ADJUSTMENT">ADJUSTMENT (Set Stok Akhir)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="stkQty">Jumlah / Nilai *</label>
              <input class="form-control" id="stkQty" type="number" min="0" required>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="stkNote">Catatan</label>
            <input class="form-control" id="stkNote" placeholder="Contoh: Restok supplier / stock opname">
          </div>
          <button class="btn btn-primary btn-block" type="submit">Simpan Mutasi</button>
        </form>
      `, () => {
        document.getElementById("stockForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          try {
            await BM.request("admin_stock_movements.php", {
              method: "POST",
              body: {
                productId: Number(document.getElementById("stkProd").value),
                movementType: document.getElementById("stkType").value,
                quantity: Number(document.getElementById("stkQty").value),
                note: document.getElementById("stkNote").value.trim() || null,
              },
            });
            closeModal();
            BM.toast("Mutasi stok tercatat.", "ok");
            await renderStock();
          } catch (err) {
            BM.toast(err.message, "err");
          }
        });
      });
    });
  }

  async function renderUsers() {
    const list = await BM.request("admin_users.php");
    const users = Array.isArray(list) ? list : [];

    content.innerHTML = `
      <div class="card card-body">
        <div class="admin-panel-head">
          <p class="muted">${users.length} pengguna terdaftar</p>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Nama</th><th>Email</th><th>Telepon</th><th>Peran</th><th>Bergabung</th><th>Aksi</th></tr></thead>
            <tbody>
              ${users.map((u) => {
                const isSelf = BMApp.state.user && BMApp.state.user.id === u.id;
                const nextRole = u.role === "ADMIN" ? "CUSTOMER" : "ADMIN";
                return `<tr>
                  <td><strong>${BM.esc(u.fullName)}</strong></td>
                  <td>${BM.esc(u.email)}</td>
                  <td>${BM.esc(u.phone || "-")}</td>
                  <td><span class="badge ${u.role === "ADMIN" ? "badge-terracotta" : "badge-navy"}">${BM.esc(u.role)}</span></td>
                  <td>${BM.formatDate(u.createdAt)}</td>
                  <td>${isSelf ? `<span class="muted" style="font-size:0.82rem;">Akun Anda</span>` : `<button class="btn btn-outline btn-sm" type="button" data-toggle-role="${u.id}" data-next="${nextRole}">Jadikan ${nextRole}</button>`}</td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    content.querySelectorAll("[data-toggle-role]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const nextRole = btn.getAttribute("data-next");
        if (!window.confirm(`Ubah peran pengguna ini menjadi ${nextRole}?`)) return;
        try {
          await BM.request("admin_users.php", {
            method: "PATCH",
            params: { id: btn.getAttribute("data-toggle-role") },
            body: { role: nextRole },
          });
          BM.toast("Peran pengguna diperbarui.", "ok");
          await renderUsers();
        } catch (err) {
          BM.toast(err.message, "err");
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    await BMApp.ready;
    document.getElementById("adminLogoutBtn").addEventListener("click", BMApp.handleLogout);
    document.getElementById("adminMenuBtn").addEventListener("click", () => {
      sidebar.classList.toggle("open");
    });

    if (!BMApp.state.user || BMApp.state.user.role !== "ADMIN") {
      userLabel.textContent = "Akses Terbatas";
      content.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">!</div>
          <h3>Khusus Administrator</h3>
          <p>Masuk menggunakan akun berperan ADMIN untuk mengakses panel manajemen BangunMart.</p>
          <a class="btn btn-primary" href="login.html?next=admin.html">Masuk sebagai Admin</a>
        </div>
      `;
      return;
    }

    userLabel.textContent = `${BMApp.state.user.fullName} (ADMIN)`;
    document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => loadTab(btn.getAttribute("data-tab")));
    });

    await loadTab("dashboard");
  });
})();
