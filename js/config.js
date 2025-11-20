// ============================================
// CONFIGURACIÓN GLOBAL DE LA APLICACIÓN
// ============================================

// URL base del backend - Cambia según entorno
const API_CONFIG = {
  // Desarrollo local
  LOCAL: 'http://localhost:8000',
  
  // Producción
  PRODUCTION: 'https://turnos-api.fly.dev',
  
  // URL activa (cambia esto según necesites)
  get BASE_URL() {
    // Detecta automáticamente el entorno
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return this.LOCAL;
    }
    return this.PRODUCTION;
  }
};

// Endpoints de la API
const API_ENDPOINTS = {
  // Autenticación
  LOGIN: '/api/auth/login',
  REGISTER: '/api/auth/register',
  REFRESH: '/api/auth/refresh',
  
  // Google OAuth
  GOOGLE_LOGIN: '/api/auth/google',
  
  // Empresas
  EMPRESAS: '/api/v1/empresas',
  EMPRESA_BY_ID: (id) => `/api/v1/empresas/${id}`,
  
  // Turnos
  TURNOS_RESERVAR: '/api/v1/turnos/reservar',
  MIS_TURNOS: '/api/v1/mis-turnos',
  
  // Categorías
  CATEGORIAS: '/api/v1/categorias'
};

// Claves de localStorage
const STORAGE_KEYS = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_DATA: 'user_data',
  USER_TYPE: 'user_type'
};

// Mensajes de error comunes
const ERROR_MESSAGES = {
  NETWORK: 'Error de conexión. Verifica tu internet e intenta nuevamente.',
  UNAUTHORIZED: 'Sesión expirada. Por favor, inicia sesión nuevamente.',
  SERVER: 'Error del servidor. Intenta más tarde.',
  VALIDATION: 'Por favor, completa todos los campos correctamente.',
  EMAIL_EXISTS: 'Este email ya está registrado.',
  INVALID_CREDENTIALS: 'Email o contraseña incorrectos.'
};

// ============================================
// UTILIDADES GLOBALES
// ============================================

/**
 * Decodifica un JWT sin verificar firma (solo para leer datos)
 * @param {string} token - JWT token
 * @returns {Object|null} Payload del token
 */
function decodeToken(token) {
  if (!token) return null;
  
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const payload = JSON.parse(atob(parts[1]));
    return payload;
  } catch (error) {
    console.error('Error decodificando token:', error);
    return null;
  }
}

/**
 * Verifica si un token ha expirado
 * @param {string} token - JWT token
 * @returns {boolean} true si expiró
 */
function isTokenExpired(token) {
  const payload = decodeToken(token);
  
  if (!payload || !payload.exp) {
    return true; // Si no tiene exp, considerarlo expirado
  }
  
  // exp está en segundos, Date.now() en milisegundos
  const now = Math.floor(Date.now() / 1000);
  return payload.exp < now;
}

/**
 * Realiza una petición HTTP al backend
 * @param {string} endpoint - Endpoint de la API
 * @param {Object} options - Opciones de fetch (method, body, etc.)
 * @returns {Promise<Object>} - Respuesta del servidor
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  
  // Headers por defecto
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  
  // Agregar token si existe
  const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  // Configuración de la petición
  const config = {
    ...options,
    headers
  };
  
  try {
    const response = await fetch(url, config);
    const data = await response.json();
    
    // Si la respuesta es exitosa, retornar datos
    if (response.ok) {
      return { success: true, data };
    }
    
    // Si hay error 401 (token expirado), intentar renovar
    if (response.status === 401 && endpoint !== API_ENDPOINTS.REFRESH) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        // Reintentar la petición original
        return apiRequest(endpoint, options);
      }
    }
    
    // Retornar error
    return { 
      success: false, 
      error: data.detail || data.message || 'Error desconocido',
      status: response.status
    };
    
  } catch (error) {
    console.error('Error en petición:', error);
    return { 
      success: false, 
      error: ERROR_MESSAGES.NETWORK 
    };
  }
}

/**
 * Renueva el access token usando el refresh token
 * @returns {Promise<boolean>} - True si se renovó exitosamente
 */
async function refreshAccessToken() {
  const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  
  if (!refreshToken) {
    logout();
    return false;
  }
  
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}${API_ENDPOINTS.REFRESH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken })
    });
    
    if (response.ok) {
      const data = await response.json();
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.access_token);
      
      // Actualizar refresh token si viene uno nuevo
      if (data.refresh_token) {
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refresh_token);
      }
      
      console.log('✅ Token renovado exitosamente');
      return true;
    }
    
    // Si falla el refresh, hacer logout
    logout();
    return false;
    
  } catch (error) {
    console.error('Error al renovar token:', error);
    logout();
    return false;
  }
}

/**
 * Guarda los datos de sesión en localStorage
 * @param {Object} loginResponse - Respuesta del login
 */
function saveSession(loginResponse) {
  if (!loginResponse || !loginResponse.access_token) {
    console.error('❌ Datos de sesión inválidos');
    return false;
  }
  
  localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, loginResponse.access_token);
  
  if (loginResponse.refresh_token) {
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, loginResponse.refresh_token);
  }
  
  if (loginResponse.usuario) {
    localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(loginResponse.usuario));
    localStorage.setItem(STORAGE_KEYS.USER_TYPE, loginResponse.usuario.tipo_usuario);
  }
  
  console.log('✅ Sesión guardada correctamente');
  return true;
}

/**
 * Obtiene los datos del usuario actual
 * @returns {Object|null} - Datos del usuario o null
 */
function getCurrentUser() {
  const userData = localStorage.getItem(STORAGE_KEYS.USER_DATA);
  return userData ? JSON.parse(userData) : null;
}

/**
 * Verifica si el usuario está autenticado (CON validación de expiración)
 * @returns {boolean}
 */
function isAuthenticated() {
  const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  const userData = localStorage.getItem(STORAGE_KEYS.USER_DATA);
  
  // Verificar que existan ambos
  if (!token || !userData) {
    return false;
  }
  
  // Verificar que el token no haya expirado
  if (isTokenExpired(token)) {
    console.log('⚠️ Token expirado, limpiando sesión');
    clearSession();
    return false;
  }
  
  return true;
}

/**
 * Limpia la sesión sin redireccionar
 */
function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER_DATA);
  localStorage.removeItem(STORAGE_KEYS.USER_TYPE);
  console.log('🧹 Sesión limpiada');
}

/**
 * Cierra sesión y redirige al login apropiado
 */
function logout() {
  const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  
  // Intentar revocar el token en el backend (fire and forget)
  if (refreshToken) {
    fetch(`${API_CONFIG.BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken })
    }).catch(() => {}); // Ignorar errores
  }
  
  // Limpiar sesión local
  clearSession();
  
  // Redirigir según contexto
  const currentPath = window.location.pathname;
  
  if (currentPath.includes('empresa')) {
    window.location.href = '/pages/login-empresa.html';
  } else if (currentPath.includes('usuario') || currentPath.includes('home')) {
    window.location.href = '/pages/login-usuario.html';
  } else {
    // Por defecto, ir al index
    window.location.href = '/index.html';
  }
}

/**
 * Muestra un mensaje de error en la UI
 * @param {string} message - Mensaje a mostrar
 */
function showError(message) {
  console.error('❌ Error:', message);
  
  // Crear o actualizar el div de error
  let errorDiv = document.getElementById('global-error-message');
  
  if (!errorDiv) {
    errorDiv = document.createElement('div');
    errorDiv.id = 'global-error-message';
    errorDiv.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background-color: #fee;
      color: #c33;
      padding: 15px 25px;
      border-radius: 8px;
      border: 1px solid #fcc;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      z-index: 10000;
      max-width: 500px;
      text-align: center;
      font-weight: 500;
    `;
    document.body.appendChild(errorDiv);
  }
  
  errorDiv.textContent = message;
  errorDiv.style.display = 'block';
  
  // Ocultar después de 4 segundos
  setTimeout(() => {
    if (errorDiv) {
      errorDiv.style.display = 'none';
    }
  }, 4000);
}

/**
 * Muestra un mensaje de éxito en la UI
 * @param {string} message - Mensaje a mostrar
 */
function showSuccess(message) {
  console.log('✅ Éxito:', message);
  
  // Crear o actualizar el div de éxito
  let successDiv = document.getElementById('global-success-message');
  
  if (!successDiv) {
    successDiv = document.createElement('div');
    successDiv.id = 'global-success-message';
    successDiv.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background-color: #efe;
      color: #2a7d2e;
      padding: 15px 25px;
      border-radius: 8px;
      border: 1px solid #cfc;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      z-index: 10000;
      max-width: 500px;
      text-align: center;
      font-weight: 500;
    `;
    document.body.appendChild(successDiv);
  }
  
  successDiv.textContent = message;
  successDiv.style.display = 'block';
  
  // Ocultar después de 3 segundos
  setTimeout(() => {
    if (successDiv) {
      successDiv.style.display = 'none';
    }
  }, 3000);
}

/**
 * Valida formato de email
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

/**
 * Valida formato de teléfono argentino
 * @param {string} telefono
 * @returns {boolean}
 */
function isValidPhone(telefono) {
  // Acepta formato: +54911XXXXXXXX, 11XXXXXXXX, 011XXXXXXXX
  const regex = /^(\+54|0)?9?\d{8,11}$/;
  return regex.test(telefono.replace(/[\s-]/g, ''));
}

// Exportar para uso global
window.API_CONFIG = API_CONFIG;
window.API_ENDPOINTS = API_ENDPOINTS;
window.STORAGE_KEYS = STORAGE_KEYS;
window.ERROR_MESSAGES = ERROR_MESSAGES;
window.apiRequest = apiRequest;
window.saveSession = saveSession;
window.getCurrentUser = getCurrentUser;
window.isAuthenticated = isAuthenticated;
window.clearSession = clearSession;
window.logout = logout;
window.showError = showError;
window.showSuccess = showSuccess;
window.isValidEmail = isValidEmail;
window.isValidPhone = isValidPhone;
window.decodeToken = decodeToken;
window.isTokenExpired = isTokenExpired;

console.log('✅ Configuración cargada. Backend:', API_CONFIG.BASE_URL);