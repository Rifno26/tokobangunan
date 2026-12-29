(function () {
  "use strict";

  function renderProductCard(p) {
    const imgUrl = BM.safeImgUrl(p.imageUrl);
    const thumb = imgUrl
      ? `<img src="${BM.esc(imgUrl)}" alt="${BM.esc(p.name)}" loading="lazy">`
      : `<div class="product-thumb-fallback"><span>${BM.esc(p.categoryName || "MATERIAL")}</span><small>${BM.esc(p.sku)}</small></div>`;

    const stockBadge = p.stock > 0
      ? `<span class="badge ${p.stock <= 5 ? "badge-warn" : "badge-ok"}">Stok ${p.stock}</span>`
      : `<span class="badge badge-err">Habis</span>`;

    return `
      <article class="product-card">
        <a class="product-thumb" href="produk.html?id=${encodeURIComponent(p.id)}">${thumb}</a>
        <div class="product-body">
          <div class="product-meta">
            <span>${BM.esc(p.categoryName || "-")}</span>
            ${stockBadge}
          </div>
          <a class="product-title" href="produk.html?id=${encodeURIComponent(p.id)}">${BM.esc(p.name)}</a>
          <div class="product-price">${BM.rupiah(p.price)} <span>/ ${BM.esc(p.unit)}</span></div>
          <div class="product-actions">
            <a class="btn btn-outline btn-sm" style="flex:1;" href="produk.html?id=${encodeURIComponent(p.id)}">Detail</a>
            <button class="btn btn-primary btn-sm" style="flex:1;" type="button" data-add-cart="${p.id}" ${p.stock <= 0 ? "disabled" : ""}>
              ${p.stock > 0 ? "+ Keranjang" : "Habis"}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function bindAddCartButtons(container) {
    container.querySelectorAll("[data-add-cart]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Menambah...";
        await BMApp.addToCart(btn.getAttribute("data-add-cart"), 1);
        btn.disabled = false;
        btn.textContent = orig;
      });
    });
  }

  function emptyStateHtml(title, desc, actionHref, actionLabel) {
    return `
      <div class="empty-state" style="grid-column:1 / -1;">
        <div class="empty-state-icon">!</div>
        <h3>${BM.esc(title)}</h3>
        <p>${BM.esc(desc)}</p>
        ${actionHref ? `<a class="btn btn-navy btn-sm" href="${BM.esc(actionHref)}">${BM.esc(actionLabel)}</a>` : ""}
      </div>
    `;
  }

  async function initHome() {
    const catWrap = document.getElementById("homeCategories");
    const prodWrap = document.getElementById("homeProducts");
    const statCat = document.getElementById("homeStatCategories");
    const statProd = document.getElementById("homeStatProducts");
    const statRate = document.getElementById("homeStatRates");

    try {
      const [categories, products, rates] = await Promise.all([
        BM.request("categories.php"),
        BM.request("products.php", { params: { sort: "newest" } }),
        BM.request("shipping_rates.php"),
      ]);

      const catList = Array.isArray(categories) ? categories : [];
      const prodList = Array.isArray(products) ? products : [];
      const rateList = Array.isArray(rates) ? rates : [];

      if (statCat) statCat.textContent = String(catList.length);
      if (statProd) statProd.textContent = String(prodList.length);
      if (statRate) statRate.textContent = String(rateList.length);

      if (catWrap) {
        if (catList.length === 0) {
          catWrap.innerHTML = emptyStateHtml(
            "Belum ada kategori",
            "Tambahkan kategori bahan bangunan pertama Anda melalui Panel Admin agar katalog mulai tampil.",
            "admin.html",
            "Buka Panel Admin"
          );
        } else {
          catWrap.innerHTML = catList.map((c) => `
            <a class="category-card" href="katalog.html?categoryId=${encodeURIComponent(c.id)}">
              <h3>${BM.esc(c.name)}</h3>
              <p>${BM.esc(c.description || "Lihat produk pada kategori ini.")}</p>
            </a>
          `).join("");
        }
      }

      if (prodWrap) {
        if (prodList.length === 0) {
          prodWrap.innerHTML = emptyStateHtml(
            "Katalog masih kosong",
            "Tidak ada data dummy. Tambahkan produk langsung ke database melalui Panel Admin.",
            "admin.html",
            "Kelola Produk"
          );
        } else {
          prodWrap.innerHTML = prodList.slice(0, 8).map(renderProductCard).join("");
          bindAddCartButtons(prodWrap);
        }
      }
    } catch (err) {
      if (catWrap) catWrap.innerHTML = `<div class="alert alert-error" style="grid-column:1/-1;">${BM.esc(err.message)}</div>`;
      if (prodWrap) prodWrap.innerHTML = `<div class="alert alert-error" style="grid-column:1/-1;">${BM.esc(err.message)}</div>`;
    }
  }

  async function initCatalog() {
    const form = document.getElementById("catalogFilterForm");
    const catSelect = document.getElementById("filterCategory");
    const qInput = document.getElementById("filterQ");
    const minInput = document.getElementById("filterMin");
    const maxInput = document.getElementById("filterMax");
    const inStockInput = document.getElementById("filterInStock");
    const sortSelect = document.getElementById("filterSort");
    const resetBtn = document.getElementById("filterResetBtn");
    const countEl = document.getElementById("catalogCount");
    const grid = document.getElementById("catalogGrid");

    const params = new URLSearchParams(window.location.search);
    if (params.get("q")) qInput.value = params.get("q");

    try {
      const categories = await BM.request("categories.php");
      (Array.isArray(categories) ? categories : []).forEach((c) => {
        const opt = document.createElement("option");
        opt.value = String(c.id);
        opt.textContent = c.name;
        catSelect.appendChild(opt);
      });
      if (params.get("categoryId")) catSelect.value = params.get("categoryId");
    } catch (err) {
      BM.toast("Gagal memuat kategori: " + err.message, "err");
    }

    async function loadProducts() {
      grid.innerHTML = `<div class="loading-box" style="grid-column:1/-1;"><span class="loader"></span><span>Memuat produk...</span></div>`;
      try {
        const list = await BM.request("products.php", {
          params: {
            q: qInput.value.trim(),
            categoryId: catSelect.value,
            minPrice: minInput.value,
            maxPrice: maxInput.value,
            inStock: inStockInput.checked ? "true" : "",
            sort: sortSelect.value,
          },
        });
        const items = Array.isArray(list) ? list : [];
        countEl.textContent = `${items.length} produk ditemukan`;
        if (items.length === 0) {
          grid.innerHTML = emptyStateHtml(
            "Produk tidak ditemukan",
            "Tidak ada produk yang cocok dengan filter atau database produk masih kosong.",
            null,
            null
          );
          return;
        }
        grid.innerHTML = items.map(renderProductCard).join("");
        bindAddCartButtons(grid);
      } catch (err) {
        countEl.textContent = "Gagal memuat katalog";
        grid.innerHTML = `<div class="alert alert-error" style="grid-column:1/-1;">${BM.esc(err.message)}</div>`;
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      loadProducts();
    });
    sortSelect.addEventListener("change", loadProducts);
    resetBtn.addEventListener("click", () => {
      form.reset();
      sortSelect.value = "newest";
      loadProducts();
    });

    await loadProducts();
  }

  async function initProductDetail() {
    const container = document.getElementById("productDetailContainer");
    const pageTitle = document.getElementById("detailPageTitle");
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id) {
      container.innerHTML = emptyStateHtml("Produk tidak ditentukan", "Pilih produk dari halaman katalog.", "katalog.html", "Kembali ke Katalog");
      return;
    }

    try {
      const p = await BM.request("product_detail.php", { params: { id } });
      if (pageTitle) pageTitle.textContent = p.name;
      document.title = `${p.name} — BangunMart`;

      const imgUrl = BM.safeImgUrl(p.imageUrl);
      const imageHtml = imgUrl
        ? `<img src="${BM.esc(imgUrl)}" alt="${BM.esc(p.name)}">`
        : `<div class="product-thumb-fallback"><span>${BM.esc(p.categoryName)}</span><small>SKU: ${BM.esc(p.sku)}</small></div>`;

      container.innerHTML = `
        <div class="detail-grid">
          <div class="detail-image-box">${imageHtml}</div>
          <div class="card detail-info">
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <span class="badge badge-navy">${BM.esc(p.categoryName)}</span>
              <span class="badge ${p.stock > 0 ? "badge-ok" : "badge-err"}">${p.stock > 0 ? `Tersedia: ${p.stock} ${BM.esc(p.unit)}` : "Stok Habis"}</span>
            </div>
            <h2 style="font-size:1.55rem;">${BM.esc(p.name)}</h2>
            <div class="detail-price">${BM.rupiah(p.price)} <span style="font-size:0.95rem;color:var(--ink-muted);font-weight:500;">/ ${BM.esc(p.unit)}</span></div>
            <p class="muted" style="white-space:pre-line;">${BM.esc(p.description || "Tidak ada deskripsi tambahan untuk produk ini.")}</p>

            <div class="detail-specs">
              <div class="spec-item"><span>SKU Produk</span><strong>${BM.esc(p.sku)}</strong></div>
              <div class="spec-item"><span>Satuan Jual</span><strong>${BM.esc(p.unit)}</strong></div>
              <div class="spec-item"><span>Berat Satuan</span><strong>${Number(p.weightKg || 0).toFixed(2)} kg</strong></div>
              <div class="spec-item"><span>Diperbarui</span><strong>${BM.formatDate(p.updatedAt)}</strong></div>
            </div>

            <div class="detail-buy-row">
              <div class="qty-picker" aria-label="Pilih jumlah">
                <button type="button" id="qtyMinus">-</button>
                <input type="number" id="detailQty" min="1" max="${Math.max(1, p.stock)}" value="1">
                <button type="button" id="qtyPlus">+</button>
              </div>
              <button class="btn btn-primary btn-lg" id="detailAddBtn" type="button" ${p.stock <= 0 ? "disabled" : ""}>
                ${p.stock > 0 ? "Tambah ke Keranjang" : "Stok Habis"}
              </button>
              <a class="btn btn-outline" href="katalog.html">Kembali</a>
            </div>
          </div>
        </div>
      `;

      const qtyInput = document.getElementById("detailQty");
      document.getElementById("qtyMinus").addEventListener("click", () => {
        qtyInput.value = String(Math.max(1, Number(qtyInput.value || 1) - 1));
      });
      document.getElementById("qtyPlus").addEventListener("click", () => {
        qtyInput.value = String(Math.min(Math.max(1, p.stock), Number(qtyInput.value || 1) + 1));
      });
      document.getElementById("detailAddBtn").addEventListener("click", async () => {
        const qty = Math.max(1, Math.min(p.stock, Number(qtyInput.value || 1)));
        await BMApp.addToCart(p.id, qty);
      });
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
    }
  }

  async function initShippingPage() {
    const wrap = document.getElementById("shippingRatesTableWrap");
    try {
      const list = await BM.request("shipping_rates.php");
      const rates = Array.isArray(list) ? list : [];
      if (rates.length === 0) {
        wrap.innerHTML = emptyStateHtml(
          "Belum ada area tarif ongkir aktif",
          "Tambahkan data area pengiriman melalui tab Tarif Ongkir di Panel Admin.",
          "admin.html",
          "Atur Tarif Ongkir"
        );
        return;
      }
      wrap.innerHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Area / Zona</th>
                <th>Kecamatan / Keterangan</th>
                <th>Estimasi</th>
                <th>Tarif Flat</th>
                <th>Min. Gratis Ongkir</th>
              </tr>
            </thead>
            <tbody>
              ${rates.map((r) => `
                <tr>
                  <td><strong>${BM.esc(r.areaName)}</strong></td>
                  <td>${BM.esc(r.district || "-")}</td>
                  <td>${BM.esc(r.estimatedDays)}</td>
                  <td>${BM.rupiah(r.flatFee)}</td>
                  <td>${r.minOrderFreeShipping !== null ? BM.rupiah(r.minOrderFreeShipping) : "-"}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } catch (err) {
      wrap.innerHTML = `<div class="alert alert-error">${BM.esc(err.message)}</div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    await BMApp.ready;
    const page = document.body.getAttribute("data-page");
    if (page === "home") await initHome();
    else if (page === "katalog") await initCatalog();
    else if (page === "produk") await initProductDetail();
    else if (page === "pengiriman") await initShippingPage();
  });
})();
