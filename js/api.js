// Mock API для работы с данными

// Базовый URL (для статических файлов)
const API_BASE = '';

// Симуляция задержки сети
async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Загрузка JSON файла
async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return await response.json();
}

// Mock API методы
const api = {
  // Авторизация
  async login(email, password) {
    await delay(randomDelay(300, 600));
    
    const users = loadFromStorage('users', []);
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
      const session = {
        userId: user.id,
        email: user.email,
        role: user.role,
        name: user.name
      };
      saveToStorage('session', session);
      return { success: true, user: session };
    }
    
    return { success: false, error: 'Неверный email или пароль' };
  },

  async register(name, email, password, role) {
    await delay(randomDelay(400, 700));
    
    const users = loadFromStorage('users', []);
    
    if (users.find(u => u.email === email)) {
      return { success: false, error: 'Пользователь с таким email уже существует' };
    }
    
    const newUser = {
      id: Date.now(),
      name,
      email,
      password,
      role: role || 'buyer'
    };
    
    users.push(newUser);
    saveToStorage('users', users);
    
    const session = {
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      name: newUser.name
    };
    saveToStorage('session', session);
    
    return { success: true, user: session };
  },

  // Товары
  async getProducts(filters = {}) {
    await delay(randomDelay(300, 800));
    
    let products = await fetchJSON(`${API_BASE}/mockData/products.json`);
    
    // Применение фильтров
    if (filters.category) {
      products = products.filter(p => p.category === filters.category);
    }
    
    if (filters.brand) {
      products = products.filter(p => p.brand === filters.brand);
    }
    
    if (filters.minPrice) {
      products = products.filter(p => p.price >= filters.minPrice);
    }
    
    if (filters.maxPrice) {
      products = products.filter(p => p.price <= filters.maxPrice);
    }
    
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      products = products.filter(p => 
        p.title.toLowerCase().includes(searchLower) ||
        p.description.toLowerCase().includes(searchLower) ||
        p.brand.toLowerCase().includes(searchLower)
      );
    }
    
    return products;
  },

  async getProduct(id) {
    await delay(randomDelay(200, 500));
    
    const products = await fetchJSON(`${API_BASE}/mockData/products.json`);
    return products.find(p => p.id === parseInt(id));
  },

  async getSellerProducts(sellerId) {
    await delay(randomDelay(300, 600));
    
    const products = await fetchJSON(`${API_BASE}/mockData/products.json`);
    return products.filter(p => p.sellerId === parseInt(sellerId));
  },

  // Сканирование файла на вирусы (мок)
  async scanFile(file) {
    await delay(randomDelay(2000, 4000));
    
    // Симуляция: 5% вероятность "заражения"
    const isInfected = Math.random() < 0.05;
    
    return {
      success: !isInfected,
      infected: isInfected,
      threats: isInfected ? ['Trojan.Generic.12345'] : []
    };
  },

  // Импорт товаров
  async importProducts(products, sellerId) {
    await delay(randomDelay(500, 1000));
    
    const existingProducts = loadFromStorage('products', []);
    const newProducts = products.map(p => ({
      ...p,
      id: Date.now() + Math.random(),
      sellerId: parseInt(sellerId),
      sellerName: getCurrentUser().name
    }));
    
    const allProducts = [...existingProducts, ...newProducts];
    saveToStorage('products', allProducts);
    
    return { success: true, imported: newProducts.length };
  },

  // Аналитика
  async getAnalytics(sellerId) {
    await delay(randomDelay(400, 800));
    
    const analytics = await fetchJSON(`${API_BASE}/mockData/analytics.json`);
    return analytics[sellerId] || null;
  },

  // Магазины
  async getStores(lat, lng) {
    await delay(randomDelay(300, 600));
    
    const stores = await fetchJSON(`${API_BASE}/mockData/stores.json`);
    
    if (lat && lng) {
      // Вычисляем расстояние для каждого магазина
      stores.forEach(store => {
        store.distance = calculateDistance(lat, lng, store.lat, store.lng);
      });
      
      // Сортируем по расстоянию
      stores.sort((a, b) => a.distance - b.distance);
    }
    
    return stores;
  },

  // Заказы
  async createOrder(orderData) {
    await delay(randomDelay(500, 1000));
    
    const orders = loadFromStorage('orders', []);
    const newOrder = {
      id: Date.now(),
      ...orderData,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    orders.push(newOrder);
    saveToStorage('orders', orders);
    
    // Очищаем корзину
    saveToStorage('cart', []);
    
    return { success: true, order: newOrder };
  },

  async getUserOrders(userId) {
    await delay(randomDelay(300, 600));
    
    const orders = loadFromStorage('orders', []);
    return orders.filter(o => o.userId === userId);
  }
};

// Получить текущего пользователя
function getCurrentUser() {
  return loadFromStorage('session', null);
}

// Проверить, авторизован ли пользователь
function isAuthenticated() {
  return getCurrentUser() !== null;
}

// Проверить роль пользователя
function isSeller() {
  const user = getCurrentUser();
  return user && user.role === 'seller';
}

function isBuyer() {
  const user = getCurrentUser();
  return user && user.role === 'buyer';
}

// Выход
function logout() {
  localStorage.removeItem('session');
  window.location.href = '/login.html';
}

