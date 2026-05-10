(() => {
  const STORAGE_KEYS = {
    session: "sitta_session",
    users: "sitta_custom_users",
    stock: "sitta_custom_stock",
  };

  document.addEventListener("DOMContentLoaded", initApp);

  function initApp() {
    initCurrentYear();
    initModalSystem();
    initLogoutButton();

    const page = document.body.dataset.page;

    if (page === "login") {
      initLoginPage();
    }

    if (page === "dashboard") {
      initDashboardPage();
    }

    if (page === "tracking") {
      initTrackingPage();
    }

    if (page === "stok") {
      initStockPage();
    }
  }

  function initCurrentYear() {
    document.querySelectorAll("[data-current-year]").forEach((element) => {
      element.textContent = String(new Date().getFullYear());
    });
  }

  function initModalSystem() {
    document.querySelectorAll("[data-open-modal]").forEach((button) => {
      button.addEventListener("click", () => {
        openModal(button.dataset.openModal);

        if (button.dataset.openModal === "forgot-modal") {
          const loginEmail = document.getElementById("login-email");
          const forgotEmail = document.getElementById("forgot-email");

          if (loginEmail && forgotEmail && loginEmail.value.trim()) {
            forgotEmail.value = loginEmail.value.trim();
          }
        }
      });
    });

    document.querySelectorAll("[data-close-modal]").forEach((button) => {
      button.addEventListener("click", () => closeModal(button.dataset.closeModal));
    });

    document.querySelectorAll(".modal").forEach((modal) => {
      modal.addEventListener("click", (event) => {
        if (event.target === modal) {
          closeModal(modal.id);
        }
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") {
        return;
      }

      document.querySelectorAll(".modal:not([hidden])").forEach((modal) => {
        closeModal(modal.id);
      });
    });
  }

  function openModal(modalId) {
    const modal = document.getElementById(modalId);

    if (!modal) {
      return;
    }

    modal.hidden = false;
    document.body.classList.add("modal-open");

    const firstInput = modal.querySelector("input, select, textarea, button");
    if (firstInput) {
      firstInput.focus();
    }
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);

    if (!modal) {
      return;
    }

    modal.hidden = true;

    const visibleModals = document.querySelectorAll(".modal:not([hidden])");
    if (visibleModals.length === 0) {
      document.body.classList.remove("modal-open");
    }
  }

  function initLogoutButton() {
    const logoutButton = document.querySelector("[data-action='logout']");

    if (!logoutButton) {
      return;
    }

    logoutButton.addEventListener("click", () => {
      clearSession();
      window.location.href = "index.html?logged_out=1";
    });
  }

  function initLoginPage() {
    renderDemoAccounts();

    const params = new URLSearchParams(window.location.search);
    if (params.get("auth") === "required") {
      showToast("Silakan login untuk membuka halaman tersebut.", "warning");
    }
    if (params.get("logged_out") === "1") {
      showToast("Sesi berhasil diakhiri.", "success");
    }

    const loginForm = document.getElementById("login-form");
    const forgotForm = document.getElementById("forgot-form");
    const registerForm = document.getElementById("register-form");

    if (loginForm) {
      loginForm.addEventListener("submit", handleLoginSubmit);
    }

    if (forgotForm) {
      forgotForm.addEventListener("submit", handleForgotSubmit);
    }

    if (registerForm) {
      registerForm.addEventListener("submit", handleRegisterSubmit);
    }

    document.addEventListener("click", (event) => {
      const fillButton = event.target.closest("[data-fill-account]");
      if (!fillButton) {
        return;
      }

      const emailInput = document.getElementById("login-email");
      const passwordInput = document.getElementById("login-password");

      if (emailInput && passwordInput) {
        emailInput.value = fillButton.dataset.email || "";
        passwordInput.value = fillButton.dataset.password || "";
        passwordInput.focus();
      }
    });
  }

  function renderDemoAccounts() {
    const target = document.getElementById("demo-accounts");

    if (!target) {
      return;
    }

    target.innerHTML = getMergedUsers()
      .map((user) => {
        return `
          <article class="demo-account">
            <div class="demo-account__top">
              <div>
                <div class="demo-account__name">${escapeHTML(user.nama)}</div>
                <div class="demo-account__meta">${escapeHTML(user.role)} • ${escapeHTML(user.lokasi)}</div>
              </div>
              <button
                type="button"
                class="secondary-button"
                data-fill-account
                data-email="${escapeHTML(user.email)}"
                data-password="${escapeHTML(user.password)}"
              >
                Isi Otomatis
              </button>
            </div>
            <div class="demo-account__credentials">
              <strong>Email:</strong> ${escapeHTML(user.email)}<br />
              <strong>Password:</strong> ${escapeHTML(user.password)}
            </div>
          </article>
        `;
      })
      .join("");
  }

  function handleLoginSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    clearFieldErrors(form);

    const formData = new FormData(form);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "").trim();

    let isValid = true;

    if (!email) {
      setFieldError(form, "email", "Email wajib diisi.");
      isValid = false;
    } else if (!isValidEmail(email)) {
      setFieldError(form, "email", "Format email belum valid.");
      isValid = false;
    }

    if (!password) {
      setFieldError(form, "password", "Password wajib diisi.");
      isValid = false;
    }

    if (!isValid) {
      showToast("Periksa kembali email dan password Anda.", "error");
      return;
    }

    const user = getMergedUsers().find((item) => {
      return item.email.toLowerCase() === email.toLowerCase() && item.password === password;
    });

    if (!user) {
      window.alert("email/password yang anda masukkan salah");
      showToast("Kredensial tidak ditemukan pada data dummy.", "error");
      return;
    }

    setSession(user);
    showToast("Login berhasil. Mengalihkan ke dashboard.", "success");

    window.setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 450);
  }

  function handleForgotSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    clearFieldErrors(form);

    const email = String(new FormData(form).get("email") || "").trim();

    if (!email) {
      setFieldError(form, "email", "Email wajib diisi.");
      showToast("Masukkan email untuk reset password.", "error");
      return;
    }

    if (!isValidEmail(email)) {
      setFieldError(form, "email", "Format email belum valid.");
      showToast("Format email belum benar.", "error");
      return;
    }

    showToast(`Instruksi reset password simulasi dikirim ke ${email}.`, "success");
    form.reset();
    closeModal("forgot-modal");
  }

  function handleRegisterSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    clearFieldErrors(form);

    const formData = new FormData(form);
    const nama = String(formData.get("nama") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const role = String(formData.get("role") || "").trim();
    const lokasi = String(formData.get("lokasi") || "").trim();
    const password = String(formData.get("password") || "").trim();

    let isValid = true;

    if (!nama) {
      setFieldError(form, "nama", "Nama wajib diisi.");
      isValid = false;
    }

    if (!email) {
      setFieldError(form, "email", "Email wajib diisi.");
      isValid = false;
    } else if (!isValidEmail(email)) {
      setFieldError(form, "email", "Format email belum valid.");
      isValid = false;
    } else if (getMergedUsers().some((item) => item.email.toLowerCase() === email.toLowerCase())) {
      setFieldError(form, "email", "Email sudah digunakan.");
      isValid = false;
    }

    if (!role) {
      setFieldError(form, "role", "Peran wajib dipilih.");
      isValid = false;
    }

    if (!lokasi) {
      setFieldError(form, "lokasi", "Lokasi wajib diisi.");
      isValid = false;
    }

    if (!password) {
      setFieldError(form, "password", "Password wajib diisi.");
      isValid = false;
    } else if (password.length < 6) {
      setFieldError(form, "password", "Password minimal 6 karakter.");
      isValid = false;
    }

    if (!isValid) {
      showToast("Periksa kembali data pendaftaran.", "error");
      return;
    }

    const savedUsers = readList(STORAGE_KEYS.users);
    savedUsers.push({
      id: Date.now(),
      nama,
      email,
      password,
      role,
      lokasi,
    });
    saveList(STORAGE_KEYS.users, savedUsers);

    form.reset();
    closeModal("register-modal");
    renderDemoAccounts();

    const loginEmail = document.getElementById("login-email");
    const loginPassword = document.getElementById("login-password");
    if (loginEmail && loginPassword) {
      loginEmail.value = email;
      loginPassword.value = password;
    }

    showToast("Akun simulasi berhasil dibuat dan siap dipakai untuk login.", "success");
  }

  function initDashboardPage() {
    const session = requireSession();
    if (!session) {
      return;
    }

    const greeting = document.querySelector("[data-greeting]");
    if (greeting) {
      greeting.textContent = getTimeGreeting();
    }

    renderDashboardSummary();
    renderProgressCards();
    renderStockRecap();
    renderHistoryTable();
    initDashboardTrackingLookup();
  }

  function initDashboardTrackingLookup() {
    const form = document.getElementById("dashboard-tracking-form");
    const input = document.getElementById("dashboard-delivery-order");
    const resultBox = document.getElementById("dashboard-tracking-result");

    if (!form || !input || !resultBox) {
      return;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      searchTracking(form, input, resultBox);
    });

    document.querySelectorAll("[data-dashboard-do-example]").forEach((button) => {
      button.addEventListener("click", () => {
        input.value = button.dataset.dashboardDoExample || "";
        searchTracking(form, input, resultBox);
      });
    });
  }

  function renderDashboardSummary() {
    const target = document.getElementById("summary-grid");
    if (!target) {
      return;
    }

    const stockList = getMergedStock();
    const trackingList = getTrackingList();
    const activeShipments = trackingList.filter((record) => getDeliveryProgress(record.status) < 100).length;
    const deliveredShipments = trackingList.filter((record) => getDeliveryProgress(record.status) === 100).length;
    const totalStock = stockList.reduce((sum, item) => sum + Number(item.stok || 0), 0);

    const metrics = [
      {
        label: "Judul Bahan Ajar",
        value: formatNumber(stockList.length),
      },
      {
        label: "Total Stok Tersedia",
        value: formatNumber(totalStock),
      },
      {
        label: "DO Aktif",
        value: formatNumber(activeShipments),
      },
      {
        label: "DO Selesai",
        value: formatNumber(deliveredShipments),
      },
    ];

    target.innerHTML = metrics
      .map((metric) => {
        return `
          <article class="metric-card">
            <div class="metric-card__label">${escapeHTML(metric.label)}</div>
            <div class="metric-card__value">${escapeHTML(metric.value)}</div>
          </article>
        `;
      })
      .join("");
  }

  function renderProgressCards() {
    const target = document.getElementById("progress-cards");
    if (!target) {
      return;
    }

    const trackingList = getTrackingList();
    target.innerHTML = trackingList
      .map((record) => {
        const progress = getDeliveryProgress(record.status);
        return `
          <article class="report-card">
            <div class="report-card__top">
              <div>
                <h3>${escapeHTML(record.nomorDO)}</h3>
                <p>${escapeHTML(record.nama)}</p>
              </div>
              <span class="status-badge status-badge--${getStatusTone(record.status)}">${escapeHTML(record.status)}</span>
            </div>
            <div class="progress-shell" aria-hidden="true">
              <div class="progress-bar" style="width: ${progress}%"></div>
            </div>
            <div class="progress-meta">
              <span>${escapeHTML(record.ekspedisi)}</span>
              <strong>${progress}%</strong>
            </div>
            <a class="secondary-button" href="tracking.html?do=${encodeURIComponent(record.nomorDO)}">Lihat Tracking</a>
          </article>
        `;
      })
      .join("");
  }

  function renderStockRecap() {
    const target = document.getElementById("stock-recap");
    if (!target) {
      return;
    }

    const recapItems = getMergedStock()
      .slice()
      .sort((left, right) => Number(left.stok) - Number(right.stok))
      .slice(0, 4);

    target.innerHTML = recapItems
      .map((item) => {
        const tone = Number(item.stok) < 200 ? "warning" : "success";
        return `
          <article class="recap-card">
            <div class="stock-card__top">
              <div>
                <h3>${escapeHTML(item.namaBarang)}</h3>
                <p>${escapeHTML(item.kodeBarang)} • ${escapeHTML(item.kodeLokasi)}</p>
              </div>
              <span class="status-badge status-badge--${tone}">${formatNumber(item.stok)} stok</span>
            </div>
            <img src="${escapeHTML(item.cover)}" alt="Cover ${escapeHTML(item.namaBarang)}" />
            <div class="stock-card__meta">
              <span>${escapeHTML(item.jenisBarang)}</span>
              <span>Edisi ${escapeHTML(item.edisi)}</span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderHistoryTable() {
    const target = document.getElementById("history-body");
    if (!target) {
      return;
    }

    target.innerHTML = getTrackingList()
      .map((record) => {
        return `
          <tr>
            <td>${escapeHTML(record.nomorDO)}</td>
            <td>${escapeHTML(record.nama)}</td>
            <td>${escapeHTML(record.ekspedisi)}</td>
            <td><span class="status-badge status-badge--${getStatusTone(record.status)}">${escapeHTML(record.status)}</span></td>
            <td>${escapeHTML(formatDate(record.tanggalKirim))}</td>
            <td>${escapeHTML(record.total)}</td>
          </tr>
        `;
      })
      .join("");
  }

  function initTrackingPage() {
    const session = requireSession();
    if (!session) {
      return;
    }

    const form = document.getElementById("tracking-form");
    const input = document.getElementById("delivery-order");
    const resultBox = document.getElementById("tracking-result");

    if (!form || !input || !resultBox) {
      return;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      searchTracking(form, input, resultBox);
    });

    document.querySelectorAll("[data-do-example]").forEach((button) => {
      button.addEventListener("click", () => {
        input.value = button.dataset.doExample || "";
        searchTracking(form, input, resultBox);
      });
    });

    const params = new URLSearchParams(window.location.search);
    const presetDo = params.get("do");
    if (presetDo) {
      input.value = presetDo;
      searchTracking(form, input, resultBox);
    }
  }

  function searchTracking(form, input, resultBox) {
    clearFieldErrors(form);

    const deliveryOrder = input.value.trim();
    if (!deliveryOrder) {
      setFieldError(form, "deliveryOrder", "Nomor delivery order wajib diisi.");
      showToast("Masukkan nomor DO sebelum mencari.", "error");
      renderTrackingEmpty(resultBox, "Masukkan nomor delivery order untuk memulai pencarian.");
      return;
    }

    const record = getTrackingRecord(deliveryOrder);
    if (!record) {
      showToast("Nomor delivery order tidak ditemukan.", "error");
      renderTrackingEmpty(resultBox, "Data tracking untuk nomor tersebut belum tersedia.");
      return;
    }

    renderTrackingResult(resultBox, record);
  }

  function renderTrackingEmpty(target, message) {
    target.classList.add("empty-state-panel");

    target.innerHTML = `
      <div class="empty-state">
        <h2>Data belum tersedia</h2>
        <p>${escapeHTML(message)}</p>
      </div>
    `;
  }

  function renderTrackingResult(target, record) {
    target.classList.remove("empty-state-panel");

    const progress = getDeliveryProgress(record.status);
    const steps = [
      { label: "DO dibuat", active: true },
      { label: "Diproses gudang", active: progress >= 25 },
      { label: "Dikirim ekspedisi", active: progress >= 55 },
      { label: "Dalam perjalanan", active: progress >= 78 },
      { label: "Diterima", active: progress >= 100 },
    ];

    target.innerHTML = `
      <div class="tracking-layout">
        <div class="tracking-header">
          <div>
            <p class="eyebrow">Hasil Tracking</p>
            <h2>Delivery Order ${escapeHTML(record.nomorDO)}</h2>
            <p>${escapeHTML(record.nama)}</p>
          </div>
          <span class="status-badge status-badge--${getStatusTone(record.status)}">${escapeHTML(record.status)}</span>
        </div>

        <div class="progress-shell" aria-hidden="true">
          <div class="progress-bar" style="width: ${progress}%"></div>
        </div>
        <div class="progress-meta">
          <span>${escapeHTML(record.ekspedisi)}</span>
          <strong>${progress}%</strong>
        </div>

        <div class="tracking-summary">
          <article class="summary-card">
            <div class="summary-card__label">Nama Mahasiswa</div>
            <div class="summary-card__value">${escapeHTML(record.nama)}</div>
          </article>
          <article class="summary-card">
            <div class="summary-card__label">Detail Ekspedisi</div>
            <div class="summary-card__value">${escapeHTML(record.ekspedisi)}</div>
          </article>
          <article class="summary-card">
            <div class="summary-card__label">Tanggal Kirim</div>
            <div class="summary-card__value">${escapeHTML(formatDate(record.tanggalKirim))}</div>
          </article>
          <article class="summary-card">
            <div class="summary-card__label">Jenis Paket</div>
            <div class="summary-card__value">${escapeHTML(record.paket)}</div>
          </article>
          <article class="summary-card">
            <div class="summary-card__label">Total Pembayaran</div>
            <div class="summary-card__value">${escapeHTML(record.total)}</div>
          </article>
        </div>

        <div class="tracking-steps">
          ${steps
        .map((step) => {
          return `
                <article class="tracking-step ${step.active ? "is-active" : ""}">
                  <strong>${escapeHTML(step.label)}</strong>
                </article>
              `;
        })
        .join("")}
        </div>

        <section>
          <div class="section-head">
            <div>
              <p class="eyebrow">Jejak Pengiriman</p>
              <h3>Timeline perjalanan</h3>
            </div>
          </div>
          <ol class="timeline">
            ${record.perjalanan
        .map((item) => {
          return `
                  <li class="timeline-item">
                    <span class="timeline-item__time">${escapeHTML(item.waktu)}</span>
                    <div>${escapeHTML(item.keterangan)}</div>
                  </li>
                `;
        })
        .join("")}
          </ol>
        </section>
      </div>
    `;
  }

  function initStockPage() {
    const session = requireSession();
    if (!session) {
      return;
    }

    const form = document.getElementById("stock-form");
    const searchInput = document.getElementById("stock-search");
    const filterSelect = document.getElementById("stock-filter");
    const coverSelect = document.getElementById("cover");
    const clearFiltersButton = document.getElementById("clear-stock-filters");

    populateLocationFilter();
    renderStockViews();
    updateCoverPreview();

    if (searchInput) {
      searchInput.addEventListener("input", renderStockViews);
    }

    if (filterSelect) {
      filterSelect.addEventListener("change", renderStockViews);
    }

    if (clearFiltersButton) {
      clearFiltersButton.addEventListener("click", clearStockFilters);
    }

    if (coverSelect) {
      coverSelect.addEventListener("change", updateCoverPreview);
    }

    if (form) {
      form.addEventListener("submit", handleStockSubmit);
      form.addEventListener("reset", () => {
        window.setTimeout(() => {
          clearFieldErrors(form);
          updateCoverPreview();
        }, 0);
      });
    }
  }

  function populateLocationFilter() {
    const filterSelect = document.getElementById("stock-filter");
    if (!filterSelect) {
      return;
    }

    const locations = Array.from(
      new Set(getMergedStock().map((item) => item.kodeLokasi))
    ).sort((left, right) => left.localeCompare(right));

    const currentValue = filterSelect.value;
    filterSelect.innerHTML = `<option value="">Semua lokasi</option>${locations
      .map((location) => `<option value="${escapeHTML(location)}">${escapeHTML(location)}</option>`)
      .join("")}`;
    filterSelect.value = currentValue;
  }

  function renderStockViews() {
    const allRecords = getMergedStock();
    const records = getFilteredStock();
    const grid = document.getElementById("stock-grid");
    const body = document.getElementById("stock-body");
    const counter = document.querySelector("[data-stock-count]");

    if (counter) {
      counter.textContent = formatNumber(records.length);
    }

    renderStockOverview(allRecords, records);
    renderStockFilterStatus(records.length, allRecords.length);

    if (grid) {
      if (records.length === 0) {
        grid.innerHTML = `
          <article class="stock-card">
            <h3>Data tidak ditemukan</h3>
            <p>Ubah kata kunci pencarian atau filter lokasi untuk melihat data yang tersedia.</p>
          </article>
        `;
      } else {
        grid.innerHTML = records
          .map((item) => {
            const tone = Number(item.stok) < 200 ? "warning" : "success";
            return `
              <article class="stock-card">
                <img src="${escapeHTML(item.cover)}" alt="Cover ${escapeHTML(item.namaBarang)}" />
                <div class="stock-card__top">
                  <div>
                    <h3>${escapeHTML(item.namaBarang)}</h3>
                    <p>${escapeHTML(item.kodeBarang)} • ${escapeHTML(item.kodeLokasi)}</p>
                  </div>
                  <span class="status-badge status-badge--${tone}">${formatNumber(item.stok)} stok</span>
                </div>
                <div class="stock-card__meta">
                  <span>${escapeHTML(item.jenisBarang)}</span>
                  <span>Edisi ${escapeHTML(item.edisi)}</span>
                </div>
              </article>
            `;
          })
          .join("");
      }
    }

    if (body) {
      if (records.length === 0) {
        body.innerHTML = `
          <tr>
            <td colspan="7">Tidak ada data yang sesuai dengan filter saat ini.</td>
          </tr>
        `;
      } else {
        body.innerHTML = records
          .map((item) => {
            const tone = getStockTone(item.stok);
            const levelLabel = getStockLevelLabel(item.stok);

            return `
              <tr class="stock-row stock-row--${tone}">
                <td><img class="thumb" src="${escapeHTML(item.cover)}" alt="Cover ${escapeHTML(item.namaBarang)}" /></td>
                <td>${escapeHTML(item.kodeLokasi)}</td>
                <td>${escapeHTML(item.kodeBarang)}</td>
                <td>${escapeHTML(item.namaBarang)}</td>
                <td>${escapeHTML(item.jenisBarang)}</td>
                <td>${escapeHTML(item.edisi)}</td>
                <td>
                  <span class="stock-amount stock-amount--${tone}">${formatNumber(item.stok)}</span>
                  <span class="stock-note">${escapeHTML(levelLabel)}</span>
                </td>
              </tr>
            `;
          })
          .join("");
      }
    }
  }

  function renderStockOverview(allRecords, filteredRecords) {
    const target = document.getElementById("stock-overview");
    if (!target) {
      return;
    }

    const totalStock = allRecords.reduce((sum, item) => sum + Number(item.stok || 0), 0);
    const filteredStock = filteredRecords.reduce((sum, item) => sum + Number(item.stok || 0), 0);
    const locationCount = new Set(allRecords.map((item) => item.kodeLokasi)).size;
    const lowStockCount = allRecords.filter((item) => Number(item.stok || 0) < 200).length;

    const cards = [
      {
        label: "Total stok tersimpan",
        value: formatNumber(totalStock),
        meta: `${formatNumber(allRecords.length)} judul bahan ajar`,
      },
      {
        label: "Lokasi distribusi",
        value: formatNumber(locationCount),
        meta: `${formatNumber(filteredRecords.length)} item tampil`,
      },
      {
        label: "Stok hasil filter",
        value: formatNumber(filteredStock),
        meta: `${formatNumber(lowStockCount)} item perlu perhatian`,
      },
    ];

    target.innerHTML = cards
      .map((card) => {
        return `
          <article class="overview-card">
            <div class="overview-card__label">${escapeHTML(card.label)}</div>
            <div class="overview-card__value">${escapeHTML(card.value)}</div>
            <div class="overview-card__meta">${escapeHTML(card.meta)}</div>
          </article>
        `;
      })
      .join("");
  }

  function renderStockFilterStatus(visibleCount, totalCount) {
    const target = document.getElementById("stock-filter-status");
    const searchInput = document.getElementById("stock-search");
    const filterSelect = document.getElementById("stock-filter");

    if (!target) {
      return;
    }

    const keyword = searchInput ? searchInput.value.trim() : "";
    const location = filterSelect ? filterSelect.value.trim() : "";
    const parts = [];

    if (keyword) {
      parts.push(`kata kunci "${keyword}"`);
    }

    if (location) {
      parts.push(`lokasi ${location}`);
    }

    if (parts.length === 0) {
      target.textContent = `Menampilkan semua bahan ajar yang tersedia (${formatNumber(totalCount)} item).`;
      return;
    }

    target.textContent = `Menampilkan ${formatNumber(visibleCount)} dari ${formatNumber(totalCount)} item untuk ${parts.join(" dan ")}.`;
  }

  function getFilteredStock() {
    const searchInput = document.getElementById("stock-search");
    const filterSelect = document.getElementById("stock-filter");
    const keyword = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const selectedLocation = filterSelect ? filterSelect.value.trim() : "";

    return getMergedStock().filter((item) => {
      const matchKeyword =
        !keyword ||
        item.namaBarang.toLowerCase().includes(keyword) ||
        item.kodeBarang.toLowerCase().includes(keyword);

      const matchLocation = !selectedLocation || item.kodeLokasi === selectedLocation;
      return matchKeyword && matchLocation;
    });
  }

  function clearStockFilters() {
    const searchInput = document.getElementById("stock-search");
    const filterSelect = document.getElementById("stock-filter");

    if (searchInput) {
      searchInput.value = "";
    }

    if (filterSelect) {
      filterSelect.value = "";
    }

    renderStockViews();
    showToast("Filter stok berhasil direset.", "info");
  }

  function handleStockSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    clearFieldErrors(form);

    const formData = new FormData(form);
    const newItem = {
      kodeLokasi: String(formData.get("kodeLokasi") || "").trim().toUpperCase(),
      kodeBarang: String(formData.get("kodeBarang") || "").trim().toUpperCase(),
      namaBarang: String(formData.get("namaBarang") || "").trim(),
      jenisBarang: String(formData.get("jenisBarang") || "").trim(),
      edisi: String(formData.get("edisi") || "").trim(),
      stok: Number(formData.get("stok") || 0),
      cover: String(formData.get("cover") || "").trim(),
    };

    let isValid = true;

    if (!newItem.kodeLokasi) {
      setFieldError(form, "kodeLokasi", "Kode lokasi wajib diisi.");
      isValid = false;
    }

    if (!newItem.kodeBarang) {
      setFieldError(form, "kodeBarang", "Kode barang wajib diisi.");
      isValid = false;
    } else if (getMergedStock().some((item) => item.kodeBarang === newItem.kodeBarang)) {
      setFieldError(form, "kodeBarang", "Kode barang sudah ada.");
      isValid = false;
    }

    if (!newItem.namaBarang) {
      setFieldError(form, "namaBarang", "Nama barang wajib diisi.");
      isValid = false;
    }

    if (!newItem.jenisBarang) {
      setFieldError(form, "jenisBarang", "Jenis barang wajib dipilih.");
      isValid = false;
    }

    if (!newItem.edisi) {
      setFieldError(form, "edisi", "Edisi wajib diisi.");
      isValid = false;
    }

    if (!Number.isFinite(newItem.stok) || newItem.stok < 0) {
      setFieldError(form, "stok", "Stok harus bernilai 0 atau lebih.");
      isValid = false;
    }

    if (!newItem.cover) {
      setFieldError(form, "cover", "Cover wajib dipilih.");
      isValid = false;
    }

    if (!isValid) {
      showToast("Periksa kembali form stok bahan ajar.", "error");
      return;
    }

    const customStock = readList(STORAGE_KEYS.stock);
    customStock.push(newItem);
    saveList(STORAGE_KEYS.stock, customStock);

    form.reset();
    populateLocationFilter();
    renderStockViews();
    updateCoverPreview();
    showToast("Baris stok baru berhasil ditambahkan.", "success");
  }

  function updateCoverPreview() {
    const coverSelect = document.getElementById("cover");
    const preview = document.getElementById("cover-preview");

    if (!coverSelect || !preview) {
      return;
    }

    preview.src = coverSelect.value || "assets/img/pengantar_komunikasi.jpg";
    preview.alt = coverSelect.value
      ? `Preview cover ${coverSelect.options[coverSelect.selectedIndex].textContent}`
      : "Preview cover bahan ajar";
  }

  function getStockTone(stockValue) {
    const stock = Number(stockValue || 0);

    if (stock < 200) {
      return "warning";
    }

    if (stock < 350) {
      return "info";
    }

    return "success";
  }

  function getStockLevelLabel(stockValue) {
    const tone = getStockTone(stockValue);

    if (tone === "warning") {
      return "Perlu perhatian";
    }

    if (tone === "info") {
      return "Stok menengah";
    }

    return "Stok aman";
  }

  function getMergedUsers() {
    return clone(dataPengguna).concat(readList(STORAGE_KEYS.users));
  }

  function getMergedStock() {
    return clone(dataBahanAjar).concat(readList(STORAGE_KEYS.stock));
  }

  function getTrackingList() {
    return Object.keys(dataTracking).map((key) => normalizeTrackingRecord(dataTracking[key], key));
  }

  function getTrackingRecord(deliveryOrder) {
    if (!dataTracking[deliveryOrder]) {
      return null;
    }

    return normalizeTrackingRecord(dataTracking[deliveryOrder], deliveryOrder);
  }

  function normalizeTrackingRecord(record, key) {
    const normalized = clone(record);
    normalized.nomorDO = key;
    normalized.status = deriveTrackingStatus(normalized);
    return normalized;
  }

  function deriveTrackingStatus(record) {
    const lastNote = record.perjalanan && record.perjalanan.length
      ? String(record.perjalanan[record.perjalanan.length - 1].keterangan || "").toLowerCase()
      : "";

    if (lastNote.includes("selesai antar") || lastNote.includes("penerima")) {
      return "Selesai Diterima";
    }

    if (String(record.status || "").toLowerCase().includes("perjalanan")) {
      return "Dalam Perjalanan";
    }

    if (String(record.status || "").toLowerCase().includes("dikirim")) {
      return "Dikirim";
    }

    return String(record.status || "Diproses");
  }

  function getDeliveryProgress(status) {
    if (status === "Selesai Diterima") {
      return 100;
    }
    if (status === "Dalam Perjalanan") {
      return 78;
    }
    if (status === "Dikirim") {
      return 55;
    }
    return 25;
  }

  function getStatusTone(status) {
    if (status === "Selesai Diterima") {
      return "success";
    }
    if (status === "Dalam Perjalanan") {
      return "warning";
    }
    if (status === "Dikirim") {
      return "info";
    }
    return "danger";
  }

  function getTimeGreeting() {
    const hour = new Date().getHours();

    if (hour < 11) {
      return "Selamat pagi";
    }
    if (hour < 15) {
      return "Selamat siang";
    }
    if (hour < 18) {
      return "Selamat sore";
    }
    return "Selamat malam";
  }

  function requireSession() {
    const session = getSession();

    if (!session) {
      window.location.href = "index.html?auth=required";
      return null;
    }

    populateSessionUI(session);
    return session;
  }

  function populateSessionUI(session) {
    document.querySelectorAll("[data-user-name]").forEach((element) => {
      element.textContent = session.nama;
    });

    document.querySelectorAll("[data-user-role]").forEach((element) => {
      element.textContent = session.role;
    });

    document.querySelectorAll("[data-user-location]").forEach((element) => {
      element.textContent = session.lokasi;
    });
  }

  function setSession(user) {
    const session = {
      id: user.id,
      nama: user.nama,
      email: user.email,
      role: user.role,
      lokasi: user.lokasi,
    };

    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.session);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.session);
  }

  function readList(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch (error) {
      return [];
    }
  }

  function saveList(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function setFieldError(form, fieldName, message) {
    const input = form.querySelector(`[name="${fieldName}"]`);
    const error = form.querySelector(`[data-error-for="${fieldName}"]`);

    if (input) {
      input.setAttribute("aria-invalid", "true");
    }
    if (error) {
      error.textContent = message;
    }
  }

  function clearFieldErrors(form) {
    form.querySelectorAll("[aria-invalid='true']").forEach((element) => {
      element.removeAttribute("aria-invalid");
    });
    form.querySelectorAll(".field-error").forEach((element) => {
      element.textContent = "";
    });
  }

  function showToast(message, tone) {
    const stack = document.getElementById("toast-stack");
    if (!stack) {
      return;
    }

    const toast = document.createElement("div");
    toast.className = `toast toast--${tone || "info"}`;
    toast.textContent = message;
    stack.appendChild(toast);

    window.setTimeout(() => {
      toast.remove();
    }, 2800);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function formatNumber(value) {
    return new Intl.NumberFormat("id-ID").format(Number(value) || 0);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function escapeHTML(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }
})();
