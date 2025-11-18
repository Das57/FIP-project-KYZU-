// Логика поиска с выпадающим списком

let searchDebounceTimer = null;
let recentSearches = loadFromStorage('recentSearches', []);
let allProducts = [];

// Инициализация поиска
document.addEventListener('DOMContentLoaded', async () => {
  const searchInput = document.getElementById('search-input');
  const searchDropdown = document.getElementById('search-dropdown');
  
  if (!searchInput || !searchDropdown) return;
  
  // Загружаем все товары для поиска
  try {
    allProducts = await api.getProducts();
  } catch (error) {
    console.error('Ошибка загрузки товаров для поиска:', error);
  }
  
  // Клик по поисковой строке
  searchInput.addEventListener('click', () => {
    if (searchDropdown) {
      searchDropdown.classList.add('active');
      renderSearchDropdown('');
    }
  });
  
  // Ввод текста
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value;
    
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      if (searchDropdown) {
        renderSearchDropdown(query);
      }
    }, 300);
  });
  
  // Закрытие при клике вне
  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !searchDropdown.contains(e.target)) {
      searchDropdown.classList.remove('active');
    }
  });
  
  // Enter в поиске
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      performSearch(searchInput.value);
    }
  });
});

// Рендер выпадающего списка поиска
function renderSearchDropdown(query) {
  const dropdown = document.getElementById('search-dropdown');
  if (!dropdown) return;
  
  dropdown.innerHTML = '';
  
  // Последние поисковые запросы
  if (recentSearches.length > 0 && !query) {
    const recentSection = createElement('div', 'search-section');
    recentSection.innerHTML = '<div class="search-section-title">Вы недавно искали</div>';
    
    recentSearches.slice(0, 5).forEach(search => {
      const item = createElement('div', 'search-suggestion');
      item.innerHTML = `
        <span class="search-suggestion-icon">🕐</span>
        <span>${search}</span>
      `;
      item.addEventListener('click', () => {
        document.getElementById('search-input').value = search;
        performSearch(search);
      });
      recentSection.appendChild(item);
    });
    
    dropdown.appendChild(recentSection);
  }
  
  // Категории
  const categories = ['Лицо', 'Макияж глаз', 'Губы', 'Брови'];
  const categorySection = createElement('div', 'search-section');
  categorySection.innerHTML = '<div class="search-section-title">Категории</div>';
  
  categories.forEach(category => {
    const item = createElement('div', 'search-suggestion');
    item.innerHTML = `
      <span class="search-suggestion-icon">📁</span>
      <span>${category}</span>
    `;
    item.addEventListener('click', () => {
      window.location.href = `/index.html?category=${encodeURIComponent(category)}`;
    });
    categorySection.appendChild(item);
  });
  
  dropdown.appendChild(categorySection);
  
  // Подсказки по товарам
  if (query) {
    const suggestions = getSearchSuggestions(query);
    
    if (suggestions.length > 0) {
      const suggestionsSection = createElement('div', 'search-section');
      suggestionsSection.innerHTML = '<div class="search-section-title">Подсказки по товарам</div>';
      
      suggestions.slice(0, 5).forEach(product => {
        const item = createElement('div', 'search-suggestion');
        item.innerHTML = `
          <span class="search-suggestion-icon">🔍</span>
          <div style="flex: 1;">
            <div style="font-weight: 600;">${highlightMatch(product.title, query)}</div>
            <div style="font-size: 0.85rem; color: var(--muted);">${formatPrice(product.price)}</div>
          </div>
        `;
        item.addEventListener('click', () => {
          window.location.href = `/product.html?id=${product.id}`;
        });
        suggestionsSection.appendChild(item);
      });
      
      dropdown.appendChild(suggestionsSection);
    }
    
    // Фильтры по цене
    const priceSection = createElement('div', 'search-section');
    priceSection.innerHTML = '<div class="search-section-title">Фильтры по цене</div>';
    
    const priceRanges = [
      { label: 'До 500 ₽', min: 0, max: 500 },
      { label: '500 - 1000 ₽', min: 500, max: 1000 },
      { label: '1000 - 2000 ₽', min: 1000, max: 2000 },
      { label: 'От 2000 ₽', min: 2000, max: null }
    ];
    
    priceRanges.forEach(range => {
      const item = createElement('div', 'search-suggestion');
      item.innerHTML = `
        <span class="search-suggestion-icon">💰</span>
        <span>${range.label}</span>
      `;
      item.addEventListener('click', () => {
        const url = new URL(window.location.href);
        url.searchParams.set('minPrice', range.min);
        if (range.max) url.searchParams.set('maxPrice', range.max);
        window.location.href = url.toString();
      });
      priceSection.appendChild(item);
    });
    
    dropdown.appendChild(priceSection);
  }
}

// Получить подсказки по товарам
function getSearchSuggestions(query) {
  if (!query || !allProducts.length) return [];
  
  const queryLower = query.toLowerCase();
  return allProducts.filter(product => 
    product.title.toLowerCase().includes(queryLower) ||
    product.brand.toLowerCase().includes(queryLower) ||
    product.category.toLowerCase().includes(queryLower)
  );
}

// Подсветка совпадений
function highlightMatch(text, query) {
  if (!query) return text;
  
  const regex = new RegExp(`(${query})`, 'gi');
  return text.replace(regex, '<mark style="background: var(--accent); color: var(--white); padding: 0 2px;">$1</mark>');
}

// Выполнить поиск
function performSearch(query) {
  if (!query.trim()) return;
  
  // Сохранить в последние поиски
  if (!recentSearches.includes(query)) {
    recentSearches.unshift(query);
    recentSearches = recentSearches.slice(0, 10);
    saveToStorage('recentSearches', recentSearches);
  }
  
  // Закрыть dropdown
  const dropdown = document.getElementById('search-dropdown');
  if (dropdown) {
    dropdown.classList.remove('active');
  }
  
  // Перенаправить на главную с параметром поиска
  window.location.href = `/index.html?search=${encodeURIComponent(query)}`;
}

