// Логика загрузки файлов

let selectedFile = null;
let parsedData = [];

// Инициализация drag & drop
document.addEventListener('DOMContentLoaded', () => {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  
  if (!dropZone || !fileInput) return;
  
  // Drag & Drop события
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });
  
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  });
  
  dropZone.addEventListener('click', () => {
    fileInput.click();
  });
  
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  });
});

// Обработка файла
async function handleFile(file) {
  selectedFile = file;
  const fileName = file.name.toLowerCase();
  
  // Проверка расширения
  if (!fileName.endsWith('.csv') && !fileName.endsWith('.xlsx') && !fileName.endsWith('.json')) {
    showNotification('Неподдерживаемый формат файла. Используйте CSV, XLSX или JSON', 'error');
    return;
  }
  
  document.getElementById('file-name').textContent = file.name;
  document.getElementById('file-size').textContent = formatFileSize(file.size);
  document.getElementById('file-info').style.display = 'block';
  
  // Парсинг файла
  try {
    parsedData = await parseFile(file);
    showPreview(parsedData);
  } catch (error) {
    showNotification('Ошибка чтения файла: ' + error.message, 'error');
  }
}

// Форматирование размера файла
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Парсинг файла
async function parseFile(file) {
  const fileName = file.name.toLowerCase();
  
  if (fileName.endsWith('.json')) {
    return await parseJSON(file);
  } else if (fileName.endsWith('.csv')) {
    return await parseCSV(file);
  } else if (fileName.endsWith('.xlsx')) {
    return await parseXLSX(file);
  }
  
  throw new Error('Неподдерживаемый формат');
}

// Парсинг JSON
async function parseJSON(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  
  if (!Array.isArray(data)) {
    throw new Error('JSON должен содержать массив объектов');
  }
  
  return data;
}

// Парсинг CSV (используем PapaParse через CDN)
async function parseCSV(file) {
  return new Promise((resolve, reject) => {
    if (typeof Papa === 'undefined') {
      // Загружаем PapaParse если не загружен
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/papaparse@5.4.1/papaparse.min.js';
      script.onload = () => {
        parseCSVWithPapa(file, resolve, reject);
      };
      script.onerror = () => reject(new Error('Не удалось загрузить библиотеку PapaParse'));
      document.head.appendChild(script);
    } else {
      parseCSVWithPapa(file, resolve, reject);
    }
  });
  
  function parseCSVWithPapa(file, resolve, reject) {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0) {
          reject(new Error('Ошибка парсинга CSV: ' + results.errors[0].message));
        } else {
          resolve(results.data);
        }
      },
      error: (error) => reject(error)
    });
  }
}

// Парсинг XLSX (используем SheetJS через CDN)
async function parseXLSX(file) {
  return new Promise((resolve, reject) => {
    if (typeof XLSX === 'undefined') {
      // Загружаем SheetJS если не загружен
      const script = document.createElement('script');
      script.src = 'https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js';
      script.onload = () => {
        parseXLSXWithSheetJS(file, resolve, reject);
      };
      script.onerror = () => reject(new Error('Не удалось загрузить библиотеку SheetJS'));
      document.head.appendChild(script);
    } else {
      parseXLSXWithSheetJS(file, resolve, reject);
    }
  });
  
  function parseXLSXWithSheetJS(file, resolve, reject) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet);
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsArrayBuffer(file);
  }
}

// Показ превью
function showPreview(data) {
  const previewContainer = document.getElementById('preview-container');
  const previewTable = document.getElementById('preview-table');
  const totalCount = document.getElementById('total-count');
  
  if (!previewContainer || !previewTable || !totalCount) return;
  
  totalCount.textContent = data.length;
  
  // Показываем первые 10 строк
  const previewData = data.slice(0, 10);
  
  if (previewData.length === 0) {
    previewTable.innerHTML = '<tr><td colspan="100%" style="text-align: center; padding: 2rem; color: var(--muted);">Нет данных</td></tr>';
    previewContainer.style.display = 'block';
    return;
  }
  
  // Получаем все ключи из первого объекта
  const headers = Object.keys(previewData[0]);
  
  let tableHTML = '<thead><tr>';
  headers.forEach(header => {
    tableHTML += `<th>${header}</th>`;
  });
  tableHTML += '</tr></thead><tbody>';
  
  previewData.forEach(row => {
    tableHTML += '<tr>';
    headers.forEach(header => {
      const value = row[header];
      tableHTML += `<td>${value !== null && value !== undefined ? String(value).substring(0, 50) : ''}</td>`;
    });
    tableHTML += '</tr>';
  });
  
  tableHTML += '</tbody>';
  previewTable.innerHTML = tableHTML;
  previewContainer.style.display = 'block';
  
  // Проверка валидности
  validateData(data);
}

// Валидация данных
function validateData(data) {
  const requiredFields = ['id', 'title', 'price', 'category', 'imageUrl'];
  const errors = [];
  
  data.forEach((row, index) => {
    requiredFields.forEach(field => {
      if (!row[field] || (typeof row[field] === 'string' && row[field].trim() === '')) {
        errors.push(`Строка ${index + 1}: отсутствует обязательное поле "${field}"`);
      }
    });
    
    // Проверка цены
    if (row.price && (isNaN(row.price) || parseFloat(row.price) <= 0)) {
      errors.push(`Строка ${index + 1}: неверное значение цены`);
    }
  });
  
  const errorsContainer = document.getElementById('validation-errors');
  if (errorsContainer) {
    if (errors.length > 0) {
      errorsContainer.innerHTML = `
        <div class="alert alert-error">
          <strong>Найдены ошибки:</strong>
          <ul style="margin-top: 0.5rem; padding-left: 1.5rem;">
            ${errors.slice(0, 10).map(e => `<li>${e}</li>`).join('')}
            ${errors.length > 10 ? `<li>... и ещё ${errors.length - 10} ошибок</li>` : ''}
          </ul>
        </div>
      `;
      errorsContainer.style.display = 'block';
    } else {
      errorsContainer.innerHTML = '<div class="alert alert-success">Все данные валидны ✓</div>';
      errorsContainer.style.display = 'block';
    }
  }
  
  return errors.length === 0;
}

// Сканирование на вирусы
async function scanFile() {
  if (!selectedFile) {
    showNotification('Сначала выберите файл', 'warning');
    return;
  }
  
  const scanButton = document.getElementById('scan-button');
  const scanStatus = document.getElementById('scan-status');
  
  if (scanButton) scanButton.disabled = true;
  if (scanStatus) {
    scanStatus.innerHTML = '<div class="spinner" style="margin: 0 auto;"></div><p>Сканирование файла...</p>';
    scanStatus.style.display = 'block';
  }
  
  try {
    const result = await api.scanFile(selectedFile);
    
    if (scanStatus) {
      if (result.infected) {
        scanStatus.innerHTML = `
          <div class="alert alert-error">
            <strong>⚠️ Файл заражён!</strong>
            <p>Обнаружены угрозы: ${result.threats.join(', ')}</p>
            <p>Импорт заблокирован.</p>
          </div>
        `;
      } else {
        scanStatus.innerHTML = `
          <div class="alert alert-success">
            <strong>✓ Файл безопасен</strong>
            <p>Угроз не обнаружено. Можно импортировать.</p>
          </div>
        `;
      }
    }
    
    return result;
  } catch (error) {
    if (scanStatus) {
      scanStatus.innerHTML = `
        <div class="alert alert-error">
          <strong>Ошибка сканирования</strong>
          <p>${error.message}</p>
        </div>
      `;
    }
    return { success: false, infected: true };
  } finally {
    if (scanButton) scanButton.disabled = false;
  }
}

// Импорт товаров
async function importProducts() {
  if (!selectedFile || parsedData.length === 0) {
    showNotification('Сначала загрузите и проверьте файл', 'warning');
    return;
  }
  
  // Проверка валидности
  if (!validateData(parsedData)) {
    showNotification('Исправьте ошибки в данных перед импортом', 'error');
    return;
  }
  
  // Сканирование
  const scanResult = await scanFile();
  if (scanResult.infected) {
    showNotification('Импорт заблокирован: файл заражён', 'error');
    return;
  }
  
  const user = getCurrentUser();
  if (!user || !isSeller()) {
    showNotification('Только продавцы могут импортировать товары', 'error');
    return;
  }
  
  const importButton = document.getElementById('import-button');
  if (importButton) importButton.disabled = true;
  
  try {
    const result = await api.importProducts(parsedData, user.userId);
    
    if (result.success) {
      showNotification(`Успешно импортировано ${result.imported} товаров`, 'success');
      setTimeout(() => {
        window.location.href = '/seller.html';
      }, 1500);
    }
  } catch (error) {
    showNotification('Ошибка импорта: ' + error.message, 'error');
  } finally {
    if (importButton) importButton.disabled = false;
  }
}

