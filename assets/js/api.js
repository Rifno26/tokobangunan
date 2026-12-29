(function (global) {
  "use strict";

  const API_BASE = "api";

  async function request(endpoint, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const params = options.params || null;
    let url = `${API_BASE}/${endpoint}`;

    if (params) {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== "") {
          qs.set(k, String(v));
        }
      });
      const str = qs.toString();
      if (str) url += `?${str}`;
    }

    const fetchOpts = {
      method,
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
      },
    };

    if (options.body !== undefined && options.body !== null) {
      fetchOpts.headers["Content-Type"] = "application/json; charset=UTF-8";
      fetchOpts.body = JSON.stringify(options.body);
    }

    let response;
    try {
      response = await fetch(url, fetchOpts);
    } catch (_err) {
      const e = new Error("Tidak dapat menghubungi server proxy PHP. Pastikan Laragon/Apache berjalan.");
      e.status = 0;
      throw e;
    }

    const text = await response.text();
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch (_parseErr) {
      payload = null;
    }

    if (!response.ok || (payload && payload.success === false)) {
      const msg = (payload && payload.message) || `Permintaan gagal (HTTP ${response.status}).`;
      const err = new Error(msg);
      err.status = response.status;
      err.payload = payload;
      throw err;
    }

    return payload ? payload.data : null;
  }

  function esc(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function rupiah(amount) {
    const num = Number(amount || 0);
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  }

  function formatDate(iso) {
    if (!iso) return "-";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  }

  function statusMeta(status) {
    const map = {
      PENDING: { label: "Menunggu Konfirmasi", cls: "badge-warn" },
      CONFIRMED: { label: "Dikonfirmasi", cls: "badge-info" },
      PROCESSING: { label: "Diproses", cls: "badge-navy" },
      READY_FOR_PICKUP: { label: "Siap Diambil", cls: "badge-terracotta" },
      SHIPPED: { label: "Dalam Pengiriman", cls: "badge-info" },
      COMPLETED: { label: "Selesai", cls: "badge-ok" },
      CANCELLED: { label: "Dibatalkan", cls: "badge-err" },
    };
    return map[status] || { label: status || "-", cls: "badge-navy" };
  }

  function safeImgUrl(url) {
    if (!url) return "";
    const trimmed = String(url).trim();
    if (/^(https?:\/\/|\/|[a-zA-Z0-9._-]+\/)/.test(trimmed)) {
      return trimmed;
    }
    return "";
  }

  function toast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const el = document.createElement("div");
    el.className = `toast ${type === "ok" ? "toast-ok" : type === "err" ? "toast-err" : ""}`;
    el.textContent = message;
    container.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 3600);
  }

  global.BM = {
    request,
    esc,
    rupiah,
    formatDate,
    statusMeta,
    safeImgUrl,
    toast,
  };
})(window);
