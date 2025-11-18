// Логика авторизации

// Проверка авторизации при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
  // Страницы, доступные без авторизации
  const publicPages = ['/login.html', '/signup.html', '/index.html', '/'];
  const currentPage = window.location.pathname;
  
  // Если страница не публичная и пользователь не авторизован
  if (!publicPages.includes(currentPage) && !isAuthenticated()) {
    window.location.href = '/login.html';
    return;
  }
  
  // Если пользователь на странице логина/регистрации и уже авторизован
  if ((currentPage.includes('login.html') || currentPage.includes('signup.html')) && isAuthenticated()) {
    window.location.href = '/index.html';
    return;
  }
  
  // Обновить header с информацией о пользователе
  updateHeader();
});

// Обновление header
function updateHeader() {
  const user = getCurrentUser();
  
  if (!user) {
    // Показать кнопки входа/регистрации
    const authButtons = document.querySelectorAll('.auth-buttons');
    authButtons.forEach(btn => btn.style.display = 'flex');
    
    const userMenu = document.querySelectorAll('.user-menu');
    userMenu.forEach(menu => menu.style.display = 'none');
    return;
  }
  
  // Скрыть кнопки входа/регистрации
  const authButtons = document.querySelectorAll('.auth-buttons');
  authButtons.forEach(btn => btn.style.display = 'none');
  
  // Показать меню пользователя
  const userMenu = document.querySelectorAll('.user-menu');
  userMenu.forEach(menu => menu.style.display = 'flex');
  
  // Обновить имя пользователя
  const userNameElements = document.querySelectorAll('.user-name');
  userNameElements.forEach(el => {
    if (el) el.textContent = user.name;
  });
  
  // Показать/скрыть элементы для продавца
  if (isSeller()) {
    const sellerElements = document.querySelectorAll('.seller-only');
    sellerElements.forEach(el => el.style.display = 'block');
  } else {
    const sellerElements = document.querySelectorAll('.seller-only');
    sellerElements.forEach(el => el.style.display = 'none');
  }
}

// Обработка формы входа
function handleLogin(event) {
  event.preventDefault();
  
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const errorDiv = document.getElementById('error-message');
  const submitBtn = event.target.querySelector('button[type="submit"]');
  
  if (!email || !password) {
    errorDiv.textContent = 'Заполните все поля';
    errorDiv.style.display = 'block';
    return;
  }
  
  submitBtn.disabled = true;
  submitBtn.textContent = 'Вход...';
  
  api.login(email, password)
    .then(result => {
      if (result.success) {
        showNotification('Успешный вход!', 'success');
        setTimeout(() => {
          window.location.href = '/index.html';
        }, 500);
      } else {
        errorDiv.textContent = result.error || 'Ошибка входа';
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Войти';
      }
    })
    .catch(error => {
      errorDiv.textContent = 'Произошла ошибка. Попробуйте позже.';
      errorDiv.style.display = 'block';
      submitBtn.disabled = false;
      submitBtn.textContent = 'Войти';
    });
}

// Обработка формы регистрации
function handleSignup(event) {
  event.preventDefault();
  
  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm-password').value;
  const role = document.querySelector('input[name="role"]:checked')?.value || 'buyer';
  const errorDiv = document.getElementById('error-message');
  const submitBtn = event.target.querySelector('button[type="submit"]');
  
  // Валидация
  if (!name || !email || !password || !confirmPassword) {
    errorDiv.textContent = 'Заполните все поля';
    errorDiv.style.display = 'block';
    return;
  }
  
  if (!isValidEmail(email)) {
    errorDiv.textContent = 'Введите корректный email';
    errorDiv.style.display = 'block';
    return;
  }
  
  if (password.length < 6) {
    errorDiv.textContent = 'Пароль должен содержать минимум 6 символов';
    errorDiv.style.display = 'block';
    return;
  }
  
  if (password !== confirmPassword) {
    errorDiv.textContent = 'Пароли не совпадают';
    errorDiv.style.display = 'block';
    return;
  }
  
  submitBtn.disabled = true;
  submitBtn.textContent = 'Регистрация...';
  
  api.register(name, email, password, role)
    .then(result => {
      if (result.success) {
        showNotification('Регистрация успешна!', 'success');
        setTimeout(() => {
          window.location.href = '/index.html';
        }, 500);
      } else {
        errorDiv.textContent = result.error || 'Ошибка регистрации';
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Зарегистрироваться';
      }
    })
    .catch(error => {
      errorDiv.textContent = 'Произошла ошибка. Попробуйте позже.';
      errorDiv.style.display = 'block';
      submitBtn.disabled = false;
      submitBtn.textContent = 'Зарегистрироваться';
    });
}

