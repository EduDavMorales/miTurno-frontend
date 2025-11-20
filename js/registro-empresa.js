// ============================================
// REGISTRO DE EMPRESA - Flujo de 2 pasos
// ============================================

let map = null;
let marker = null;
let coordenadasSeleccionadas = null;

async function buscarDireccion() {
    const calle = document.getElementById('regCalle').value.trim();
    const numero = document.getElementById('regNumero').value.trim();
    const ciudad = document.getElementById('regCiudad').value.trim();
    const provincia = document.getElementById('regProvincia').value.trim();
    
    if (!calle || !numero || !ciudad) {
        showError('Completa calle, número y ciudad');
        return;
    }
    
    // MOSTRAR MAPA PRIMERO
    const mapDiv = document.getElementById('map');
    mapDiv.style.display = 'block';
    mapDiv.style.height = '300px';
    mapDiv.style.border = '2px solid red';  // Para ver si existe

    console.log('Div del mapa:', mapDiv);
    
    // CREAR MAPA SI NO EXISTE
    if (!map) {
        map = L.map('map').setView([-34.6037, -58.3816], 13);
        
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(map);
        
        marker = L.marker([-34.6037, -58.3816], { draggable: true }).addTo(map);
        
        marker.on('dragend', function(e) {
            const pos = marker.getLatLng();
            coordenadasSeleccionadas = { latitud: pos.lat, longitud: pos.lng };
            console.log('📍 Coordenadas:', coordenadasSeleccionadas);
        });
        
        coordenadasSeleccionadas = { latitud: -34.6037, longitud: -58.3816 };
        
        // FORZAR RECALCULO ✅
        setTimeout(() => {
            map.invalidateSize();
        }, 100);
        console.log('🗺️ Mapa creado');
    }
    
    // BUSCAR DIRECCIÓN
    const direccion = `${calle} ${numero}, ${ciudad}, ${provincia || 'Buenos Aires'}, Argentina`;
    console.log('🔍 Buscando:', direccion);
    
    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(direccion)}&countrycodes=ar`
        );
        const data = await response.json();
        
        if (data && data.length > 0) {
            const lat = parseFloat(data[0].lat);
            const lng = parseFloat(data[0].lon);
            
            map.setView([lat, lng], 16);
            marker.setLatLng([lat, lng]);
            coordenadasSeleccionadas = { latitud: lat, longitud: lng };
            
            console.log('✅ Encontrada:', coordenadasSeleccionadas);
            showSuccess('Ubicación encontrada');
        } else {
            showError('Dirección no encontrada. Ajusta el marcador');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('Error al buscar');
    }
}

async function registrarEmpresa(event) {
    event.preventDefault();
    
    // Datos personales
    const nombre = document.getElementById('regNombre').value.trim();
    const apellido = document.getElementById('regApellido').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const telefono = document.getElementById('regTelefono').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regRepetirPassword').value;
    
    // Datos empresa
    const nombreEmpresa = document.getElementById('regNombreEmpresa').value.trim();
    const cuit = document.getElementById('regCUIT').value.trim();
    const categoriaId = document.getElementById('regCategoria').value;
    
    // 🔍 DEBUG: Ver qué valor tiene categoriaId
    console.log('🔍 DEBUG categoriaId:', {
        valor: categoriaId,
        tipo: typeof categoriaId,
        vacio: categoriaId === '',
        esNull: categoriaId === null
    });
    
    // Dirección
    const calle = document.getElementById('regCalle').value.trim();
    const numero = document.getElementById('regNumero').value.trim();
    const ciudad = document.getElementById('regCiudad').value.trim();
    const provincia = document.getElementById('regProvincia').value.trim();
    const codigoPostal = document.getElementById('regCodigoPostal').value.trim();
    
    // Validaciones básicas
    if (!nombre || !apellido || !email || !telefono || !password || !confirmPassword) {
        showError('Completa todos los campos obligatorios');
        return;
    }
    
    if (!nombreEmpresa || !cuit || !categoriaId) {
        showError('Completa los datos de la empresa');
        return;
    }
    
    if (!calle || !numero || !ciudad || !provincia) {
        showError('Completa la dirección completa');
        return;
    }
    
    if (!isValidEmail(email)) {
        showError('Email inválido');
        return;
    }
    
    if (password.length < 8) {
        showError('Contraseña debe tener al menos 8 caracteres');
        return;
    }
    
    if (password !== confirmPassword) {
        showError('Las contraseñas no coinciden');
        return;
    }
    
    if (!coordenadasSeleccionadas) {
        showError('Busca la dirección en el mapa');
        return;
    }
    
    // ✅ VALIDACIÓN CRÍTICA: categoria_id
    if (!categoriaId || categoriaId === '' || categoriaId === '0') {
        showError('Por favor selecciona una categoría');
        return;
    }
    
    const categoriaIdNum = parseInt(categoriaId);
    if (isNaN(categoriaIdNum) || categoriaIdNum <= 0) {
        showError('Selecciona una categoría válida');
        console.error('❌ categoria_id inválido:', categoriaId, 'parseado:', categoriaIdNum);
        return;
    }
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const btnOriginalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creando cuenta...';
    
    try {
        console.log('🔐 PASO 1: Registrando usuario...');
        console.log('📦 Datos a enviar:', {
            nombre, 
            apellido, 
            email, 
            telefono,
            tipo_usuario: 'EMPRESA',
            categoria_id: categoriaIdNum  // ✅ Usando variable validada
        });
       
        // PASO 1: Registrar usuario EMPRESA
        const userResponse = await fetch(`${API_CONFIG.BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                nombre: nombre,
                apellido: apellido,
                email: email,
                telefono: telefono,
                password: password,
                tipo_usuario: 'EMPRESA',
                categoria_id: categoriaIdNum  // ✅ Usando variable validada
            })
        });
        
        const userData = await userResponse.json();
        
        // 🔍 DEBUG: Ver toda la respuesta del registro
        console.log('🔍 DEBUG respuesta completa registro:', userData);
        console.log('🔍 DEBUG access_token existe?:', userData.access_token ? 'SÍ' : 'NO');
        console.log('🔍 DEBUG access_token valor:', userData.access_token);
        
        let usuarioId = null;
        let yaExistia = false;
        
        if (!userResponse.ok) {
            // ⚠️ Si el email ya está registrado, continuar con login
            if (userResponse.status === 400 && userData.detail && userData.detail.includes('already registered')) {
                console.log('⚠️ Usuario ya existe, continuando con login...');
                yaExistia = true;
            } else {
                console.error('❌ Error en registro usuario:', userData);
                throw new Error(userData.detail || 'Error al crear usuario');
            }
        } else {
            usuarioId = userData.usuario_id;
            console.log('✅ Usuario creado:', usuarioId);
        }
        
        // 🔐 PASO 1.5: Login automático para obtener token
        console.log('🔑 PASO 1.5: Haciendo login automático...');
        
        const loginResponse = await fetch(`${API_CONFIG.BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                email: email,
                password: password
            })
        });
        
        const loginData = await loginResponse.json();
        
        if (!loginResponse.ok) {
            throw new Error(loginData.detail || 'Error al autenticar');
        }
        
        // Si el usuario ya existía, obtener su ID del login
        // TAMBIÉN si el registro no devolvió usuario_id
        if (yaExistia || !usuarioId) {
            // El ID está dentro de loginData.usuario
            usuarioId = loginData.usuario?.usuario_id || loginData.usuario?.id;
            console.log('🔍 DEBUG usuario_id extraído del login:', usuarioId);
        }
        
        console.log('✅ Token obtenido');
        console.log('🏢 PASO 2: Creando empresa...');
        
        // ⚠️ VALIDACIÓN CRÍTICA: Verificar que tenemos usuario_id
        if (!usuarioId) {
            console.error('❌ CRÍTICO: No se pudo obtener usuario_id');
            console.error('❌ userData:', userData);
            console.error('❌ loginData:', loginData);
            console.error('❌ loginData.usuario:', loginData.usuario);
            throw new Error('No se pudo obtener el ID del usuario. Intenta de nuevo.');
        }
        
        // 🔍 DEBUG: Verificar que tenemos todo
        console.log('🔍 DEBUG datos para crear empresa:', {
            usuario_id: usuarioId,
            categoria_id: categoriaIdNum,
            tiene_token: !!loginData.access_token
        });
        
        // 🔍 DEBUG: Ver el body completo que se va a enviar
        const empresaBody = {
            usuario_id: usuarioId,  // ✅ Usar la variable que ya tiene el ID correcto
            categoria_id: categoriaIdNum,  // ✅ Usando variable validada
            razon_social: nombreEmpresa,
            cuit: cuit,
            direccion: {
                calle: calle,
                numero: numero,
                ciudad: ciudad,
                provincia: provincia,
                codigo_postal: codigoPostal || "",
                pais: "Argentina"
            },
            latitud: coordenadasSeleccionadas.latitud,
            longitud: coordenadasSeleccionadas.longitud,
            descripcion: `Empresa ${nombreEmpresa}`,
            duracion_turno_minutos: 60
        };
        
        console.log('🔍 DEBUG body completo a enviar:', JSON.stringify(empresaBody, null, 2));
        
        // PASO 2: Crear empresa
        const empresaResponse = await fetch(`${API_CONFIG.BASE_URL}/api/v1/empresas`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${loginData.access_token}`  // ✅ Usar token del login
            },
            body: JSON.stringify(empresaBody)
        });
        
        const empresaData = await empresaResponse.json();
        
        if (!empresaResponse.ok) {
            console.error('❌ Error en creación empresa - Status:', empresaResponse.status);
            console.error('❌ Error en creación empresa - Response:', empresaData);
            console.error('❌ Error detallado:', JSON.stringify(empresaData, null, 2));
            throw new Error(empresaData.detail || JSON.stringify(empresaData) || 'Error al crear empresa');
        }
        
        console.log('✅ Empresa creada:', empresaData.empresa_id);
        
        showSuccess('Empresa creada exitosamente');
        
        setTimeout(() => {
            window.location.href = 'login-empresa.html';
        }, 1500);
        
    } catch (error) {
        console.error('❌ Error:', error);
        showError(error.message || 'Error al crear la empresa');
        
        submitBtn.disabled = false;
        submitBtn.textContent = btnOriginalText;
    }
}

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

// Cargar categorías y configurar
document.addEventListener('DOMContentLoaded', async () => {
    console.log('📄 Registro Empresa inicializado');
    
    checkAuthentication();
    
    // Cargar categorías
    await cargarCategorias();
});

// ============================================
// FUNCIONES PARA CATEGORÍAS
// ============================================

/**
 * Cargar categorías en el select
 */
async function cargarCategorias() {
    const select = document.getElementById('regCategoria');
    if (!select) {
        console.error('❌ No se encontró el select de categorías');
        return;
    }
    
    try {
        console.log('🔄 Cargando categorías...');
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/v1/categorias`);
        
        if (!response.ok) {
            throw new Error('Error al cargar categorías');
        }
        
        const categorias = await response.json();
        
        // Limpiar opciones existentes
        select.innerHTML = '<option value="">Selecciona una categoría</option>';
        
        categorias.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id || cat.categoria_id;
            option.textContent = cat.nombre;
            select.appendChild(option);
        });
        
        console.log('✅ Categorías cargadas:', categorias.length);
        
    } catch (error) {
        console.error('❌ Error cargando categorías:', error);
        showError('No se pudieron cargar las categorías. Recarga la página.');
    }
}

/**
 * Abrir modal para crear nueva categoría
 */
function abrirModalCategoria() {
    const modal = document.getElementById('modalNuevaCategoria');
    if (modal) {
        modal.style.display = 'flex';
        document.getElementById('nombreCategoria').focus();
    } else {
        console.error('❌ No se encontró el modal. Asegúrate de agregarlo al HTML.');
        showError('Modal no disponible. Contacta al administrador.');
    }
}

/**
 * Cerrar modal de categoría
 */
function cerrarModalCategoria() {
    const modal = document.getElementById('modalNuevaCategoria');
    if (modal) {
        modal.style.display = 'none';
        document.getElementById('formNuevaCategoria').reset();
    }
}

/**
 * Crear nueva categoría (endpoint público sin auth)
 */
async function crearNuevaCategoria(event) {
    event.preventDefault();
    
    const nombre = document.getElementById('nombreCategoria').value.trim();
    const descripcion = document.getElementById('descripcionCategoria').value.trim();
    
    if (!nombre) {
        showError('El nombre de la categoría es obligatorio');
        return;
    }
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const btnOriginalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creando...';
    
    try {
        console.log('🆕 Creando nueva categoría:', nombre);
        
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/v1/categorias`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nombre: nombre,
                descripcion: descripcion || `Categoría de ${nombre}`,
                activa: true
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al crear categoría');
        }
        
        const nuevaCategoria = await response.json();
        console.log('✅ Categoría creada:', nuevaCategoria);
        
        // Cerrar modal
        cerrarModalCategoria();
        
        // Recargar categorías
        await cargarCategorias();
        
        // Seleccionar automáticamente la nueva categoría
        const select = document.getElementById('regCategoria');
        if (select && nuevaCategoria.id) {
            select.value = nuevaCategoria.id;
        }
        
        showSuccess(`Categoría "${nombre}" creada exitosamente`);
        
    } catch (error) {
        console.error('❌ Error creando categoría:', error);
        showError(error.message || 'Error al crear la categoría');
        
        submitBtn.disabled = false;
        submitBtn.textContent = btnOriginalText;
    }
}

// Cerrar modal al hacer click fuera
window.addEventListener('click', function(event) {
    const modal = document.getElementById('modalNuevaCategoria');
    if (event.target === modal) {
        cerrarModalCategoria();
    }
});