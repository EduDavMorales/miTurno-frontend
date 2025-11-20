// ============================================
// LOGIN DE USUARIO - Integrado con Backend
// ============================================

/**
 * Maneja el login de usuario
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
        
        console.log('🔐 Intentando login con:', email);
        console.log('📦 Datos enviados:', loginData);
        
        // Hacer petición al backend
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginData)
        });
        
        console.log('📊 Status de respuesta:', response.status);
        
        const data = await response.json();
        console.log('📄 Respuesta del servidor:', data);
        
        if (!response.ok) {
            // Manejar errores específicos
            let errorMsg = 'Error al iniciar sesión';
            
            console.error('❌ Error del backend:', data);
            
            if (response.status === 401) {
                errorMsg = 'Email o contraseña incorrectos';
            } else if (response.status === 404) {
                errorMsg = 'Usuario no encontrado';
            } else if (response.status === 422) {
                // Error de validación
                if (data.detail && Array.isArray(data.detail)) {
                    // FastAPI retorna errores de validación en un array
                    errorMsg = data.detail.map(err => err.msg).join(', ');
                } else if (data.detail) {
                    errorMsg = data.detail;
                } else {
                    errorMsg = 'Datos inválidos. Verifica el formato.';
                }
            } else if (data.detail) {
                errorMsg = data.detail;
            }
            
            throw new Error(errorMsg);
        }
        
        console.log('✅ Login exitoso:', data);
        
        // Guardar sesión
        saveSession(data);
        
        // Redirección inmediata según tipo de usuario
        const userData = getCurrentUser();
        
        if (userData && userData.tipo_usuario === 'empresa') {
            window.location.href = 'home-empresa.html';
        } else {
            window.location.href = 'home-usuario.html';
        }
        
    } catch (error) {
        console.error('❌ Error en login:', error);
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
        
        if (userData && userData.tipo_usuario === 'empresa') {
            window.location.href = 'home-empresa.html';
        } else {
            window.location.href = 'home-usuario.html';
        }
    }
}

// Verificar autenticación al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 Login Usuario inicializado');
    
    // Verificar si ya está autenticado
    checkAuthentication();
});

// Olvidaste contraseña
document.querySelector('.forgot-password')?.addEventListener('click', (e) => {
    e.preventDefault();
    
    // Crear modal
    const modal = document.createElement('div');
    modal.innerHTML = `
        <div style="position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center">
            <div style="background:white;padding:30px;border-radius:12px;max-width:400px;width:90%;box-shadow:0 4px 20px rgba(0,0,0,0.3)">
                <h3 style="margin:0 0 10px;color:#333">Recuperar contraseña</h3>
                <p style="margin:0 0 20px;color:#666;font-size:14px">Ingresa tu email y te enviaremos un link para restablecer tu contraseña.</p>
                <input type="email" id="forgotEmail" placeholder="tu@email.com" style="width:100%;padding:12px;border:1px solid #ddd;border-radius:8px;margin-bottom:15px;box-sizing:border-box">
                <div style="display:flex;gap:10px">
                    <button id="cancelBtn" style="flex:1;padding:12px;border:1px solid #ddd;border-radius:8px;background:white;cursor:pointer">Cancelar</button>
                    <button id="sendBtn" style="flex:1;padding:12px;border:none;border-radius:8px;background:#c41e3a;color:white;cursor:pointer">Enviar</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // Eventos
    modal.querySelector('#cancelBtn').onclick = () => modal.remove();
    modal.querySelector('#sendBtn').onclick = async () => {
        const email = modal.querySelector('#forgotEmail').value.trim();
        if (!email || !isValidEmail(email)) {
            showError('Ingresa un email válido');
            return;
        }
        
        try {
            await fetch(`${API_CONFIG.BASE_URL}/api/auth/forgot-password`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({email})
            });
            modal.remove();
            showSuccess('Email enviado. Revisa tu bandeja');
        } catch {
            showError('Error al enviar email');
        }
    };
    
    // Focus automático
    modal.querySelector('#forgotEmail').focus();
});

// Google OAuth
document.querySelector('.google-login-btn')?.addEventListener('click', async () => {
    try {
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/google/url`);
        const data = await response.json();
        window.location.href = data.authorization_url;
    } catch (error) {
        showError('Error con Google OAuth');
    }
});

// Crear cuenta - ya está en el HTML con href correcto