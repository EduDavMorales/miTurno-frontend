// ============================================
// MAIN.JS - Funcionalidades generales del sitio
// ============================================

/**
 * Verifica si el usuario está autenticado
 * Si no lo está, redirige al login
 */
function requireAuth() {
    if (!isAuthenticated()) {
        // Detectar si es página de empresa o usuario
        const isEmpresaPage = window.location.pathname.includes('empresa');
        
        if (isEmpresaPage) {
            window.location.href = 'login-empresa.html';
        } else {
            window.location.href = 'login-usuario.html';
        }
    }
}

/**
 * Muestra información del usuario en el DOM
 */
function displayUserInfo() {
    const userData = getCurrentUser();
    
    if (!userData) {
        console.log('No hay datos de usuario');
        return;
    }
    
    console.log('✅ Usuario autenticado:', userData.nombre, userData.email);
    
    // Actualizar el nombre del usuario en el menú si existe un elemento para ello
    const userNameElement = document.getElementById('userName');
    if (userNameElement) {
        userNameElement.textContent = userData.nombre;
    }
}

/**
 * Inicializa los event listeners para los menús desplegables
 */
function initializeMenus() {
    // Menú de usuario (hamburguesa)
    const userMenuBtn = document.querySelector('.user-menu-dropdown-btn');
    const userDropdown = document.querySelector('.user-dropdown-content');
    
    if (userMenuBtn && userDropdown) {
        userMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
            
            // Cerrar el otro menú si está abierto
            const profileDropdown = document.querySelector('.dropdown-content');
            if (profileDropdown) {
                profileDropdown.classList.remove('show');
            }
        });
    }
    
    // Menú de perfil
    const profileBtn = document.querySelector('.profile-dropdown-btn');
    const profileDropdown = document.querySelector('.dropdown-content');
    
    if (profileBtn && profileDropdown) {
        profileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            profileDropdown.classList.toggle('show');
            
            // Cerrar el otro menú si está abierto
            if (userDropdown) {
                userDropdown.classList.remove('show');
            }
        });
    }
    
    // Cerrar menús al hacer click fuera
    document.addEventListener('click', () => {
        if (userDropdown) userDropdown.classList.remove('show');
        if (profileDropdown) profileDropdown.classList.remove('show');
    });
}

/**
 * Inicializa la búsqueda (placeholder por ahora)
 */
async function initializeSearch() {
    const searchInput = document.querySelector('.nav-search-input');
    
    if (searchInput) {
        searchInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                const query = searchInput.value.trim();
                if (!query) return;
                
                try {
                    const response = await fetch(`${API_CONFIG.BASE_URL}/api/v1/empresas?activa=true&limit=100`);
                    const empresas = await response.json();
                    
                    const resultados = empresas.filter(e => 
                        e.nombre_empresa?.toLowerCase().includes(query.toLowerCase())
                    );
                    
                    console.log('🔍 Encontradas:', resultados);
                    alert(`Encontradas ${resultados.length} empresas con "${query}"`);
                    
                } catch (error) {
                    showError('Error en búsqueda');
                }
            }
        });
    }
}


/**
 * Inicializa las categorías, incluyendo el header de autenticación.
 */
// Cargar categorías desde la BD
async function initializeCategories() {
    // Mapeo de categorías a imágenes
    const imageMap = {
        'Salud': 'Frame 9.png',
        'Cuidado Personal': 'Frame 10.png',
        'Belleza': 'Frame 10.png',
        'Automotriz': 'Frame 11.png',
        'Mecánica': 'Frame 11.png',
        'Mascotas': 'Frame 12.png',
        'Hogar': 'Frame 13.png',
        'Tecnología': 'Frame 14.png',
        'Entretenimiento': 'Frame 15.png',
        'Gastronomía': 'Frame 16.png',
        'Deporte': 'Frame 17.png',
        'Deportes': 'Frame 17.png',
        'Educación': 'Frame 18.png'
    };
    
    try {
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/v1/categorias`);
        const categorias = await response.json();
        
        const grid = document.querySelector('.categories-grid');
        if (!grid) return;
        
        grid.innerHTML = categorias.map(cat => {
            // Buscar imagen que coincida con el nombre
            const imgKey = Object.keys(imageMap).find(key => 
                cat.nombre.toLowerCase().includes(key.toLowerCase())
            );
            const imagen = imgKey ? imageMap[imgKey] : 'Frame 14.png'; // default
            
            return `
                <a href="#" class="category-item" data-id="${cat.id}">
                    <span>${cat.nombre}</span>
                    <div class="category-icon">
                        <img src="../img/${imagen}" alt="${cat.nombre}">
                    </div>
                </a>
            `;
        }).join('');
        
        // Re-attach listeners
        grid.querySelectorAll('.category-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('📂 Categoría ID:', item.dataset.id);
            });
        });
        
    } catch (error) {
        console.error('Error:', error);
    }
}

// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 Main.js inicializado');
    
    // Verificar autenticación en páginas protegidas
    const isProtectedPage = window.location.pathname.includes('home-');
    
    if (isProtectedPage) {
        requireAuth();
        displayUserInfo();
    }
    
    // Inicializar funcionalidades
    initializeMenus();
    initializeSearch();
    initializeCategories();
});