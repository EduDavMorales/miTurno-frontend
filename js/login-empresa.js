// ============================================
// LOGIN DE EMPRESA - Integrado con Backend
// ============================================

/**
 * Maneja el login de empresa
 */
async function login(event) {
    event.preventDefault();
    
    // Obtener valores del formulario
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    // Validaciones básicas
    if (!email || !password) {
        showError('Por favor completa todos los campos');
        return;
    }
    
    if (!isValidEmail(email)) {
        showError('Por favor ingresa un email válido');
        return;
    }
    
    // Deshabilitar botón de submit
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const btnOriginalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Iniciando sesión...';
    
    try {
        // Preparar datos para el backend
        // El backend espera JSON con email y password
        const loginData = {
            email: email,
            password: password
        };
        
        console.log('🔐 Intentando login empresa con:', email);
        console.log('📦 Datos enviados:', loginData);
        
        // Hacer petición al backend
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginData)
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            // Manejar errores específicos
            let errorMsg = 'Error al iniciar sesión';
            
            if (response.status === 401) {
                errorMsg = 'Email o contraseña incorrectos';
            } else if (response.status === 404) {
                errorMsg = 'Usuario no encontrado';
            } else if (data.detail) {
                errorMsg = data.detail;
            }
            
            throw new Error(errorMsg);
        }
        
        console.log('✅ Login empresa exitoso:', data);
        
        // ✅ CORREGIDO: Verificar que sea un usuario tipo empresa (en MAYÚSCULAS)
        if (data.usuario && data.usuario.tipo_usuario !== 'EMPRESA' && data.usuario.tipo_usuario !== 'RECEPCIONISTA') {
            showError('Esta cuenta no es de empresa. Usa el login de usuario.');
            submitBtn.disabled = false;
            submitBtn.textContent = btnOriginalText;
            return;
        }
        
        // Guardar sesión
        saveSession(data);
        
        // Redirigir al home de empresa inmediatamente
        window.location.href = 'home-empresa.html';
        
    } catch (error) {
        console.error('❌ Error en login empresa:', error);
        showError(error.message || 'Error al iniciar sesión. Intenta nuevamente.');
        
        // Rehabilitar botón
        submitBtn.disabled = false;
        submitBtn.textContent = btnOriginalText;
    }
}

/**
 * Protección de ruta - Redirige si ya está autenticado
 */
function checkAuthentication() {
    if (isAuthenticated()) {
        const userData = getCurrentUser();
        
        // ✅ CORREGIDO: Comparar en MAYÚSCULAS
        if (userData && userData.tipo_usuario === 'EMPRESA') {
            window.location.href = 'home-empresa.html';
        } else {
            window.location.href = 'home-usuario.html';
        }
    }
}

// Verificar autenticación al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 Login Empresa inicializado');
    
    // Verificar si ya está autenticado
    checkAuthentication();
});