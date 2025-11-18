// Логика корзины

// Получить корзину
function getCart() {
  return loadFromStorage('cart', []);
}

// Сохранить корзину
function saveCart(cart) {
  saveToStorage('cart', cart);
  updateCartCount();
}

// Добавить товар в корзину
async function addToCart(productId, quantity = 1) {
  try {
    const product = await api.getProduct(productId);
    if (!product) {
      showNotification('Товар не найден', 'error');
      return;
    }
    
    const cart = getCart();
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.push({
        id: product.id,
        title: product.title,
        price: product.price,
        imageUrl: product.imageUrl,
        quantity: quantity
      });
    }
    
    saveCart(cart);
    showNotification('Товар добавлен в корзину', 'success');
  } catch (error) {
    showNotification('Ошибка добавления товара', 'error');
  }
}

// Удалить товар из корзины
function removeFromCart(productId) {
  const cart = getCart();
  const filtered = cart.filter(item => item.id !== productId);
  saveCart(filtered);
  
  if (typeof renderCart === 'function') {
    renderCart();
  }
  
  showNotification('Товар удалён из корзины', 'success');
}

// Изменить количество товара
function updateCartQuantity(productId, quantity) {
  if (quantity <= 0) {
    removeFromCart(productId);
    return;
  }
  
  const cart = getCart();
  const item = cart.find(item => item.id === productId);
  
  if (item) {
    item.quantity = quantity;
    saveCart(cart);
    
    if (typeof renderCart === 'function') {
      renderCart();
    }
  }
}

// Очистить корзину
function clearCart() {
  saveCart([]);
  if (typeof renderCart === 'function') {
    renderCart();
  }
}

// Получить общую сумму корзины
function getCartTotal() {
  const cart = getCart();
  return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

// Получить количество товаров в корзине
function getCartItemsCount() {
  const cart = getCart();
  return cart.reduce((count, item) => count + item.quantity, 0);
}

// Обновить счётчик корзины в header
function updateCartCount() {
  const count = getCartItemsCount();
  const cartCountElements = document.querySelectorAll('#cart-count');
  
  cartCountElements.forEach(el => {
    if (count > 0) {
      el.textContent = count;
      el.style.display = 'inline-block';
    } else {
      el.style.display = 'none';
    }
  });
}

// Инициализация счётчика при загрузке
document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
});

