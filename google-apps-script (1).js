/**
 * google-apps-script.js
 * ============================================================
 * Kode ini di-paste ke Google Apps Script Editor.
 * Bukan file yang dijalankan di browser.
 *
 * PENTING: Semua operasi (CRUD) menggunakan GET request dengan
 * parameter URL untuk menghindari masalah CORS preflight.
 *
 * Cara deploy:
 *  1. Buka Google Spreadsheet kamu
 *  2. Klik Extensions > Apps Script
 *  3. Hapus kode default, paste seluruh kode ini
 *  4. Klik Deploy > New Deployment
 *  5. Pilih type: Web App
 *  6. Execute as: Me
 *  7. Who has access: Anyone
 *  8. Klik Deploy, copy URL yang muncul
 *  9. Paste URL ke CONFIG.APPS_SCRIPT_URL di script.js
 * 10. Pastikan CONFIG.DEMO_MODE = false di script.js
 * ============================================================
 *
 * Struktur Google Spreadsheet (Sheet1):
 * Kolom A: ID
 * Kolom B: Subject (Mata Pelajaran)
 * Kolom C: Description (Deskripsi)
 * Kolom D: Deadline
 * Kolom E: Status
 * Kolom F: Created At
 */

// Nama sheet yang digunakan
var SHEET_NAME = 'Sheet1';

/**
 * Handler utama — semua request masuk lewat doGet
 * Menggunakan GET agar tidak ada CORS preflight dari browser
 *
 * Parameter URL:
 *   ?action=getAll
 *   ?action=create&subject=...&description=...&deadline=...&status=...
 *   ?action=update&id=...&subject=...&description=...&deadline=...&status=...
 *   ?action=delete&id=...
 */
function doGet(e) {
  // Tambahkan CORS header agar bisa diakses dari browser
  var output;

  try {
    var action = e.parameter.action;

    switch (action) {
      case 'getAll':
        output = handleGetAll();
        break;
      case 'create':
        output = handleCreate(e.parameter);
        break;
      case 'update':
        output = handleUpdate(e.parameter);
        break;
      case 'delete':
        output = handleDelete(e.parameter.id);
        break;
      default:
        output = { error: 'Action tidak dikenal: ' + action };
    }
  } catch (err) {
    output = { error: err.message };
  }

  // Kembalikan response JSON dengan CORS header
  return ContentService
    .createTextOutput(JSON.stringify(output))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Inisialisasi header jika sheet masih kosong
 */
function initSheet(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['id', 'subject', 'description', 'deadline', 'status', 'createdAt']);
  }
}

/**
 * READ — Ambil semua data PR dari spreadsheet
 */
function handleGetAll() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  var lastRow = sheet.getLastRow();

  // Jika hanya ada header atau kosong
  if (lastRow <= 1) {
    return { records: [] };
  }

  // Ambil semua data mulai baris ke-2 (skip header)
  var values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();

  // Konversi array ke array of objects, skip baris kosong
  var records = values
    .filter(function(row) { return row[0] !== ''; })
    .map(function(row) {
      return {
        id:          String(row[0]),
        subject:     String(row[1]),
        description: String(row[2]),
        deadline:    String(row[3]),
        status:      String(row[4]),
        createdAt:   String(row[5]),
      };
    });

  return { records: records };
}

/**
 * CREATE — Tambah baris baru ke spreadsheet
 * @param {Object} params - Parameter dari URL (subject, description, deadline, status)
 */
function handleCreate(params) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  initSheet(sheet);

  // Validasi parameter wajib
  if (!params.subject || !params.description || !params.deadline || !params.status) {
    return { error: 'Parameter tidak lengkap' };
  }

  // Generate ID unik menggunakan timestamp
  var id = 'pr_' + Date.now();
  var createdAt = new Date().toISOString();

  // Tambah baris baru
  sheet.appendRow([
    id,
    params.subject,
    params.description,
    params.deadline,
    params.status,
    createdAt,
  ]);

  return { success: true, id: id };
}

/**
 * UPDATE — Perbarui baris yang sesuai ID
 * @param {Object} params - Parameter dari URL (id, subject, description, deadline, status)
 */
function handleUpdate(params) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  var rowIndex = findRowById(sheet, params.id);

  if (rowIndex === -1) {
    return { error: 'PR dengan ID ' + params.id + ' tidak ditemukan' };
  }

  // Update kolom B-E (subject, description, deadline, status)
  sheet.getRange(rowIndex, 2).setValue(params.subject);
  sheet.getRange(rowIndex, 3).setValue(params.description);
  sheet.getRange(rowIndex, 4).setValue(params.deadline);
  sheet.getRange(rowIndex, 5).setValue(params.status);

  return { success: true };
}

/**
 * DELETE — Hapus baris yang sesuai ID
 * @param {string} id - ID PR yang dihapus
 */
function handleDelete(id) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  var rowIndex = findRowById(sheet, id);

  if (rowIndex === -1) {
    return { error: 'PR dengan ID ' + id + ' tidak ditemukan' };
  }

  sheet.deleteRow(rowIndex);
  return { success: true };
}

/**
 * Cari nomor baris berdasarkan ID (kolom A)
 * @param {Sheet} sheet - Objek sheet
 * @param {string} id - ID yang dicari
 * @returns {number} Nomor baris (1-indexed), atau -1 jika tidak ditemukan
 */
function findRowById(sheet, id) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;

  var idColumn = sheet.getRange(2, 1, lastRow - 1, 1).getValues();

  for (var i = 0; i < idColumn.length; i++) {
    if (String(idColumn[i][0]) === String(id)) {
      return i + 2; // +2 karena index 0-based + skip header baris 1
    }
  }

  return -1;
}
