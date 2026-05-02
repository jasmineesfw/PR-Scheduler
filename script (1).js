/**
 * script.js — PR Scheduler
 * ============================================================
 * Logika utama aplikasi penjadwalan pekerjaan rumah.
 * Menggunakan Google Apps Script sebagai backend (CRUD via fetch).
 *
 * Struktur:
 *  1. Konfigurasi
 *  2. State aplikasi
 *  3. Inisialisasi
 *  4. CRUD (Create, Read, Update, Delete)
 *  5. Render UI
 *  6. Filter & Sort
 *  7. Form handling
 *  8. Modal & Toast
 *  9. Utilitas
 * ============================================================
 */

/* ============================================================
   1. KONFIGURASI
   Ganti APPS_SCRIPT_URL dengan URL Web App Google Apps Script kamu.
   Lihat instruksi di README.md atau bagian bawah file ini.
   ============================================================ */
const CONFIG = {
  // URL endpoint Google Apps Script Web App
  // Contoh: 'https://script.google.com/macros/s/AKfycb.../exec'
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbz1eghY6H33gWCFV0Be32i42epOZ2GAPHwC1kdhJc3SigbVtwyHPBi8PoiG-xHE8b9E/exec',

  // Mode demo: true = gunakan data lokal (tanpa Google Sheets)
  // Ubah ke false setelah menghubungkan Google Sheets
  DEMO_MODE: false,

  // Batas waktu "deadline dekat" dalam jam
  URGENT_HOURS: 24,
};

/* ============================================================
   2. STATE APLIKASI
   ============================================================ */
let state = {
  prList: [],          // Array semua data PR
  filterStatus: 'semua', // Filter aktif: 'semua' | 'belum selesai' | 'selesai'
  sortBy: 'deadline-asc', // Urutan: 'deadline-asc' | 'deadline-desc' | 'subject-asc'
  editingId: null,     // ID PR yang sedang diedit (null jika tidak ada)
  deleteTargetId: null, // ID PR yang akan dihapus
};

/* ============================================================
   3. INISIALISASI
   ============================================================ */

/** Jalankan saat halaman selesai dimuat */
document.addEventListener('DOMContentLoaded', () => {
  loadPRList();
});

/* ============================================================
   4. CRUD — Komunikasi dengan Google Apps Script
   ============================================================ */

/**
 * READ — Ambil semua data PR dari Google Sheets
 */
async function loadPRList() {
  showLoading(true);

  try {
    if (CONFIG.DEMO_MODE) {
      // Mode demo: gunakan data contoh lokal
      state.prList = getDemoData();
    } else {
      // Mode produksi: fetch dari Google Apps Script
      const response = await fetch(`${CONFIG.APPS_SCRIPT_URL}?action=getAll`);
      if (!response.ok) throw new Error('Gagal mengambil data');
      const data = await response.json();
      state.prList = data.records || [];
    }
  } catch (error) {
    console.error('Error loadPRList:', error);
    showToast('Gagal memuat data. Cek koneksi atau URL Apps Script.', 'error');
    state.prList = [];
  } finally {
    showLoading(false);
    renderPRList();
  }
}

/**
 * CREATE — Tambah PR baru ke Google Sheets
 * Menggunakan GET + parameter URL untuk menghindari CORS preflight
 * @param {Object} prData - Data PR baru
 */
async function createPR(prData) {
  try {
    if (CONFIG.DEMO_MODE) {
      // Mode demo: simpan ke array lokal dengan ID unik
      prData.id = generateId();
      state.prList.push(prData);
    } else {
      // Mode produksi: kirim via GET parameter (hindari CORS preflight)
      const params = new URLSearchParams({
        action:      'create',
        subject:     prData.subject,
        description: prData.description,
        deadline:    prData.deadline,
        status:      prData.status,
      });
      const response = await fetch(`${CONFIG.APPS_SCRIPT_URL}?${params}`);
      if (!response.ok) throw new Error('Gagal menyimpan data');
      const result = await response.json();
      if (result.error) throw new Error(result.error);
      prData.id = result.id;
      state.prList.push(prData);
    }

    showToast('PR berhasil ditambahkan! ✓');
    renderPRList();
  } catch (error) {
    console.error('Error createPR:', error);
    showToast('Gagal menambahkan PR. Coba lagi.', 'error');
  }
}

/**
 * UPDATE — Perbarui data PR di Google Sheets
 * Menggunakan GET + parameter URL untuk menghindari CORS preflight
 * @param {string|number} id - ID PR yang diperbarui
 * @param {Object} prData - Data baru
 */
async function updatePR(id, prData) {
  try {
    if (CONFIG.DEMO_MODE) {
      // Mode demo: update di array lokal
      const index = state.prList.findIndex(pr => pr.id === id);
      if (index !== -1) {
        state.prList[index] = { ...state.prList[index], ...prData };
      }
    } else {
      // Mode produksi: kirim via GET parameter (hindari CORS preflight)
      const params = new URLSearchParams({
        action:      'update',
        id:          id,
        subject:     prData.subject,
        description: prData.description,
        deadline:    prData.deadline,
        status:      prData.status,
      });
      const response = await fetch(`${CONFIG.APPS_SCRIPT_URL}?${params}`);
      if (!response.ok) throw new Error('Gagal memperbarui data');
      const result = await response.json();
      if (result.error) throw new Error(result.error);

      // Update state lokal
      const index = state.prList.findIndex(pr => pr.id === id);
      if (index !== -1) {
        state.prList[index] = { ...state.prList[index], ...prData };
      }
    }

    showToast('PR berhasil diperbarui! ✓');
    renderPRList();
  } catch (error) {
    console.error('Error updatePR:', error);
    showToast('Gagal memperbarui PR. Coba lagi.', 'error');
  }
}

/**
 * DELETE — Hapus PR dari Google Sheets
 * Menggunakan GET + parameter URL untuk menghindari CORS preflight
 * @param {string|number} id - ID PR yang dihapus
 */
async function deletePR(id) {
  try {
    if (CONFIG.DEMO_MODE) {
      // Mode demo: hapus dari array lokal
      state.prList = state.prList.filter(pr => pr.id !== id);
    } else {
      // Mode produksi: kirim via GET parameter (hindari CORS preflight)
      const params = new URLSearchParams({ action: 'delete', id });
      const response = await fetch(`${CONFIG.APPS_SCRIPT_URL}?${params}`);
      if (!response.ok) throw new Error('Gagal menghapus data');
      const result = await response.json();
      if (result.error) throw new Error(result.error);

      // Hapus dari state lokal
      state.prList = state.prList.filter(pr => pr.id !== id);
    }

    showToast('PR berhasil dihapus.', 'info');
    renderPRList();
  } catch (error) {
    console.error('Error deletePR:', error);
    showToast('Gagal menghapus PR. Coba lagi.', 'error');
  }
}

/**
 * TOGGLE STATUS — Tandai PR selesai/belum selesai via checkbox
 * @param {string|number} id - ID PR
 */
async function toggleStatus(id) {
  const pr = state.prList.find(p => p.id === id);
  if (!pr) return;

  const newStatus = pr.status === 'selesai' ? 'belum selesai' : 'selesai';
  await updatePR(id, { ...pr, status: newStatus });
}

/* ============================================================
   5. RENDER UI
   ============================================================ */

/**
 * Render daftar PR ke dalam grid kartu
 */
function renderPRList() {
  const container = document.getElementById('pr-list');
  const emptyState = document.getElementById('empty-state');
  const countEl = document.getElementById('pr-count');

  // Terapkan filter dan sort
  const filtered = getFilteredAndSorted();

  // Update counter
  countEl.textContent = `${filtered.length} tugas`;

  // Tampilkan empty state jika tidak ada data
  if (filtered.length === 0) {
    container.innerHTML = '';
    emptyState.classList.remove('hidden');
    emptyState.classList.add('flex');
    return;
  }

  emptyState.classList.add('hidden');
  emptyState.classList.remove('flex');

  // Render setiap kartu PR
  container.innerHTML = filtered.map(pr => renderPRCard(pr)).join('');
}

/**
 * Buat HTML untuk satu kartu PR
 * @param {Object} pr - Data PR
 * @returns {string} HTML string kartu
 */
function renderPRCard(pr) {
  const deadlineInfo = getDeadlineInfo(pr.deadline);
  const isSelesai = pr.status === 'selesai';

  // Tentukan kelas kartu berdasarkan status
  let cardClass = 'pr-card';
  if (isSelesai) {
    cardClass += ' status-selesai';
  } else if (deadlineInfo.isLate) {
    cardClass += ' status-terlambat';
  } else if (deadlineInfo.isUrgent) {
    cardClass += ' status-deadline-dekat';
  }

  // Badge status
  const badgeHTML = isSelesai
    ? `<span class="badge badge-done">✅ Selesai</span>`
    : deadlineInfo.isLate
      ? `<span class="badge badge-late">🔴 Terlambat</span>`
      : deadlineInfo.isUrgent
        ? `<span class="badge badge-urgent">⚠️ Segera</span>`
        : `<span class="badge badge-pending">⏳ Belum Selesai</span>`;

  // Kelas teks untuk tugas selesai (coret)
  const textClass = isSelesai ? 'text-strikethrough' : '';

  return `
    <div class="${cardClass}" id="card-${pr.id}">

      <!-- Header kartu: checkbox + mata pelajaran -->
      <div class="flex items-start gap-3 mb-3">
        <input
          type="checkbox"
          class="custom-checkbox mt-0.5"
          ${isSelesai ? 'checked' : ''}
          onchange="toggleStatus('${pr.id}')"
          title="Tandai sebagai ${isSelesai ? 'belum selesai' : 'selesai'}"
        />
        <div class="flex-1 min-w-0">
          <h3 class="font-semibold text-primary text-sm leading-tight ${textClass} truncate" title="${escapeHtml(pr.subject)}">
            ${escapeHtml(pr.subject)}
          </h3>
          <div class="mt-1">${badgeHTML}</div>
        </div>
      </div>

      <!-- Deskripsi tugas -->
      <p class="text-gray-500 text-xs leading-relaxed mb-3 ${textClass} line-clamp-2" title="${escapeHtml(pr.description)}">
        ${escapeHtml(pr.description)}
      </p>

      <!-- Deadline -->
      <div class="flex items-center gap-1.5 mb-4">
        <svg class="w-3.5 h-3.5 ${deadlineInfo.colorClass} flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span class="text-xs ${deadlineInfo.colorClass} font-medium">
          ${formatDeadline(pr.deadline)}
        </span>
        ${deadlineInfo.label ? `<span class="text-xs ${deadlineInfo.labelColor}">(${deadlineInfo.label})</span>` : ''}
      </div>

      <!-- Tombol aksi: Edit & Hapus -->
      <div class="flex gap-2 pt-3 border-t border-gray-100">
        <button
          onclick="startEdit('${pr.id}')"
          class="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-secondary hover:text-primary hover:bg-accent/20 py-1.5 rounded-lg transition-all"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Edit
        </button>
        <button
          onclick="openDeleteModal('${pr.id}')"
          class="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-red-400 hover:text-red-600 hover:bg-red-50 py-1.5 rounded-lg transition-all"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Hapus
        </button>
      </div>

    </div>
  `;
}

/* ============================================================
   6. FILTER & SORT
   ============================================================ */

/**
 * Terapkan filter status dan urutan ke daftar PR
 * @returns {Array} Array PR yang sudah difilter dan diurutkan
 */
function getFilteredAndSorted() {
  let result = [...state.prList];

  // Filter berdasarkan status
  if (state.filterStatus !== 'semua') {
    result = result.filter(pr => pr.status === state.filterStatus);
  }

  // Urutkan
  result.sort((a, b) => {
    switch (state.sortBy) {
      case 'deadline-asc':
        return new Date(a.deadline) - new Date(b.deadline);
      case 'deadline-desc':
        return new Date(b.deadline) - new Date(a.deadline);
      case 'subject-asc':
        return a.subject.localeCompare(b.subject, 'id');
      default:
        return 0;
    }
  });

  return result;
}

/**
 * Set filter aktif dan re-render
 * @param {string} status - 'semua' | 'belum selesai' | 'selesai'
 */
function setFilter(status) {
  state.filterStatus = status;

  // Update tampilan tombol filter
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active-filter');
  });

  const activeBtn = {
    'semua': 'filter-semua',
    'belum selesai': 'filter-belum',
    'selesai': 'filter-selesai',
  }[status];

  document.getElementById(activeBtn)?.classList.add('active-filter');
  renderPRList();
}

/**
 * Set urutan dan re-render
 * @param {string} sortValue - Nilai dari select sort
 */
function setSort(sortValue) {
  state.sortBy = sortValue;
  renderPRList();
}

/* ============================================================
   7. FORM HANDLING
   ============================================================ */

/**
 * Handle submit form (tambah atau edit PR)
 * @param {Event} event - Submit event
 */
async function handleFormSubmit(event) {
  event.preventDefault();

  // Ambil nilai input
  const subject = document.getElementById('subject').value.trim();
  const description = document.getElementById('description').value.trim();
  const deadline = document.getElementById('deadline').value;
  const status = document.getElementById('status').value;

  // Validasi form
  if (!validateForm(subject, description, deadline)) return;

  const prData = { subject, description, deadline, status };

  if (state.editingId !== null) {
    // Mode edit: update PR yang ada
    await updatePR(state.editingId, prData);
    cancelEdit();
  } else {
    // Mode tambah: buat PR baru
    await createPR(prData);
    resetForm();
  }
}

/**
 * Validasi input form
 * @returns {boolean} true jika valid
 */
function validateForm(subject, description, deadline) {
  let isValid = true;

  // Reset semua pesan error
  hideError('subject-error');
  hideError('description-error');
  hideError('deadline-error');

  if (!subject) {
    showError('subject-error');
    isValid = false;
  }

  if (!description) {
    showError('description-error');
    isValid = false;
  }

  if (!deadline) {
    showError('deadline-error');
    isValid = false;
  }

  return isValid;
}

/**
 * Mulai mode edit: isi form dengan data PR yang dipilih
 * @param {string|number} id - ID PR yang akan diedit
 */
function startEdit(id) {
  const pr = state.prList.find(p => p.id === id);
  if (!pr) return;

  state.editingId = id;

  // Isi form dengan data PR
  document.getElementById('subject').value = pr.subject;
  document.getElementById('description').value = pr.description;
  document.getElementById('deadline').value = pr.deadline;
  document.getElementById('status').value = pr.status;

  // Update UI form ke mode edit
  document.getElementById('form-title').textContent = '✏️ Edit PR';
  document.getElementById('btn-submit').textContent = 'Simpan Perubahan';
  document.getElementById('btn-cancel-edit').classList.remove('hidden');

  // Scroll ke form
  document.getElementById('pr-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Batalkan mode edit dan reset form
 */
function cancelEdit() {
  state.editingId = null;
  resetForm();

  // Kembalikan UI form ke mode tambah
  document.getElementById('form-title').textContent = '➕ Tambah PR Baru';
  document.getElementById('btn-submit').textContent = 'Simpan PR';
  document.getElementById('btn-cancel-edit').classList.add('hidden');
}

/**
 * Reset semua field form dan error
 */
function resetForm() {
  document.getElementById('pr-form').reset();
  hideError('subject-error');
  hideError('description-error');
  hideError('deadline-error');
}

/* ============================================================
   8. MODAL & TOAST
   ============================================================ */

/**
 * Buka modal konfirmasi hapus
 * @param {string|number} id - ID PR yang akan dihapus
 */
function openDeleteModal(id) {
  state.deleteTargetId = id;
  const modal = document.getElementById('delete-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');

  // Set handler tombol konfirmasi
  document.getElementById('btn-confirm-delete').onclick = () => {
    deletePR(state.deleteTargetId);
    closeDeleteModal();
  };
}

/**
 * Tutup modal konfirmasi hapus
 */
function closeDeleteModal() {
  state.deleteTargetId = null;
  const modal = document.getElementById('delete-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// Tutup modal jika klik di luar area modal
document.getElementById('delete-modal').addEventListener('click', function (e) {
  if (e.target === this) closeDeleteModal();
});

/**
 * Tampilkan toast notifikasi
 * @param {string} message - Pesan yang ditampilkan
 * @param {'success'|'error'|'info'} type - Tipe notifikasi
 */
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toast-message');
  const toastIcon = document.getElementById('toast-icon');
  const toastInner = toast.querySelector('div');

  // Set ikon dan warna berdasarkan tipe
  const config = {
    success: { icon: '✓', color: '#355872' },   // primary
    error:   { icon: '✕', color: '#ef4444' },   // red-500
    info:    { icon: 'ℹ', color: '#7AAACE' },   // secondary
  };

  const { icon, color } = config[type] || config.success;
  toastIcon.textContent = icon;
  toastMsg.textContent = message;

  // Update warna background langsung via style (hindari konflik Tailwind CDN)
  toastInner.style.backgroundColor = color;

  // Tampilkan toast
  toast.classList.remove('hidden');

  // Sembunyikan otomatis setelah 3 detik
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

/**
 * Tampilkan/sembunyikan loading indicator
 * @param {boolean} show
 */
function showLoading(show) {
  const loading = document.getElementById('loading');
  const prList = document.getElementById('pr-list');
  const emptyState = document.getElementById('empty-state');

  if (show) {
    loading.classList.remove('hidden');
    loading.classList.add('flex');
    prList.style.display = 'none';
    emptyState.classList.add('hidden');
    emptyState.classList.remove('flex');
  } else {
    loading.classList.add('hidden');
    loading.classList.remove('flex');
    prList.style.display = '';
  }
}

/* ============================================================
   9. UTILITAS
   ============================================================ */

/**
 * Analisis deadline dan kembalikan info status waktu
 * @param {string} deadlineStr - String datetime deadline
 * @returns {Object} Info deadline (isLate, isUrgent, label, colorClass, labelColor)
 */
function getDeadlineInfo(deadlineStr) {
  const now = new Date();
  const deadline = new Date(deadlineStr);
  const diffMs = deadline - now;
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffMs < 0) {
    // Sudah lewat deadline
    return {
      isLate: true,
      isUrgent: false,
      label: 'Terlambat',
      colorClass: 'deadline-late',
      labelColor: 'text-red-400',
    };
  } else if (diffHours <= CONFIG.URGENT_HOURS) {
    // Deadline dalam 24 jam ke depan
    return {
      isLate: false,
      isUrgent: true,
      label: `${Math.ceil(diffHours)} jam lagi`,
      colorClass: 'deadline-urgent',
      labelColor: 'text-amber-500',
    };
  } else {
    // Masih aman
    return {
      isLate: false,
      isUrgent: false,
      label: '',
      colorClass: 'deadline-ok',
      labelColor: '',
    };
  }
}

/**
 * Format tanggal deadline menjadi string yang mudah dibaca
 * @param {string} deadlineStr - String datetime
 * @returns {string} Tanggal terformat
 */
function formatDeadline(deadlineStr) {
  if (!deadlineStr) return '-';
  const date = new Date(deadlineStr);
  return date.toLocaleString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Generate ID unik sederhana (untuk mode demo)
 * @returns {string} ID unik
 */
function generateId() {
  return `pr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
}

/**
 * Escape karakter HTML untuk mencegah XSS
 * @param {string} str - String yang akan di-escape
 * @returns {string} String aman
 */
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Tampilkan pesan error pada field form
 * @param {string} elementId - ID elemen error
 */
function showError(elementId) {
  document.getElementById(elementId)?.classList.remove('hidden');
}

/**
 * Sembunyikan pesan error pada field form
 * @param {string} elementId - ID elemen error
 */
function hideError(elementId) {
  document.getElementById(elementId)?.classList.add('hidden');
}

/**
 * Data contoh untuk mode demo (tanpa Google Sheets)
 * @returns {Array} Array data PR contoh
 */
function getDemoData() {
  const now = new Date();

  // Helper buat tanggal relatif dari sekarang
  const hoursFromNow = (h) => {
    const d = new Date(now);
    d.setHours(d.getHours() + h);
    return d.toISOString().slice(0, 16);
  };

  return [
    {
      id: 'demo_1',
      subject: 'Matematika',
      description: 'Kerjakan soal latihan halaman 45-47 tentang persamaan kuadrat.',
      deadline: hoursFromNow(10),   // 10 jam lagi (urgent)
      status: 'belum selesai',
    },
    {
      id: 'demo_2',
      subject: 'Bahasa Indonesia',
      description: 'Buat ringkasan cerpen "Robohnya Surau Kami" minimal 2 halaman.',
      deadline: hoursFromNow(48),   // 2 hari lagi
      status: 'belum selesai',
    },
    {
      id: 'demo_3',
      subject: 'IPA Fisika',
      description: 'Laporan praktikum hukum Newton — lengkapi tabel data dan analisis.',
      deadline: hoursFromNow(-5),   // Sudah lewat (terlambat)
      status: 'belum selesai',
    },
    {
      id: 'demo_4',
      subject: 'Sejarah',
      description: 'Buat peta konsep tentang Proklamasi Kemerdekaan Indonesia.',
      deadline: hoursFromNow(72),   // 3 hari lagi
      status: 'selesai',
    },
    {
      id: 'demo_5',
      subject: 'Bahasa Inggris',
      description: 'Write a descriptive essay about your hometown (min. 200 words).',
      deadline: hoursFromNow(120),  // 5 hari lagi
      status: 'belum selesai',
    },
  ];
}
