// Логика аналитики

let analyticsData = null;

// Загрузка аналитики
async function loadAnalytics() {
  const user = getCurrentUser();
  if (!user || !isSeller()) {
    window.location.href = '/index.html';
    return;
  }

  const loading = document.getElementById('analytics-loading');
  const content = document.getElementById('analytics-content');
  
  if (loading) loading.style.display = 'block';
  if (content) content.style.display = 'none';
  
  try {
    analyticsData = await api.getAnalytics(user.userId);
    
    if (!analyticsData) {
      if (loading) loading.style.display = 'none';
      if (content) {
        content.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📊</div><h3>Нет данных для аналитики</h3></div>';
        content.style.display = 'block';
      }
      return;
    }
    
    const tariff = loadFromStorage(`seller_tariff_${user.userId}`, 'free');
    renderAnalytics(analyticsData, tariff);
    
    if (loading) loading.style.display = 'none';
    if (content) content.style.display = 'block';
  } catch (error) {
    if (loading) loading.style.display = 'none';
    showNotification('Ошибка загрузки аналитики', 'error');
  }
}

// Рендер аналитики в зависимости от тарифа
function renderAnalytics(data, tariff) {
  const container = document.getElementById('analytics-content');
  if (!container) return;
  
  // Базовая статистика (для всех тарифов)
  let html = `
    <div class="grid grid-3" style="margin-bottom: 2rem;">
      <div class="card">
        <div style="color: var(--muted); font-size: 0.9rem;">Общая выручка</div>
        <div style="font-size: 2rem; font-weight: bold; color: var(--accent); margin-top: 0.5rem;">
          ${formatPrice(data.totalSales)}
        </div>
      </div>
      <div class="card">
        <div style="color: var(--muted); font-size: 0.9rem;">Всего заказов</div>
        <div style="font-size: 2rem; font-weight: bold; color: var(--accent); margin-top: 0.5rem;">
          ${data.totalOrders}
        </div>
      </div>
      <div class="card">
        <div style="color: var(--muted); font-size: 0.9rem;">Средний чек</div>
        <div style="font-size: 2rem; font-weight: bold; color: var(--accent); margin-top: 0.5rem;">
          ${formatPrice(data.averageOrder)}
        </div>
      </div>
    </div>
  `;
  
  // Для бесплатного тарифа - только краткое описание
  if (tariff === 'free') {
    html += `
      <div class="card">
        <h3 style="margin-bottom: 1rem; color: var(--accent);">Краткая статистика</h3>
        <p style="color: var(--muted);">
          Ваша общая выручка составляет ${formatPrice(data.totalSales)}. 
          Средний чек по заказам: ${formatPrice(data.averageOrder)}.
        </p>
        <div class="alert alert-warning" style="margin-top: 1rem;">
          Для получения расширенной аналитики перейдите на тариф Basic или Pro
        </div>
      </div>
    `;
  }
  
  // Для Basic и Pro - расширенная аналитика
  if (tariff === 'basic' || tariff === 'pro') {
    html += `
      <div class="section">
        <h2 class="section-title">Топ товаров</h2>
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Товар</th>
                <th>Продано</th>
                <th>Выручка</th>
              </tr>
            </thead>
            <tbody>
              ${data.topProducts ? data.topProducts.map(product => `
                <tr>
                  <td>${product.title}</td>
                  <td>${product.sales}</td>
                  <td>${formatPrice(product.revenue)}</td>
                </tr>
              `).join('') : '<tr><td colspan="3">Нет данных</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      
      <div class="section">
        <h2 class="section-title">По категориям</h2>
        <div class="grid grid-3">
          ${data.categoryBreakdown ? data.categoryBreakdown.map(cat => `
            <div class="card">
              <div style="color: var(--muted); font-size: 0.9rem;">${cat.category}</div>
              <div style="font-size: 1.3rem; font-weight: bold; color: var(--accent); margin-top: 0.5rem;">
                ${formatPrice(cat.revenue)}
              </div>
              <div style="color: var(--muted); margin-top: 0.25rem;">${cat.sales} продаж</div>
            </div>
          `).join('') : ''}
        </div>
      </div>
      
      <div class="section">
        <h2 class="section-title">Динамика продаж</h2>
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Месяц</th>
                <th>Выручка</th>
                <th>Заказов</th>
              </tr>
            </thead>
            <tbody>
              ${data.monthlyTrend ? data.monthlyTrend.map(month => `
                <tr>
                  <td>${month.month}</td>
                  <td>${formatPrice(month.sales)}</td>
                  <td>${month.orders}</td>
                </tr>
              `).join('') : '<tr><td colspan="3">Нет данных</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  
  // Только для Pro - прогнозы и графики
  if (tariff === 'pro' && data.forecast) {
    html += `
      <div class="section">
        <h2 class="section-title">Прогноз на следующий месяц</h2>
        <div class="grid grid-2">
          <div class="card">
            <div style="color: var(--muted); font-size: 0.9rem;">Прогнозируемая выручка</div>
            <div style="font-size: 1.8rem; font-weight: bold; color: var(--accent); margin-top: 0.5rem;">
              ${formatPrice(data.forecast.nextMonth)}
            </div>
            <div style="color: var(--success); margin-top: 0.5rem;">
              Рост: +${data.forecast.growth}%
            </div>
          </div>
          <div class="card">
            <div style="color: var(--muted); font-size: 0.9rem;">Сезонность</div>
            <div style="margin-top: 0.5rem;">
              ${data.seasonality ? Object.entries(data.seasonality).map(([season, factor]) => `
                <div style="margin-bottom: 0.5rem;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
                    <span>${getSeasonName(season)}</span>
                    <span style="color: var(--accent); font-weight: bold;">${(factor * 100).toFixed(0)}%</span>
                  </div>
                  <div style="height: 8px; background: var(--primary-dark); border-radius: 4px; overflow: hidden;">
                    <div style="height: 100%; width: ${factor * 100}%; background: var(--accent);"></div>
                  </div>
                </div>
              `).join('') : ''}
            </div>
          </div>
        </div>
      </div>
      
      <div class="section">
        <h2 class="section-title">Рекомендации</h2>
        <div class="card">
          <ul style="padding-left: 1.5rem; color: var(--text-secondary);">
            ${data.recommendations ? data.recommendations.map(rec => `<li style="margin-bottom: 0.5rem;">${rec}</li>`).join('') : '<li>Нет рекомендаций</li>'}
          </ul>
        </div>
      </div>
      
      <div class="section">
        <button class="btn btn-primary" onclick="exportAnalytics()">
          📥 Экспорт в CSV
        </button>
      </div>
    `;
  }
  
  container.innerHTML = html;
}

// Получить название сезона
function getSeasonName(season) {
  const names = {
    'spring': 'Весна',
    'summer': 'Лето',
    'autumn': 'Осень',
    'winter': 'Зима'
  };
  return names[season] || season;
}

// Экспорт аналитики в CSV
function exportAnalytics() {
  if (!analyticsData) {
    showNotification('Нет данных для экспорта', 'warning');
    return;
  }
  
  let csv = 'Показатель,Значение\n';
  csv += `Общая выручка,${analyticsData.totalSales}\n`;
  csv += `Всего заказов,${analyticsData.totalOrders}\n`;
  csv += `Средний чек,${analyticsData.averageOrder}\n`;
  
  if (analyticsData.topProducts) {
    csv += '\nТоп товары\n';
    csv += 'Название,Продано,Выручка\n';
    analyticsData.topProducts.forEach(product => {
      csv += `"${product.title}",${product.sales},${product.revenue}\n`;
    });
  }
  
  if (analyticsData.monthlyTrend) {
    csv += '\nДинамика по месяцам\n';
    csv += 'Месяц,Выручка,Заказов\n';
    analyticsData.monthlyTrend.forEach(month => {
      csv += `${month.month},${month.sales},${month.orders}\n`;
    });
  }
  
  // Создаём и скачиваем файл
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `analytics_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  showNotification('Аналитика экспортирована', 'success');
}

