// ============================================
// REGISTRO DE USUARIO - Integrado con Backend
// ============================================

/**
 * Maneja el registro de nuevo usuario
 */
async function registrarUsuario(event) {
    event.preventDefault();
    
    // Obtener valores del formulario
    const nombre = document.getElementById('regNombre').value.trim();
    const apellido = document.getElementById('regApellido').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const telefono = document.getElementById('regTelefono').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regRepetirPassword').value;
    
    // Validaciones básicas
    if (!nombre || !email || !telefono || !password || !confirmPassword) {
        showError('Por favor completa todos los campos');
        return;
    }
    
    if (!isValidEmail(email)) {
        showError('Por favor ingresa un email válido');
        return;
    }
    
    if (!isValidPhone(telefono)) {
        showError('Por favor ingresa un teléfono válido (ej: 1123456789)');
        return;
    }
    
    if (password.length < 8) {
        showError('La contraseña debe tener al menos 8 caracteres');
        return;
    }
    
    if (password !== confirmPassword) {
        showError('Las contraseñas no coinciden');
        return;
    }
    
    // Deshabilitar botón de submit
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const btnOriginalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creando cuenta...';
    
    try {
        console.log('📝 Intentando registrar usuario:', email);
        
        // Preparar datos para el backend
        const userData = {
            nombre: nombre,
            apellido: apellido,
            email: email,
            telefono: telefono,
            password: password,
            tipo_usuario: 'CLIENTE'  // Por defecto es cliente
        };
        
        // Hacer petición al backend
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            // Manejar errores específicos
            let errorMsg = 'Error al crear la cuenta';
            
            if (response.status === 400) {
                if (data.detail && data.detail.includes('email')) {
                    errorMsg = 'Este email ya está registrado';
                } else {
                    errorMsg = data.detail || 'Datos inválidos';
                }
            } else if (data.detail) {
                errorMsg = data.detail;
            }
            
            throw new Error(errorMsg);
        }
        
        console.log('✅ Registro exitoso:', data);
        
        // Redirigir al login inmediatamente
        window.location.href = 'login-usuario.html';
        
    } catch (error) {
        console.error('❌ Error en registro:', error);
        showError(error.message || 'Error al crear la cuenta. Intenta nuevamente.');
        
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
        
        if (userData && userData.tipo_usuario === 'empresa') {
            window.location.href = 'home-empresa.html';
        } else {
            window.location.href = 'home-usuario.html';
        }
    }
}

// Verificar autenticación al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 Registro Usuario inicializado');
    
    // Verificar si ya está autenticado
    checkAuthentication();
});