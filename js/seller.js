// Логика панели продавца

let sellerProducts = [];

// Загрузка товаров продавца
async function loadSellerProducts() {
  const user = getCurrentUser();
  if (!user || !isSeller()) {
    window.location.href = '/index.html';
    return;
  }

  const loading = document.getElementById('products-loading');
  const tableBody = document.getElementById('products-table-body');
  
  if (loading) loading.style.display = 'block';
  if (tableBody) tableBody.innerHTML = '';
  
  try {
    // Загружаем товары из localStorage (импортированные)
    const importedProducts = loadFromStorage('products', []);
    // И товары из mock данных
    const mockProducts = await api.getSellerProducts(user.userId);
    
    sellerProducts = [...importedProducts.filter(p => p.sellerId === user.userId), ...mockProducts];
    
    if (loading) loading.style.display = 'none';
    
    if (sellerProducts.length === 0) {
      if (tableBody) {
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: var(--muted);">Нет товаров</td></tr>';
      }
      return;
    }
    
    renderProductsTable(sellerProducts);
  } catch (error) {
    if (loading) loading.style.display = 'none';
    showNotification('Ошибка загрузки товаров', 'error');
  }
}

// Рендер таблицы товаров
function renderProductsTable(products) {
  const tableBody = document.getElementById('products-table-body');
  if (!tableBody) return;
  
  tableBody.innerHTML = '';
  
  products.forEach(product => {
    const row = createElement('tr');
    row.innerHTML = `
      <td>
        <img src="${product.imageUrl}" alt="${product.title}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px;" onerror="this.src='https://via.placeholder.com/50x50/7A32D4/FFFFFF?text=Нет'">
      </td>
      <td>${product.title}</td>
      <td>${product.category}</td>
      <td>${formatPrice(product.price)}</td>
      <td>${product.inStock ? '<span class="badge badge-success">В наличии</span>' : '<span class="badge badge-danger">Нет в наличии</span>'}</td>
      <td>
        <button class="btn btn-secondary btn-small" onclick="editProduct(${product.id})">Редактировать</button>
        <button class="btn btn-danger btn-small" onclick="deleteProduct(${product.id})">Удалить</button>
      </td>
    `;
    tableBody.appendChild(row);
  });
}

// Удаление товара
async function deleteProduct(productId) {
  if (!confirm('Вы уверены, что хотите удалить этот товар?')) {
    return;
  }
  
  const user = getCurrentUser();
  if (!user) return;
  
  // Удаляем из localStorage
  const importedProducts = loadFromStorage('products', []);
  const filtered = importedProducts.filter(p => !(p.id === productId && p.sellerId === user.userId));
  saveToStorage('products', filtered);
  
  // Удаляем из текущего списка
  sellerProducts = sellerProducts.filter(p => p.id !== productId);
  
  renderProductsTable(sellerProducts);
  showNotification('Товар удалён', 'success');
}

// Редактирование товара
function editProduct(productId) {
  const product = sellerProducts.find(p => p.id === productId);
  if (!product) {
    showNotification('Товар не найден', 'error');
    return;
  }
  
  // Простое редактирование через prompt (можно улучшить модальным окном)
  const newPrice = prompt('Введите новую цену:', product.price);
  if (newPrice && !isNaN(newPrice) && parseFloat(newPrice) > 0) {
    product.price = parseFloat(newPrice);
    
    // Обновляем в localStorage
    const importedProducts = loadFromStorage('products', []);
    const index = importedProducts.findIndex(p => p.id === productId && p.sellerId === product.sellerId);
    if (index !== -1) {
      importedProducts[index].price = product.price;
      saveToStorage('products', importedProducts);
    }
    
    renderProductsTable(sellerProducts);
    showNotification('Цена обновлена', 'success');
  }
}

// Загрузка тарифа продавца
function loadSellerTariff() {
  const user = getCurrentUser();
  if (!user || !isSeller()) return;
  
  // Мок тарифа (можно хранить в localStorage)
  const tariff = loadFromStorage(`seller_tariff_${user.userId}`, 'free');
  
  const tariffInfo = {
    free: {
      name: 'Бесплатный',
      limit: 10,
      features: ['До 10 товаров', 'Минимальная аналитика']
    },
    basic: {
      name: 'Basic',
      limit: 30,
      features: ['До 30 товаров', 'Улучшенная аналитика']
    },
    pro: {
      name: 'Pro',
      limit: Infinity,
      features: ['Без ограничений', 'Полная аналитика', 'Прогнозы', 'Графики']
    }
  };
  
  const info = tariffInfo[tariff] || tariffInfo.free;
  const currentCount = sellerProducts.length;
  
  const tariffElement = document.getElementById('seller-tariff');
  if (tariffElement) {
    tariffElement.innerHTML = `
      <div class="card">
        <h3 style="margin-bottom: 1rem; color: var(--accent);">Тариф: ${info.name}</h3>
        <div style="margin-bottom: 0.5rem;">
          <strong>Товаров:</strong> ${currentCount} ${info.limit !== Infinity ? `/ ${info.limit}` : ''}
        </div>
        <div style="margin-bottom: 1rem;">
          <strong>Возможности:</strong>
          <ul style="margin-top: 0.5rem; padding-left: 1.5rem; color: var(--muted);">
            ${info.features.map(f => `<li>${f}</li>`).join('')}
          </ul>
        </div>
        ${info.limit !== Infinity && currentCount >= info.limit ? 
          '<div class="alert alert-warning">Достигнут лимит товаров для вашего тарифа</div>' : ''}
      </div>
    `;
  }
}

// Загрузка статистики продаж
async function loadSalesStats() {
  const user = getCurrentUser();
  if (!user || !isSeller()) return;
  
  try {
    const analytics = await api.getAnalytics(user.userId);
    const statsElement = document.getElementById('sales-stats');
    
    if (!analytics || !statsElement) return;
    
    statsElement.innerHTML = `
      <div class="grid grid-3" style="margin-top: 1rem;">
        <div class="card">
          <div style="color: var(--muted); font-size: 0.9rem;">Общая выручка</div>
          <div style="font-size: 1.5rem; font-weight: bold; color: var(--accent); margin-top: 0.5rem;">
            ${formatPrice(analytics.totalSales)}
          </div>
        </div>
        <div class="card">
          <div style="color: var(--muted); font-size: 0.9rem;">Заказов</div>
          <div style="font-size: 1.5rem; font-weight: bold; color: var(--accent); margin-top: 0.5rem;">
            ${analytics.totalOrders}
          </div>
        </div>
        <div class="card">
          <div style="color: var(--muted); font-size: 0.9rem;">Средний чек</div>
          <div style="font-size: 1.5rem; font-weight: bold; color: var(--accent); margin-top: 0.5rem;">
            ${formatPrice(analytics.averageOrder)}
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Ошибка загрузки статистики:', error);
  }
}

