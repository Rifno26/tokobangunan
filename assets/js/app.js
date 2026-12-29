(function (global) {
  "use strict";

  const state = {
    user: null,
    authChecked: false,
  };

  async function refreshSession() {
    try {
      const user = await BM.request("auth_me.php");
      state.user = user || null;
    } catch (_err) {
      state.user = null;
    }
    state.authChecked = true;
    renderNavAuth();
    await refreshCartBadge();
    return state.user;
  }

  function renderNavAuth() {
    const desktop = document.getElementById("navAuthDesktop");
    const mobile = document.getElementById("mobileAuthLinks");
    const adminLink = document.getElementById("navAdminLink");
    const mobileAdmin = document.getElementById("mobileAdminLink");

    const isAdmin = Boolean(state.user && state.user.role === "ADMIN");
    if (adminLink) adminLink.style.display = isAdmin ? "" : "none";
    if (mobileAdmin) mobileAdmin.style.display = isAdmin ? "" : "none";

    if (desktop) {
      if (state.user) {
        const firstName = String(state.user.fullName || "Akun").trim().split(/\s+/)[0];
        desktop.innerHTML = `
          <a class="btn btn-sm btn-outline-light" href="profil.html">${BM.esc(firstName)}</a>
          <button class="btn btn-sm btn-primary" type="button" id="desktopLogoutBtn">Keluar</button>
        `;
        const btn = document.getElementById("desktopLogoutBtn");
        if (btn) btn.addEventListener("click", handleLogout);
      } else {
        desktop.innerHTML = `
          <a class="btn btn-sm btn-outline-light" href="login.html">Masuk</a>
          <a class="btn btn-sm btn-primary" href="register.html">Daftar</a>
        `;
      }
    }

    if (mobile) {
      if (state.user) {
        mobile.innerHTML = `
          <a href="profil.html">Profil (${BM.esc(state.user.fullName)})</a>
          <button type="button" id="mobileLogoutBtn">Keluar</button>
        `;
        const btn = document.getElementById("mobileLogoutBtn");
        if (btn) btn.addEventListener("click", handleLogout);
      } else {
        mobile.innerHTML = `
          <a href="login.html">Masuk</a>
          <a href="register.html">Daftar Akun</a>
        `;
      }
    }
  }

  async function refreshCartBadge() {
    const badge = document.getElementById("navCartCount");
    if (!badge) return;
    if (!state.user) {
      badge.textContent = "0";
      return;
    }
    try {
      const cart = await BM.request("cart.php");
      badge.textContent = String((cart && cart.totalItems) || 0);
    } catch (_err) {
      badge.textContent = "0";
    }
  }

  async function handleLogout() {
    try {
      await BM.request("auth_logout.php", { method: "POST" });
    } catch (_err) {
      // Tetap lanjutkan redirect
    }
    state.user = null;
    BM.toast("Anda telah keluar dari akun.", "ok");
    window.setTimeout(() => {
      window.location.href = "index.html";
    }, 280);
  }

  function setupMobileDrawer() {
    const btn = document.getElementById("hamburgerBtn");
    const drawer = document.getElementById("mobileDrawer");
    if (!btn || !drawer) return;
    btn.addEventListener("click", () => {
      const open = drawer.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function setupPasswordToggles() {
    document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.getAttribute("data-toggle-pw"));
        if (!input) return;
        const isPw = input.type === "password";
        input.type = isPw ? "text" : "password";
        btn.textContent = isPw ? "Sembunyi" : "Lihat";
      });
    });
  }

  async function addToCart(productId, quantity = 1) {
    if (!state.user) {
      BM.toast("Silakan masuk terlebih dahulu untuk menambahkan ke keranjang.", "err");
      const next = encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search);
      window.setTimeout(() => {
        window.location.href = `login.html?next=${next}`;
      }, 650);
      return false;
    }
    try {
      const cart = await BM.request("cart.php", {
        method: "POST",
        body: { productId: Number(productId), quantity: Number(quantity) },
      });
      const badge = document.getElementById("navCartCount");
      if (badge && cart) badge.textContent = String(cart.totalItems || 0);
      BM.toast("Produk ditambahkan ke keranjang.", "ok");
      return true;
    } catch (err) {
      BM.toast(err.message, "err");
      return false;
    }
  }

  const readyPromise = (async () => {
    setupMobileDrawer();
    setupPasswordToggles();
    return refreshSession();
  })();

  global.BMApp = {
    state,
    ready: readyPromise,
    refreshSession,
    refreshCartBadge,
    handleLogout,
    addToCart,
  };
})(window);
