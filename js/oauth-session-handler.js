// ============================================
// SESSION HANDLER - Para home-usuario.html
// ============================================
// Este script debe cargarse ANTES que cualquier otro script

(function() {
    console.log('🔍 Verificando sesión OAuth...');
    
    // Verificar si hay datos de sesión en la URL
    const urlParams = new URLSearchParams(window.location.search);
    const sessionParam = urlParams.get('session');
    
    if (sessionParam) {
        try {
            console.log('📦 Datos de sesión encontrados en URL, procesando...');
            
            // Decodificar datos
            const sessionData = JSON.parse(atob(sessionParam));
            console.log('✅ Datos decodificados:', sessionData);
            
            // Guardar en localStorage
            if (sessionData.access_token) {
                localStorage.setItem('access_token', sessionData.access_token);
            }
            
            if (sessionData.refresh_token) {
                localStorage.setItem('refresh_token', sessionData.refresh_token);
            }
            
            if (sessionData.usuario) {
                localStorage.setItem('user_data', JSON.stringify(sessionData.usuario));
                localStorage.setItem('user_type', sessionData.usuario.tipo_usuario);
            }
            
            console.log('✅ Sesión guardada en localStorage');
            
            // Limpiar URL (remover parámetro session por seguridad)
            const cleanUrl = window.location.pathname;
            window.history.replaceState({}, document.title, cleanUrl);
            console.log('🧹 URL limpiada');
            
        } catch (error) {
            console.error('❌ Error procesando sesión de OAuth:', error);
        }
    } else {
        console.log('ℹ️ No hay datos de sesión en URL, sesión normal');
    }
})();