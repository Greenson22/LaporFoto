// =========================================================================
// STATE & DATA AWAL (Pre-loaded dummy/placeholder)
// =========================================================================
const uid = () => "id_" + Math.random().toString(36).slice(2, 10);

const PAPER_SIZES = {
  a4: { label: "A4", width: "210mm", height: "297mm" },
  f4: { label: "F4 / Folio", width: "215mm", height: "330mm" },
  letter: { label: "Letter", width: "215.9mm", height: "279.4mm" },
  legal: { label: "Legal", width: "215.9mm", height: "355.6mm" },
  a5: { label: "A5", width: "148mm", height: "210mm" },
  a3: { label: "A3", width: "297mm", height: "420mm" },
};

const STAGING_ID = "__staging__";

let state = {
  projectName: "Laporan Kelompok Tani",
  settings: {
    labelSize: 18,
    labelColor: "#ffffff",
    photoFit: "cover",
    paperSize: "a4",
    gridCols: 2,
  },
  staging: [],
  sections: [
    {
      id: "sec_awal",
      title: "Pembersihan Lahan",
      subtitle: "Kelompok Tani Soko Indah",
      pageBreak: false,
      photos: [
        {
          id: "ph_demo_1",
          name: "Anita Sayow",
          src: "https://placehold.co/600x800/1e5631/ffffff?text=Contoh+Foto+1%0A(Klik+Edit+untuk+Ganti)",
        },
        {
          id: "ph_demo_2",
          name: "Admi Sual",
          src: "https://placehold.co/600x800/2e7d32/ffffff?text=Contoh+Foto+2%0A(Klik+Edit+untuk+Ganti)",
        },
      ],
    },
  ],
};

// Variabel bantu untuk upload & drag-drop
let tempImageDataUrl = "";
let tempMultiPhotos = [];
let dragPayload = null;
let confirmCallback = null;

// =========================================================================
// UTILITAS UI (Toast & Modal Konfirmasi)
// =========================================================================
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  const text = document.getElementById("toastMessage");
  text.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add("hidden");
  }, 2800);
}

function askConfirm(title, message, onConfirm) {
  document.getElementById("confirmTitle").textContent = title;
  document.getElementById("confirmMessage").textContent = message;
  confirmCallback = onConfirm;
  const modal = document.getElementById("confirmModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeConfirmModal() {
  const modal = document.getElementById("confirmModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  confirmCallback = null;
}

document.getElementById("confirmYesBtn").addEventListener("click", () => {
  if (typeof confirmCallback === "function") {
    confirmCallback();
  }
  closeConfirmModal();
});

// =========================================================================
// PENGATURAN GLOBAL (Ukuran/Warna Nama & Mode Foto)
// =========================================================================
function applyPaperSize(paperKey) {
  const paper = PAPER_SIZES[paperKey] || PAPER_SIZES.a4;
  const sheet = document.getElementById("reportSheet");
  if (sheet) {
    sheet.style.maxWidth = paper.width;
    sheet.style.minHeight = paper.height;
  }

  let styleEl = document.getElementById("dynamicPageStyle");
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "dynamicPageStyle";
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@page { size: ${paper.width} ${paper.height} portrait; margin: 10mm; }`;
}

function applyGridCols(cols) {
  const safeCols = Math.min(6, Math.max(1, Number(cols) || 2));
  const sheet = document.getElementById("reportSheet");
  if (sheet) {
    sheet.style.setProperty("--grid-cols", String(safeCols));
  }
}

function updateGlobalSettings() {
  const size = Number(document.getElementById("labelSize").value);
  const color = document.getElementById("labelColor").value;
  const fit = document.getElementById("photoFit").value;
  const paperSize = document.getElementById("paperSize").value;
  const gridColsEl = document.getElementById("gridCols");
  const gridCols = gridColsEl ? Number(gridColsEl.value) || 2 : 2;

  state.settings.labelSize = size;
  state.settings.labelColor = color;
  state.settings.photoFit = fit;
  state.settings.paperSize = paperSize;
  state.settings.gridCols = gridCols;

  document.getElementById("labelSizeVal").textContent = size + "px";
  applyPaperSize(paperSize);
  applyGridCols(gridCols);
  renderReport();
}

function printReport() {
  const modal = document.getElementById("printModal");
  if (!modal) {
    try {
      window.print();
    } catch (err) {
      showToast("Tidak dapat membuka dialog cetak di browser ini.");
    }
    return;
  }
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closePrintModal() {
  const modal = document.getElementById("printModal");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function compressImageElementForPrint(img, maxWidth = 1000, quality = 0.68) {
  return new Promise((resolve) => {
    const originalSrc = img.src;
    if (!originalSrc) {
      resolve(null);
      return;
    }

    const doCompress = () => {
      try {
        const natW = img.naturalWidth;
        const natH = img.naturalHeight;
        if (!natW || !natH) {
          resolve(null);
          return;
        }
        const scale = natW > maxWidth ? maxWidth / natW : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(natW * scale));
        canvas.height = Math.max(1, Math.round(natH * scale));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedUrl = canvas.toDataURL("image/jpeg", quality);
        resolve({ img, originalSrc, compressedUrl });
      } catch (err) {
        // Lewati jika gambar lintas domain (CORS tainted canvas)
        resolve(null);
      }
    };

    if (img.complete) {
      doCompress();
    } else {
      img.addEventListener("load", doCompress, { once: true });
      img.addEventListener("error", () => resolve(null), { once: true });
    }
  });
}

async function executePrint() {
  const selected =
    document.querySelector('input[name="printQuality"]:checked')?.value ||
    "original";
  const btn = document.getElementById("confirmPrintBtn");

  if (selected === "original") {
    closePrintModal();
    try {
      window.print();
    } catch (err) {
      showToast("Tidak dapat membuka dialog cetak di browser ini.");
    }
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = "Mengompresi foto...";
  }

  const imgs = Array.from(document.querySelectorAll("#reportSheet img"));
  const results = await Promise.all(
    imgs.map((img) => compressImageElementForPrint(img, 1000, 0.68)),
  );
  const replaced = results.filter(Boolean);

  replaced.forEach(({ img, compressedUrl }) => {
    img.src = compressedUrl;
  });

  if (btn) {
    btn.disabled = false;
    btn.textContent = "Lanjutkan Cetak / PDF";
  }
  closePrintModal();

  const restoreOriginals = () => {
    replaced.forEach(({ img, originalSrc }) => {
      img.src = originalSrc;
    });
  };
  window.addEventListener("afterprint", restoreOriginals, { once: true });

  // Beri jeda singkat agar browser merender gambar hasil kompresi
  setTimeout(() => {
    try {
      window.print();
    } catch (err) {
      restoreOriginals();
      showToast("Tidak dapat membuka dialog cetak di browser ini.");
    }
  }, 100);
}

function openResetConfirm() {
  askConfirm(
    "Reset Semua Laporan?",
    "Seluruh header bagian dan foto yang sudah dimasukkan akan dihapus.",
    () => {
      state.sections = [
        {
          id: uid(),
          title: "Pembersihan Lahan",
          subtitle: "Kelompok Tani Soko Indah",
          pageBreak: false,
          photos: [],
        },
      ];
      renderReport();
      showToast("Laporan berhasil direset.");
    },
  );
}

// =========================================================================
// RENDER HALAMAN LAPORAN A4
// =========================================================================
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateMemberNameSuggestions() {
  const datalist = document.getElementById("memberNameSuggestions");
  if (!datalist) return;

  const uniqueMap = new Map();
  const addName = (raw) => {
    const clean = String(raw || "").trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!uniqueMap.has(key)) uniqueMap.set(key, clean);
  };

  state.sections.forEach((sec) => {
    (sec.photos || []).forEach((ph) => addName(ph.name));
  });
  (state.staging || []).forEach((ph) => addName(ph.name));

  const names = Array.from(uniqueMap.values()).sort((a, b) =>
    a.localeCompare(b, "id", { sensitivity: "base" }),
  );

  datalist.innerHTML = names
    .map((name) => `<option value="${escapeHtml(name)}"></option>`)
    .join("");
}

function renderReport() {
  const container = document.getElementById("reportSheet");
  container.innerHTML = "";
  updateMemberNameSuggestions();

  if (state.sections.length === 0) {
    container.innerHTML = `
    <div class="no-print py-24 text-center text-slate-500">
      <p class="font-semibold text-base mb-2">Belum ada bagian laporan.</p>
      <button onclick="openHeaderModal()" class="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold cursor-pointer">
        + Tambah Header Bagian Baru
      </button>
    </div>
  `;
    return;
  }

  state.sections.forEach((sec, secIndex) => {
    const secEl = document.createElement("section");
    if (secIndex > 0) {
      secEl.classList.add("page-break-before");
    }

    // Header Bagian
    const headerEl = document.createElement("div");
    headerEl.className =
      "section-header text-center" +
      (secIndex === 0 ? " first-section" : "");
    headerEl.innerHTML = `
    <div class="hover-actions no-print absolute right-0 top-0 flex items-center gap-1 bg-white/95 rounded-lg border border-slate-200 p-1 shadow-sm">
      <select
        title="Urutkan foto di bagian ini"
        onchange="setSectionSortMode('${sec.id}', this.value)"
        class="text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
      >
        <option value="manual" ${!sec.sortMode || sec.sortMode === "manual" ? "selected" : ""}>Manual</option>
        <option value="asc" ${sec.sortMode === "asc" ? "selected" : ""}>A–Z</option>
        <option value="desc" ${sec.sortMode === "desc" ? "selected" : ""}>Z–A</option>
      </select>
      ${
        secIndex > 0
          ? `<button title="Geser bagian ke atas" onclick="moveSection('${sec.id}', -1)" class="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
        </svg>
      </button>`
          : ""
      }
      ${
        secIndex < state.sections.length - 1
          ? `<button title="Geser bagian ke bawah" onclick="moveSection('${sec.id}', 1)" class="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>`
          : ""
      }
      <button title="Tambah foto ke bagian ini" onclick="openPhotoModal('${sec.id}')" class="p-1.5 rounded hover:bg-emerald-50 text-emerald-700 cursor-pointer">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </button>
      <button title="Edit header" onclick="openHeaderModal('${sec.id}')" class="p-1.5 rounded hover:bg-blue-50 text-blue-700 cursor-pointer">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      </button>
      <button title="Hapus bagian" onclick="deleteHeader('${sec.id}')" class="p-1.5 rounded hover:bg-rose-50 text-rose-600 cursor-pointer">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
    <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">${escapeHtml(sec.title)}</h2>
    ${sec.subtitle ? `<p class="text-sm sm:text-base font-medium text-slate-600 mt-0.5">${escapeHtml(sec.subtitle)}</p>` : ""}
    ${sec.pageBreak && secIndex > 0 ? `<span class="no-print inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-500 rounded-full">Halaman Baru (Page Break)</span>` : ""}
  `;
    secEl.appendChild(headerEl);

    // Grid Foto 2x2
    const gridEl = document.createElement("div");
    gridEl.className = "photo-grid";

    sec.photos.forEach((ph, phIndex) => {
      const card = document.createElement("div");
      card.className = "photo-card";
      card.setAttribute("draggable", "true");
      card.dataset.secId = sec.id;
      card.dataset.photoId = ph.id;

      // Event Drag & Drop untuk menukar urutan foto
      card.addEventListener("dragstart", (e) => {
        dragPayload = { secId: sec.id, photoId: ph.id };
        card.classList.add("dragging");
        e.dataTransfer.effectAllowed = "move";
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
        document
          .querySelectorAll(
            ".drag-over, .drop-insert-before, .drop-insert-after",
          )
          .forEach((el) =>
            el.classList.remove(
              "drag-over",
              "drop-insert-before",
              "drop-insert-after",
            ),
          );
        dragPayload = null;
      });
      card.addEventListener("dragover", (e) => {
        e.preventDefault();
        if (!dragPayload || dragPayload.photoId === ph.id) return;
        if (dragPayload.secId === STAGING_ID) {
          const rect = card.getBoundingClientRect();
          const isBefore = e.clientX < rect.left + rect.width / 2;
          card.classList.toggle("drop-insert-before", isBefore);
          card.classList.toggle("drop-insert-after", !isBefore);
          card.classList.remove("drag-over");
        } else {
          card.classList.add("drag-over");
        }
      });
      card.addEventListener("dragleave", () => {
        card.classList.remove(
          "drag-over",
          "drop-insert-before",
          "drop-insert-after",
        );
      });
      card.addEventListener("drop", (e) => {
        e.preventDefault();
        const isBefore = card.classList.contains("drop-insert-before");
        card.classList.remove(
          "drag-over",
          "drop-insert-before",
          "drop-insert-after",
        );
        if (!dragPayload || dragPayload.photoId === ph.id) return;
        if (dragPayload.secId === STAGING_ID) {
          const targetIdx = isBefore ? phIndex : phIndex + 1;
          insertStagingPhotoAt(dragPayload.photoId, sec.id, targetIdx);
        } else {
          swapPhotos(dragPayload.secId, dragPayload.photoId, sec.id, ph.id);
        }
      });

      const imgFitClass =
        state.settings.photoFit === "contain"
          ? "object-contain"
          : "object-cover";

      card.innerHTML = `
      <div class="photo-frame cursor-zoom-in" onclick="openPhotoPreview('${sec.id}', '${ph.id}')" title="Klik untuk melihat & zoom foto">
        <img src="${ph.src}" alt="${escapeHtml(ph.name)}" class="${imgFitClass}" onerror="this.src='https://placehold.co/600x800/e2e8f0/475569?text=Foto+Tidak+Ditemukan'" />
        <div class="member-name-label" style="font-size: ${state.settings.labelSize}px; color: ${state.settings.labelColor};">
          ${escapeHtml(ph.name)}
        </div>
      </div>
      <!-- Tombol Pindah / Edit / Hapus Foto saat hover -->
      <div class="hover-actions no-print absolute top-2 left-2 flex items-center gap-0.5 bg-white/95 rounded-lg p-1 shadow border border-slate-200">
        ${
          phIndex > 0
            ? `<button title="Geser ke kiri / atas" onclick="movePhoto('${sec.id}', '${ph.id}', -1)" class="p-1.5 rounded hover:bg-slate-100 text-slate-700 cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>`
            : ""
        }
        ${
          phIndex < sec.photos.length - 1
            ? `<button title="Geser ke kanan / bawah" onclick="movePhoto('${sec.id}', '${ph.id}', 1)" class="p-1.5 rounded hover:bg-slate-100 text-slate-700 cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>`
            : ""
        }
        <button title="Edit nama/foto" onclick="openPhotoModal('${sec.id}', '${ph.id}')" class="p-1.5 rounded hover:bg-blue-50 text-blue-700 cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
        <button title="Hapus foto" onclick="deletePhoto('${sec.id}', '${ph.id}')" class="p-1.5 rounded hover:bg-rose-50 text-rose-600 cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    `;
      gridEl.appendChild(card);
    });

    // Slot Tambah Foto Cepat (Hanya tampil di layar, hilang saat dicetak)
    const emptySlot = document.createElement("button");
    emptySlot.type = "button";
    emptySlot.onclick = () => openPhotoModal(sec.id);
    emptySlot.className =
      "empty-slot-hint no-print border-2 border-dashed border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/40 rounded-lg min-h-[200px] flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-emerald-600 transition p-4 cursor-pointer";
    // Izinkan menjatuhkan kartu foto ke slot kosong untuk memindahkan ke bagian ini
    emptySlot.addEventListener("dragover", (e) => {
      if (!dragPayload) return;
      e.preventDefault();
      emptySlot.classList.add("drag-over");
    });
    emptySlot.addEventListener("dragleave", () => {
      emptySlot.classList.remove("drag-over");
    });
    emptySlot.addEventListener("drop", (e) => {
      e.preventDefault();
      emptySlot.classList.remove("drag-over");
      if (!dragPayload) return;
      movePhotoToSection(dragPayload.secId, dragPayload.photoId, sec.id);
    });
    emptySlot.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
      <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
    </svg>
    <span class="text-xs font-semibold">Tambah Foto ke "${escapeHtml(sec.title)}"</span>
    <span class="text-[11px] opacity-75">Bisa pilih banyak sekaligus atau seret foto ke sini</span>
  `;
    gridEl.appendChild(emptySlot);

    secEl.appendChild(gridEl);
    container.appendChild(secEl);
  });
}

// =========================================================================
// CRUD HEADER BAGIAN
// =========================================================================
function openHeaderModal(sectionId = "") {
  const modal = document.getElementById("headerModal");
  const titleEl = document.getElementById("headerModalTitle");
  const idInput = document.getElementById("editHeaderId");
  const titleInput = document.getElementById("headerTitleInput");
  const subtitleInput = document.getElementById("headerSubtitleInput");
  const pageBreakInput = document.getElementById("headerPageBreakInput");

  if (sectionId) {
    const sec = state.sections.find((s) => s.id === sectionId);
    if (!sec) return;
    titleEl.textContent = "Edit Header Bagian";
    idInput.value = sec.id;
    titleInput.value = sec.title;
    subtitleInput.value = sec.subtitle || "";
    pageBreakInput.checked = !!sec.pageBreak;
  } else {
    titleEl.textContent = "Tambah Header Bagian Baru";
    idInput.value = "";
    titleInput.value = "";
    subtitleInput.value =
      state.sections[0]?.subtitle || "Kelompok Tani Soko Indah";
    pageBreakInput.checked = state.sections.length > 0;
  }

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  setTimeout(() => titleInput.focus(), 50);
}

function closeHeaderModal() {
  const modal = document.getElementById("headerModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function saveHeader(e) {
  e.preventDefault();
  const id = document.getElementById("editHeaderId").value;
  const title = document.getElementById("headerTitleInput").value.trim();
  const subtitle = document
    .getElementById("headerSubtitleInput")
    .value.trim();
  const pageBreak = document.getElementById(
    "headerPageBreakInput",
  ).checked;

  if (!title) return;

  if (id) {
    const sec = state.sections.find((s) => s.id === id);
    if (sec) {
      sec.title = title;
      sec.subtitle = subtitle;
      sec.pageBreak = pageBreak;
      showToast("Header bagian diperbarui.");
    }
  } else {
    state.sections.push({
      id: uid(),
      title,
      subtitle,
      pageBreak,
      photos: [],
    });
    showToast("Header bagian baru ditambahkan.");
  }

  closeHeaderModal();
  renderReport();
}

function deleteHeader(sectionId) {
  const sec = state.sections.find((s) => s.id === sectionId);
  if (!sec) return;
  askConfirm(
    "Hapus Bagian Ini?",
    `Bagian "${sec.title}" beserta ${sec.photos.length} foto di dalamnya akan dihapus.`,
    () => {
      state.sections = state.sections.filter((s) => s.id !== sectionId);
      renderReport();
      showToast("Bagian berhasil dihapus.");
    },
  );
}

function moveSection(sectionId, direction) {
  const idx = state.sections.findIndex((s) => s.id === sectionId);
  const targetIdx = idx + direction;
  if (idx === -1 || targetIdx < 0 || targetIdx >= state.sections.length) {
    return;
  }
  const temp = state.sections[idx];
  state.sections[idx] = state.sections[targetIdx];
  state.sections[targetIdx] = temp;
  renderReport();
  showToast("Posisi bagian dipindahkan.");
}

// =========================================================================
// CRUD FOTO & DRAG-DROP
// =========================================================================
function cleanNameFromFilename(filename) {
  return String(filename || "")
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function renderMultiPhotoList() {
  const wrap = document.getElementById("multiPhotoListWrap");
  const list = document.getElementById("multiPhotoList");
  const countEl = document.getElementById("multiPhotoCount");
  const singleNameWrap = document.getElementById("singleNameWrap");
  const nameInput = document.getElementById("photoMemberName");
  const previewWrap = document.getElementById("modalImagePreviewWrap");
  const saveBtn = document.getElementById("savePhotoBtn");

  if (tempMultiPhotos.length > 1) {
    wrap.classList.remove("hidden");
    previewWrap.classList.add("hidden");
    singleNameWrap.classList.add("hidden");
    nameInput.required = false;
    countEl.textContent = tempMultiPhotos.length;
    saveBtn.textContent = `Simpan ${tempMultiPhotos.length} Foto`;

    list.innerHTML = "";
    tempMultiPhotos.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className =
        "flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-slate-50";
      row.innerHTML = `
        <img src="${item.src}" alt="" class="w-10 h-12 object-cover rounded-lg border border-slate-200 shrink-0 bg-white" />
        <input
          type="text"
          value="${escapeHtml(item.name)}"
          placeholder="Nama anggota"
          oninput="updateMultiPhotoName(${idx}, this.value)"
          class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="button"
          title="Hapus dari daftar"
          onclick="removeMultiPhoto(${idx})"
          class="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      `;
      list.appendChild(row);
    });
  } else {
    wrap.classList.add("hidden");
    list.innerHTML = "";
    singleNameWrap.classList.remove("hidden");
    nameInput.required = true;
    saveBtn.textContent = "Simpan Foto";
    if (tempMultiPhotos.length === 1) {
      tempImageDataUrl = tempMultiPhotos[0].src;
      document.getElementById("modalImagePreview").src = tempImageDataUrl;
      previewWrap.classList.remove("hidden");
      if (!nameInput.value.trim()) {
        nameInput.value = tempMultiPhotos[0].name;
      }
    }
  }
}

function updateMultiPhotoName(idx, value) {
  if (tempMultiPhotos[idx]) {
    tempMultiPhotos[idx].name = value;
  }
}

function removeMultiPhoto(idx) {
  tempMultiPhotos.splice(idx, 1);
  renderMultiPhotoList();
}

function openPhotoModal(sectionId = "", photoId = "") {
  if (state.sections.length === 0) {
    showToast("Tambahkan header bagian terlebih dahulu.");
    openHeaderModal();
    return;
  }

  const modal = document.getElementById("photoModal");
  const modalTitle = document.getElementById("photoModalTitle");
  const secSelect = document.getElementById("photoSectionSelect");
  const editSecInput = document.getElementById("editPhotoSectionId");
  const editPhotoInput = document.getElementById("editPhotoId");
  const nameInput = document.getElementById("photoMemberName");
  const fileInput = document.getElementById("photoFileInput");
  const previewWrap = document.getElementById("modalImagePreviewWrap");
  const previewImg = document.getElementById("modalImagePreview");
  const fileHint = document.getElementById("photoFileHint");
  const singleNameWrap = document.getElementById("singleNameWrap");
  const multiWrap = document.getElementById("multiPhotoListWrap");
  const saveBtn = document.getElementById("savePhotoBtn");

  // Isi opsi dropdown bagian
  secSelect.innerHTML = state.sections
    .map((s) => `<option value="${s.id}">${escapeHtml(s.title)}</option>`)
    .join("");

  fileInput.value = "";
  tempImageDataUrl = "";
  tempMultiPhotos = [];
  multiWrap.classList.add("hidden");
  singleNameWrap.classList.remove("hidden");
  nameInput.required = true;
  saveBtn.textContent = "Simpan Foto";

  if (photoId && sectionId) {
    const sec = state.sections.find((s) => s.id === sectionId);
    const ph = sec?.photos.find((p) => p.id === photoId);
    if (!ph) return;

    modalTitle.textContent = "Edit Foto & Nama Anggota";
    editSecInput.value = sectionId;
    editPhotoInput.value = photoId;
    secSelect.value = sectionId;
    nameInput.value = ph.name;
    previewImg.src = ph.src;
    previewWrap.classList.remove("hidden");
    fileInput.required = false;
    fileInput.multiple = false;
    fileHint.textContent =
      "Biarkan kosong jika tidak ingin mengganti gambar.";
  } else {
    modalTitle.textContent = "Tambah Foto Anggota";
    editSecInput.value = "";
    editPhotoInput.value = "";
    // Default ke bagian yang diklik atau bagian terakhir
    secSelect.value =
      sectionId || state.sections[state.sections.length - 1].id;
    nameInput.value = "";
    previewWrap.classList.add("hidden");
    previewImg.src = "";
    fileInput.required = true;
    fileInput.multiple = true;
    fileHint.textContent =
      "Bisa pilih 1 atau banyak foto sekaligus dari komputer atau galeri HP.";
  }

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  setTimeout(() => nameInput.focus(), 50);
}

function closePhotoModal() {
  const modal = document.getElementById("photoModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function previewSelectedFile(e) {
  const files = Array.from(e.target.files || []);
  if (files.length === 0) return;

  const isEditMode = !!document.getElementById("editPhotoId").value;

  if (isEditMode || files.length === 1) {
    const file = files[0];
    const reader = new FileReader();
    reader.onload = (ev) => {
      tempImageDataUrl = ev.target.result;
      tempMultiPhotos = isEditMode
        ? []
        : [
            {
              name: cleanNameFromFilename(file.name),
              src: tempImageDataUrl,
            },
          ];
      document.getElementById("modalImagePreview").src = tempImageDataUrl;
      document
        .getElementById("modalImagePreviewWrap")
        .classList.remove("hidden");
      const nameInput = document.getElementById("photoMemberName");
      if (!isEditMode && !nameInput.value.trim()) {
        nameInput.value = cleanNameFromFilename(file.name);
      }
      if (!isEditMode) renderMultiPhotoList();
    };
    reader.readAsDataURL(file);
    return;
  }

  // Mode Banyak Foto Sekaligus
  const readers = files.map(
    (file) =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          resolve({
            name: cleanNameFromFilename(file.name),
            src: ev.target.result,
          });
        };
        reader.readAsDataURL(file);
      }),
  );

  Promise.all(readers).then((results) => {
    tempMultiPhotos = results;
    tempImageDataUrl = "";
    renderMultiPhotoList();
  });
}

function savePhoto(e) {
  e.preventDefault();
  const targetSecId = document.getElementById("photoSectionSelect").value;
  const oldSecId = document.getElementById("editPhotoSectionId").value;
  const photoId = document.getElementById("editPhotoId").value;
  const memberName = document
    .getElementById("photoMemberName")
    .value.trim();

  const targetSec = state.sections.find((s) => s.id === targetSecId);
  if (!targetSec) return;

  if (photoId && oldSecId) {
    if (!memberName) return;
    // Mode Edit
    const oldSec = state.sections.find((s) => s.id === oldSecId);
    const phIndex =
      oldSec?.photos.findIndex((p) => p.id === photoId) ?? -1;
    if (oldSec && phIndex > -1) {
      const updatedPhoto = {
        ...oldSec.photos[phIndex],
        name: memberName,
        src: tempImageDataUrl || oldSec.photos[phIndex].src,
      };
      if (oldSecId === targetSecId) {
        oldSec.photos[phIndex] = updatedPhoto;
      } else {
        oldSec.photos.splice(phIndex, 1);
        targetSec.photos.push(updatedPhoto);
      }
      showToast("Data foto berhasil diperbarui.");
    }
  } else if (tempMultiPhotos.length > 1) {
    // Mode Tambah Banyak Foto Sekaligus
    tempMultiPhotos.forEach((item, idx) => {
      targetSec.photos.push({
        id: uid(),
        name: (item.name || "").trim() || `Anggota ${idx + 1}`,
        src: item.src,
      });
    });
    showToast(
      `${tempMultiPhotos.length} foto berhasil ditambahkan ke laporan.`,
    );
  } else {
    // Mode Tambah 1 Foto
    if (!memberName) return;
    if (!tempImageDataUrl) {
      showToast("Silakan pilih file foto terlebih dahulu.");
      return;
    }
    targetSec.photos.push({
      id: uid(),
      name: memberName,
      src: tempImageDataUrl,
    });
    showToast("Foto berhasil ditambahkan ke laporan.");
  }

  closePhotoModal();
  renderReport();
}

function movePhoto(sectionId, photoId, direction) {
  const sec = state.sections.find((s) => s.id === sectionId);
  if (!sec) return;
  const idx = sec.photos.findIndex((p) => p.id === photoId);
  const targetIdx = idx + direction;
  if (idx === -1 || targetIdx < 0 || targetIdx >= sec.photos.length) {
    return;
  }
  const temp = sec.photos[idx];
  sec.photos[idx] = sec.photos[targetIdx];
  sec.photos[targetIdx] = temp;
  renderReport();
  showToast("Posisi foto dipindahkan.");
}

function movePhotoToSection(srcSecId, srcPhotoId, dstSecId) {
  const dstSec = state.sections.find((s) => s.id === dstSecId);
  if (!dstSec) return;

  if (srcSecId === STAGING_ID) {
    const srcIdx = state.staging.findIndex((p) => p.id === srcPhotoId);
    if (srcIdx === -1) return;
    const [moved] = state.staging.splice(srcIdx, 1);
    dstSec.photos.push(moved);
    renderReport();
    renderStaging();
    showToast(`Foto dipindahkan ke "${dstSec.title}".`);
    return;
  }

  const srcSec = state.sections.find((s) => s.id === srcSecId);
  if (!srcSec) return;
  const srcIdx = srcSec.photos.findIndex((p) => p.id === srcPhotoId);
  if (srcIdx === -1) return;
  const [moved] = srcSec.photos.splice(srcIdx, 1);
  dstSec.photos.push(moved);
  renderReport();
  showToast(`Foto dipindahkan ke "${dstSec.title}".`);
}

function movePhotoToStaging(srcSecId, srcPhotoId) {
  if (srcSecId === STAGING_ID) return;
  const srcSec = state.sections.find((s) => s.id === srcSecId);
  if (!srcSec) return;
  const srcIdx = srcSec.photos.findIndex((p) => p.id === srcPhotoId);
  if (srcIdx === -1) return;
  const [moved] = srcSec.photos.splice(srcIdx, 1);
  state.staging.push(moved);
  renderReport();
  renderStaging();
  showToast("Foto disimpan ke Laci Sementara.");
}

function sortSectionPhotos(sec) {
  if (!sec || !Array.isArray(sec.photos)) return;
  if (sec.sortMode === "asc") {
    sec.photos.sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""), "id", {
        sensitivity: "base",
      }),
    );
  } else if (sec.sortMode === "desc") {
    sec.photos.sort((a, b) =>
      String(b.name || "").localeCompare(String(a.name || ""), "id", {
        sensitivity: "base",
      }),
    );
  }
}

function setSectionSortMode(sectionId, mode) {
  const sec = state.sections.find((s) => s.id === sectionId);
  if (!sec) return;
  sec.sortMode = mode || "manual";
  if (sec.sortMode === "asc" || sec.sortMode === "desc") {
    sortSectionPhotos(sec);
    renderReport();
    showToast(
      `Foto "${sec.title}" diurutkan ${sec.sortMode === "asc" ? "A–Z" : "Z–A"}.`,
    );
  } else {
    renderReport();
    showToast(`Urutan "${sec.title}" diatur ke Manual.`);
  }
}

function insertStagingPhotoAt(srcPhotoId, dstSecId, targetIndex) {
  const dstSec = state.sections.find((s) => s.id === dstSecId);
  if (!dstSec) return;
  const srcIdx = state.staging.findIndex((p) => p.id === srcPhotoId);
  if (srcIdx === -1) return;
  const [moved] = state.staging.splice(srcIdx, 1);
  const clampedIdx = Math.max(0, Math.min(targetIndex, dstSec.photos.length));
  dstSec.photos.splice(clampedIdx, 0, moved);
  dstSec.sortMode = "manual";
  renderReport();
  renderStaging();

  // Beri animasi masuk pada kartu foto yang baru disisipkan
  const newCard = document.querySelector(
    `.photo-card[data-photo-id="${moved.id}"]`,
  );
  if (newCard) {
    newCard.classList.add("photo-card-enter");
  }
  showToast(
    `Foto disisipkan ke "${dstSec.title}" (urutan ke-${clampedIdx + 1}).`,
  );
}

function deleteStagingPhoto(photoId) {
  const ph = state.staging.find((p) => p.id === photoId);
  if (!ph) return;
  askConfirm(
    "Hapus Foto?",
    `Foto atas nama "${ph.name}" akan dihapus dari Laci Sementara.`,
    () => {
      state.staging = state.staging.filter((p) => p.id !== photoId);
      renderStaging();
      showToast("Foto dihapus dari laci.");
    },
  );
}

function deletePhoto(sectionId, photoId) {
  const sec = state.sections.find((s) => s.id === sectionId);
  const ph = sec?.photos.find((p) => p.id === photoId);
  if (!sec || !ph) return;

  askConfirm(
    "Hapus Foto?",
    `Foto atas nama "${ph.name}" akan dihapus dari bagian "${sec.title}".`,
    () => {
      sec.photos = sec.photos.filter((p) => p.id !== photoId);
      renderReport();
      showToast("Foto dihapus.");
    },
  );
}

function swapPhotos(srcSecId, srcPhotoId, dstSecId, dstPhotoId) {
  const dstSec = state.sections.find((s) => s.id === dstSecId);
  if (!dstSec) return;
  const dstIdx = dstSec.photos.findIndex((p) => p.id === dstPhotoId);
  if (dstIdx === -1) return;

  if (srcSecId === STAGING_ID) {
    const srcIdx = state.staging.findIndex((p) => p.id === srcPhotoId);
    if (srcIdx === -1) return;
    const temp = state.staging[srcIdx];
    state.staging[srcIdx] = dstSec.photos[dstIdx];
    dstSec.photos[dstIdx] = temp;
    renderReport();
    renderStaging();
    showToast("Foto ditukar dengan Laci Sementara.");
    return;
  }

  const srcSec = state.sections.find((s) => s.id === srcSecId);
  if (!srcSec) return;

  const srcIdx = srcSec.photos.findIndex((p) => p.id === srcPhotoId);
  if (srcIdx === -1) return;

  const temp = srcSec.photos[srcIdx];
  srcSec.photos[srcIdx] = dstSec.photos[dstIdx];
  dstSec.photos[dstIdx] = temp;
  srcSec.sortMode = "manual";
  dstSec.sortMode = "manual";

  renderReport();
  showToast("Urutan foto ditukar.");
}

// =========================================================================
// SIMPAN & MUAT PROYEK (.JSON)
// =========================================================================
function slugifyFilename(name) {
  return (
    String(name || "laporan-proyek")
      .toLowerCase()
      .replace(/[^a-z0-9\s-_]/g, "")
      .trim()
      .replace(/\s+/g, "-") || "laporan-proyek"
  );
}

function openSaveProjectModal() {
  const modal = document.getElementById("saveProjectModal");
  const input = document.getElementById("projectNameInput");
  input.value = state.projectName || "Laporan Kelompok Tani";
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  setTimeout(() => {
    input.focus();
    input.select();
  }, 50);
}

function closeSaveProjectModal() {
  const modal = document.getElementById("saveProjectModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function saveProjectToFile(e) {
  e.preventDefault();
  const input = document.getElementById("projectNameInput");
  const name = input.value.trim();
  if (!name) return;

  state.projectName = name;

  const payload = {
    version: 1,
    savedAt: new Date().toISOString(),
    projectName: name,
    settings: state.settings,
    staging: state.staging,
    sections: state.sections,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugifyFilename(name)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  closeSaveProjectModal();
  showToast(`Proyek "${name}" berhasil disimpan.`);
}

function triggerLoadProject() {
  const input = document.getElementById("loadProjectInput");
  input.value = "";
  input.click();
}

function syncSettingsControls() {
  document.getElementById("labelSize").value = state.settings.labelSize;
  document.getElementById("labelSizeVal").textContent =
    state.settings.labelSize + "px";
  document.getElementById("labelColor").value = state.settings.labelColor;
  document.getElementById("photoFit").value = state.settings.photoFit;
  document.getElementById("paperSize").value = state.settings.paperSize;
  const gridColsEl = document.getElementById("gridCols");
  if (gridColsEl) {
    gridColsEl.value = String(state.settings.gridCols || 2);
  }
  applyPaperSize(state.settings.paperSize);
  applyGridCols(state.settings.gridCols || 2);
}

function loadProjectFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      if (!data || !Array.isArray(data.sections)) {
        showToast("Format file proyek tidak valid.");
        return;
      }

      state.projectName = data.projectName || file.name.replace(/\.json$/i, "");
      state.settings = {
        labelSize: Number(data.settings?.labelSize) || 18,
        labelColor: data.settings?.labelColor || "#ffffff",
        photoFit: data.settings?.photoFit || "cover",
        paperSize: data.settings?.paperSize || "a4",
        gridCols: Number(data.settings?.gridCols) || 2,
      };
      state.sections = data.sections;
      if (Array.isArray(data.staging)) {
        state.staging = data.staging;
      }

      // Pastikan foto yang berada di Laci Sementara tidak ikut muncul di kertas
      const stagingIds = new Set(state.staging.map((p) => p.id));
      if (stagingIds.size > 0) {
        state.sections.forEach((sec) => {
          if (Array.isArray(sec.photos)) {
            sec.photos = sec.photos.filter((p) => !stagingIds.has(p.id));
          }
        });
      }

      syncSettingsControls();
      renderReport();
      renderStaging();
      showToast(`Proyek "${state.projectName}" berhasil dimuat.`);
    } catch (err) {
      showToast("Gagal membaca file proyek (.json).");
    }
  };
  reader.readAsText(file);
}

// =========================================================================
// ZOOM KERTAS & TOGGLE TOOLBAR
// =========================================================================
let paperZoom = 100;
let isToolbarCollapsed = false;

function setPaperZoom(value) {
  paperZoom = Math.min(200, Math.max(50, Math.round(value)));
  const sheet = document.getElementById("reportSheet");
  if (sheet) {
    sheet.style.zoom = (paperZoom / 100).toString();
  }
  const zoomLabel = document.getElementById("paperZoomVal");
  if (zoomLabel) zoomLabel.textContent = paperZoom + "%";
  const floatingZoomLabel = document.getElementById("floatingZoomVal");
  if (floatingZoomLabel) floatingZoomLabel.textContent = paperZoom + "%";
}

function changePaperZoom(delta) {
  setPaperZoom(paperZoom + delta);
}

function toggleToolbar() {
  isToolbarCollapsed = !isToolbarCollapsed;
  const header = document.getElementById("mainToolbar");
  const openBtn = document.getElementById("openToolbarBtn");
  const floatingZoom = document.getElementById("floatingZoomCtrl");

  if (isToolbarCollapsed) {
    header.classList.add("hidden");
    openBtn.classList.remove("hidden");
    openBtn.classList.add("inline-flex");
    if (floatingZoom) {
      floatingZoom.classList.remove("hidden");
      floatingZoom.classList.add("inline-flex");
    }
  } else {
    header.classList.remove("hidden");
    openBtn.classList.add("hidden");
    openBtn.classList.remove("inline-flex");
    if (floatingZoom) {
      floatingZoom.classList.add("hidden");
      floatingZoom.classList.remove("inline-flex");
    }
  }
}

// =========================================================================
// LACI SEMENTARA (STAGING DRAWER)
// =========================================================================
let isStagingOpen = false;

function toggleStagingDrawer(forceState) {
  isStagingOpen =
    typeof forceState === "boolean" ? forceState : !isStagingOpen;
  const drawer = document.getElementById("stagingDrawer");
  if (!drawer) return;
  if (isStagingOpen) {
    drawer.classList.remove("-translate-x-full");
  } else {
    drawer.classList.add("-translate-x-full");
  }
}

function renderStaging() {
  const listEl = document.getElementById("stagingList");
  const emptyHint = document.getElementById("stagingEmptyHint");
  const badge = document.getElementById("stagingCountBadge");
  const headerCount = document.getElementById("stagingHeaderCount");
  if (!listEl) return;

  const count = state.staging.length;
  if (headerCount) headerCount.textContent = String(count);
  if (badge) {
    badge.textContent = String(count);
    if (count > 0) {
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }
  if (emptyHint) {
    emptyHint.classList.toggle("hidden", count > 0);
  }

  listEl.innerHTML = "";
  state.staging.forEach((ph) => {
    const item = document.createElement("div");
    item.className =
      "relative bg-white border border-slate-200 rounded-lg p-1.5 shadow-xs cursor-grab active:cursor-grabbing group hover:border-emerald-400 transition";
    item.setAttribute("draggable", "true");

    item.addEventListener("dragstart", (e) => {
      dragPayload = { secId: STAGING_ID, photoId: ph.id };
      item.classList.add("opacity-50");
      e.dataTransfer.effectAllowed = "move";
    });
    item.addEventListener("dragend", () => {
      item.classList.remove("opacity-50");
      document
        .querySelectorAll(
          ".drag-over, .staging-drop-active, .drop-insert-before, .drop-insert-after",
        )
        .forEach((el) => {
          el.classList.remove(
            "drag-over",
            "staging-drop-active",
            "drop-insert-before",
            "drop-insert-after",
          );
        });
      dragPayload = null;
    });

    item.innerHTML = `
      <div class="aspect-[3/4] w-full overflow-hidden rounded bg-slate-100 cursor-zoom-in" onclick="openPhotoPreview('${STAGING_ID}', '${ph.id}')" title="Klik untuk melihat & zoom foto">
        <img src="${ph.src}" alt="${escapeHtml(ph.name)}" class="w-full h-full object-cover pointer-events-none" />
      </div>
      <div class="mt-1 text-[11px] font-semibold text-slate-700 truncate text-center" title="${escapeHtml(ph.name)}">${escapeHtml(ph.name)}</div>
      <button type="button" onclick="event.stopPropagation(); deleteStagingPhoto('${ph.id}')" title="Hapus dari laci" class="absolute top-2 right-2 w-5 h-5 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer">×</button>
    `;
    listEl.appendChild(item);
  });
}

function initStagingDropZone() {
  const dropZone = document.getElementById("stagingDropZone");
  if (!dropZone) return;

  dropZone.addEventListener("dragover", (e) => {
    if (!dragPayload || dragPayload.secId === STAGING_ID) return;
    e.preventDefault();
    dropZone.classList.add("staging-drop-active");
  });
  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("staging-drop-active");
  });
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("staging-drop-active");
    if (!dragPayload || dragPayload.secId === STAGING_ID) return;
    movePhotoToStaging(dragPayload.secId, dragPayload.photoId);
  });
}

// =========================================================================
// PRATINJAU FOTO (LIGHTBOX DENGAN ZOOM IN / OUT & PAN MOUSE)
// =========================================================================
let previewZoom = 100;
let previewPanX = 0;
let previewPanY = 0;
let isPanningPreview = false;
let panStartX = 0;
let panStartY = 0;

function updatePreviewTransform() {
  const img = document.getElementById("previewPhotoImg");
  if (!img) return;
  img.style.transform = `translate(${previewPanX}px, ${previewPanY}px) scale(${previewZoom / 100})`;
  img.style.cursor =
    previewZoom > 100 ? (isPanningPreview ? "grabbing" : "grab") : "default";
}

function setPreviewZoom(value) {
  previewZoom = Math.min(400, Math.max(50, Math.round(value)));
  if (previewZoom <= 100) {
    previewPanX = 0;
    previewPanY = 0;
  }
  updatePreviewTransform();
  const label = document.getElementById("previewZoomVal");
  if (label) label.textContent = previewZoom + "%";
}

function changePreviewZoom(delta) {
  setPreviewZoom(previewZoom + delta);
}

function initPreviewMouseControls() {
  const viewport = document.getElementById("previewViewport");
  const img = document.getElementById("previewPhotoImg");
  if (!viewport || !img) return;

  // Zoom in / out menggunakan scroll mouse
  viewport.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      changePreviewZoom(e.deltaY < 0 ? 15 : -15);
    },
    { passive: false },
  );

  // Geser (pan) foto menggunakan drag mouse saat di-zoom
  img.addEventListener("mousedown", (e) => {
    if (previewZoom <= 100) return;
    e.preventDefault();
    isPanningPreview = true;
    panStartX = e.clientX - previewPanX;
    panStartY = e.clientY - previewPanY;
    updatePreviewTransform();
  });

  window.addEventListener("mousemove", (e) => {
    if (!isPanningPreview) return;
    previewPanX = e.clientX - panStartX;
    previewPanY = e.clientY - panStartY;
    updatePreviewTransform();
  });

  window.addEventListener("mouseup", () => {
    if (!isPanningPreview) return;
    isPanningPreview = false;
    updatePreviewTransform();
  });
}

function openPhotoPreview(sectionId, photoId) {
  let photo = null;
  if (sectionId === STAGING_ID) {
    photo = state.staging.find((p) => p.id === photoId);
  } else {
    const sec = state.sections.find((s) => s.id === sectionId);
    photo = sec?.photos.find((p) => p.id === photoId);
  }
  if (!photo) return;

  const modal = document.getElementById("photoPreviewModal");
  const img = document.getElementById("previewPhotoImg");
  const title = document.getElementById("previewPhotoTitle");
  if (!modal || !img || !title) return;

  img.src = photo.src;
  title.textContent = photo.name || "Pratinjau Foto";
  previewPanX = 0;
  previewPanY = 0;
  setPreviewZoom(100);

  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closePhotoPreview() {
  const modal = document.getElementById("photoPreviewModal");
  if (!modal) return;
  isPanningPreview = false;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const modal = document.getElementById("photoPreviewModal");
    if (modal && !modal.classList.contains("hidden")) {
      closePhotoPreview();
    }
  }
});

// Inisialisasi awal saat halaman dimuat
window.addEventListener("DOMContentLoaded", () => {
  applyPaperSize(state.settings.paperSize);
  applyGridCols(state.settings.gridCols || 2);
  setPaperZoom(paperZoom);
  initStagingDropZone();
  initPreviewMouseControls();
  renderReport();
  renderStaging();
});
