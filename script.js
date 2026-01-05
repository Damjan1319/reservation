// ============================================
// AUTHENTICATION & SESSION MANAGEMENT
// ============================================

// Default admin credentials (in production, this should be hashed)
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin123';

// Application State
let currentUser = null;
let currentUserType = null; // 'admin' or 'cafe'
let selectedTableType = null;
let tables = [];
let tableCounter = 0;
let currentTableId = null;

// Check if user is logged in
function checkSession() {
    const session = localStorage.getItem('currentSession');
    if (session) {
        const sessionData = JSON.parse(session);
        currentUser = sessionData.username;
        currentUserType = sessionData.type;
        showApp();
        initializeApp();
    } else {
        showLogin();
    }
}

// Login function
function login(username, password, userType) {
    if (userType === 'admin') {
        if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
            currentUser = username;
            currentUserType = 'admin';
            saveSession();
            showApp();
            initializeApp();
            return true;
        }
        return false;
    } else {
        // Cafe login
        const cafes = getCafes();
        const cafe = cafes.find(c => c.username === username && c.password === password);
        if (cafe) {
            currentUser = cafe.id;
            currentUserType = 'cafe';
            saveSession();
            showApp();
            initializeApp();
            return true;
        }
        return false;
    }
}

// Save session
function saveSession() {
    const session = {
        username: currentUser,
        type: currentUserType
    };
    localStorage.setItem('currentSession', JSON.stringify(session));
}

// Logout
function logout() {
    currentUser = null;
    currentUserType = null;
    localStorage.removeItem('currentSession');
    showLogin();
}

// Show/Hide screens
function showLogin() {
    document.getElementById('loginContainer').style.display = 'flex';
    document.getElementById('appContainer').style.display = 'none';
}

function showApp() {
    document.getElementById('loginContainer').style.display = 'none';
    document.getElementById('appContainer').style.display = 'flex';
    updateUserInfo();
}

function updateUserInfo() {
    const userInfo = document.getElementById('userInfo');
    if (currentUserType === 'admin') {
        userInfo.textContent = 'Admin';
        document.getElementById('headerControls').innerHTML = '<button class="btn btn-primary" id="adminPanelBtn">Admin Panel</button>';
        document.getElementById('adminPanelBtn').addEventListener('click', openAdminPanel);
    } else {
        const cafes = getCafes();
        const cafe = cafes.find(c => c.id === currentUser);
        userInfo.textContent = cafe ? cafe.name : 'Kafić';
        document.getElementById('headerControls').innerHTML = `
            <button class="btn btn-primary" id="saveLayoutBtn">Sačuvaj Raspored</button>
            <button class="btn btn-secondary" id="clearLayoutBtn">Obriši Raspored</button>
        `;
        attachTableControls();
    }
}

// ============================================
// TOAST NOTIFICATION SYSTEM
// ============================================

function showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: '✓',
        error: '✕',
        warning: '!',
        info: 'i'
    };
    
    toast.innerHTML = `
        <div class="toast-icon">${icons[type] || icons.info}</div>
        <div class="toast-message">${message}</div>
        <button class="toast-close">&times;</button>
    `;
    
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => {
        removeToast(toast);
    });
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        removeToast(toast);
    }, 4000);
}

function removeToast(toast) {
    toast.classList.add('fade-out');
    setTimeout(() => {
        toast.remove();
    }, 300);
}

// ============================================
// CONFIRM DIALOG
// ============================================

function showConfirm(message, onConfirm, onCancel) {
    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 400px;">
            <h2 style="margin-bottom: 15px;">Potvrda</h2>
            <p style="margin-bottom: 25px; color: #2c3e50; line-height: 1.6;">${message}</p>
            <div class="form-actions">
                <button class="btn btn-primary" id="confirmYes">Da</button>
                <button class="btn btn-secondary" id="confirmNo">Ne</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('#confirmYes').addEventListener('click', () => {
        if (onConfirm) onConfirm();
        modal.remove();
    });
    
    modal.querySelector('#confirmNo').addEventListener('click', () => {
        if (onCancel) onCancel();
        modal.remove();
    });
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            if (onCancel) onCancel();
            modal.remove();
        }
    });
}

// ============================================
// CAFE MANAGEMENT (Admin)
// ============================================

function getCafes() {
    const data = localStorage.getItem('cafes');
    return data ? JSON.parse(data) : [];
}

function saveCafes(cafes) {
    localStorage.setItem('cafes', JSON.stringify(cafes));
}

function createCafe(name, username, password) {
    const cafes = getCafes();
    const cafeId = 'cafe_' + Date.now();
    const newCafe = {
        id: cafeId,
        name: name,
        username: username,
        password: password
    };
    cafes.push(newCafe);
    saveCafes(cafes);
    return newCafe;
}

function deleteCafe(cafeId) {
    const cafes = getCafes();
    const filtered = cafes.filter(c => c.id !== cafeId);
    saveCafes(filtered);
    // Delete cafe data
    localStorage.removeItem(`tableLayout_${cafeId}`);
    localStorage.removeItem(`tableCounter_${cafeId}`);
    localStorage.removeItem(`tableReservations_${cafeId}`);
}

// ============================================
// ADMIN PANEL
// ============================================

function openAdminPanel() {
    const modal = document.getElementById('adminPanelModal');
    modal.classList.add('show');
    loadCafesList();
}

function closeAdminPanel() {
    const modal = document.getElementById('adminPanelModal');
    modal.classList.remove('show');
}

function loadCafesList() {
    const cafesList = document.getElementById('cafesList');
    const cafes = getCafes();
    
    if (cafes.length === 0) {
        cafesList.innerHTML = '<p style="color: #95a5a6;">Nema kreiranih kafića</p>';
        return;
    }
    
    cafesList.innerHTML = cafes.map(cafe => `
        <div class="cafe-item">
            <div class="cafe-item-info">
                <div class="cafe-item-name">${cafe.name}</div>
                <div class="cafe-item-username">Korisničko ime: ${cafe.username}</div>
            </div>
            <div class="cafe-item-actions">
                <button class="btn btn-danger" onclick="deleteCafeHandler('${cafe.id}')">Obriši</button>
            </div>
        </div>
    `).join('');
}

function deleteCafeHandler(cafeId) {
    showConfirm('Da li ste sigurni da želite da obrišete ovaj kafić? Ovo će obrisati sve podatke kafića!', () => {
        deleteCafe(cafeId);
        loadCafesList();
        showToast('Kafić je uspešno obrisan', 'success');
    });
}

// Make deleteCafeHandler global
window.deleteCafeHandler = deleteCafeHandler;

// ============================================
// TABLE MANAGEMENT (Multi-tenant)
// ============================================

function getStorageKey(key) {
    return `${key}_${currentUser}`;
}

function saveLayout() {
    localStorage.setItem(getStorageKey('tableLayout'), JSON.stringify(tables));
    localStorage.setItem(getStorageKey('tableCounter'), tableCounter.toString());
}

function loadLayout() {
    const savedLayout = localStorage.getItem(getStorageKey('tableLayout'));
    const savedCounter = localStorage.getItem(getStorageKey('tableCounter'));
    
    if (savedLayout) {
        tables = JSON.parse(savedLayout);
        tableCounter = savedCounter ? parseInt(savedCounter) : 0;
        
        tables.forEach(tableData => {
            createTableElement(tableData);
        });
        
        if (tables.length > 0) {
            const placeholder = mapArea.querySelector('.map-placeholder');
            if (placeholder) {
                placeholder.remove();
            }
        }
    }
}

function createTableElement(tableData) {
    const table = document.createElement('div');
    table.className = `table ${tableData.type}`;
    table.id = tableData.id;
    table.style.left = `${tableData.x}px`;
    table.style.top = `${tableData.y}px`;
    
    const tableNumber = document.createElement('div');
    tableNumber.className = 'table-number';
    tableNumber.textContent = `#${tableData.number}`;
    
    const tableInfo = document.createElement('div');
    tableInfo.className = 'table-info';
    tableInfo.textContent = `${tableData.type.charAt(0).toUpperCase() + tableData.type.slice(1)} Sto`;
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'table-delete';
    deleteBtn.innerHTML = '×';
    deleteBtn.onclick = (e) => {
        e.stopPropagation();
        showConfirm('Da li ste sigurni da želite da obrišete ovaj sto?', () => {
            deleteTable(tableData.id);
            showToast('Sto je uspešno obrisan', 'success');
        });
    };
    
    table.appendChild(tableNumber);
    table.appendChild(tableInfo);
    table.appendChild(deleteBtn);
    
    table.addEventListener('click', (e) => {
        if (e.target !== deleteBtn) {
            openReservationModal(tableData.id, tableData.type, tableData.number);
        }
    });
    
    mapArea.appendChild(table);
}

function createTable(type, x, y) {
    tableCounter++;
    const tableId = `table-${tableCounter}`;
    
    const tableData = {
        id: tableId,
        type: type,
        x: x,
        y: y,
        number: tableCounter
    };
    
    createTableElement(tableData);
    tables.push(tableData);
    
    const placeholder = mapArea.querySelector('.map-placeholder');
    if (placeholder) {
        placeholder.remove();
    }
}

function deleteTable(tableId) {
    const table = document.getElementById(tableId);
    if (table) {
        table.remove();
        tables = tables.filter(t => t.id !== tableId);
        removeReservation(tableId);
        saveLayout();
    }
}

// ============================================
// RESERVATION MANAGEMENT
// ============================================

function getReservations() {
    const data = localStorage.getItem(getStorageKey('tableReservations'));
    return data ? JSON.parse(data) : {};
}

function saveReservation(reservation) {
    const reservations = getReservations();
    reservations[reservation.tableId] = reservation;
    localStorage.setItem(getStorageKey('tableReservations'), JSON.stringify(reservations));
}

function getReservation(tableId) {
    const reservations = getReservations();
    return reservations[tableId] || null;
}

function removeReservation(tableId) {
    const reservations = getReservations();
    delete reservations[tableId];
    localStorage.setItem(getStorageKey('tableReservations'), JSON.stringify(reservations));
}

function updateTableDisplay(tableId, reservation) {
    const table = document.getElementById(tableId);
    if (!table) return;
    
    const existingR = table.querySelector('.reservation-r');
    if (existingR) {
        existingR.remove();
    }
    
    if (reservation) {
        table.classList.add('reserved');
        const rBadge = document.createElement('div');
        rBadge.className = 'reservation-r';
        rBadge.textContent = 'R';
        table.appendChild(rBadge);
    } else {
        table.classList.remove('reserved');
    }
}

function loadReservations() {
    const reservations = getReservations();
    Object.keys(reservations).forEach(tableId => {
        const reservation = reservations[tableId];
        if (document.getElementById(tableId)) {
            updateTableDisplay(tableId, reservation);
        }
    });
}

function checkExpiredReservations() {
    if (currentUserType !== 'cafe') return;
    
    const reservations = getReservations();
    const today = new Date().toISOString().split('T')[0];
    let expiredCount = 0;
    
    Object.keys(reservations).forEach(tableId => {
        const reservation = reservations[tableId];
        if (reservation.date < today) {
            removeReservation(tableId);
            const table = document.getElementById(tableId);
            if (table) {
                updateTableDisplay(tableId, null);
            }
            expiredCount++;
        }
    });
    
    if (expiredCount > 0) {
        showToast(`${expiredCount} rezervacija je automatski obrisano (istekao datum)`, 'info');
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

// Login
const loginForm = document.getElementById('loginForm');
const loginTabs = document.querySelectorAll('.login-tab');
let currentLoginTab = 'cafe';

loginTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        loginTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentLoginTab = tab.dataset.tab;
    });
});

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (login(username, password, currentLoginTab)) {
        showToast('Uspešno ste se prijavili', 'success');
    } else {
        showToast('Pogrešno korisničko ime ili lozinka', 'error');
    }
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
    logout();
    showToast('Uspešno ste se odjavili', 'info');
});

// Admin Panel
document.getElementById('closeAdminModal').addEventListener('click', closeAdminPanel);
document.getElementById('createCafeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cafeName').value;
    const username = document.getElementById('cafeUsername').value;
    const password = document.getElementById('cafePassword').value;
    
    const cafes = getCafes();
    if (cafes.find(c => c.username === username)) {
        showToast('Korisničko ime već postoji', 'error');
        return;
    }
    
    createCafe(name, username, password);
    showToast('Kafić je uspešno kreiran', 'success');
    document.getElementById('createCafeForm').reset();
    loadCafesList();
});

// Table Controls
function attachTableControls() {
    document.getElementById('saveLayoutBtn').addEventListener('click', () => {
        saveLayout();
        showToast('Raspored je uspešno sačuvan', 'success');
    });
    
    document.getElementById('clearLayoutBtn').addEventListener('click', () => {
        showConfirm('Da li ste sigurni da želite da obrišete ceo raspored stolova? Ovo će obrisati i sve rezervacije!', () => {
            tables = [];
            tableCounter = 0;
            mapArea.innerHTML = '<p class="map-placeholder">Klikni na tip stola sa strane, pa klikni ovde da ga postaviš</p>';
            localStorage.removeItem(getStorageKey('tableLayout'));
            localStorage.removeItem(getStorageKey('tableCounter'));
            localStorage.removeItem(getStorageKey('tableReservations'));
            showToast('Raspored je uspešno obrisan', 'success');
        });
    });
}

// Table Type Selection
const tableTypeItems = document.querySelectorAll('.table-type-item');
tableTypeItems.forEach(item => {
    item.addEventListener('click', () => {
        tableTypeItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        selectedTableType = item.dataset.type;
    });
});

// Map Click/Touch
const mapArea = document.getElementById('mapArea');
let touchStartTime = 0;
let touchStartPos = null;

function handleMapClick(e) {
    if (currentUserType !== 'cafe') return;
    if (!selectedTableType) {
        showToast('Molimo izaberite tip stola sa strane!', 'warning');
        return;
    }

    if (e.target === mapArea || e.target.classList.contains('map-placeholder')) {
        const rect = mapArea.getBoundingClientRect();
        const x = e.clientX - rect.left - 20;
        const y = e.clientY - rect.top - 20;

        createTable(selectedTableType, x, y);
        saveLayout();
    }
}

function handleMapTouch(e) {
    if (currentUserType !== 'cafe') return;
    if (!selectedTableType) {
        showToast('Molimo izaberite tip stola sa strane!', 'warning');
        return;
    }

    if (e.target === mapArea || e.target.classList.contains('map-placeholder')) {
        e.preventDefault();
        const touch = e.changedTouches[0];
        const rect = mapArea.getBoundingClientRect();
        const x = touch.clientX - rect.left - 20;
        const y = touch.clientY - rect.top - 20;

        createTable(selectedTableType, x, y);
        saveLayout();
    }
}

mapArea.addEventListener('touchstart', (e) => {
    touchStartTime = Date.now();
    if (e.touches.length === 1) {
        const touch = e.touches[0];
        touchStartPos = { x: touch.clientX, y: touch.clientY };
    }
});

mapArea.addEventListener('touchend', (e) => {
    const touchEndTime = Date.now();
    const timeDiff = touchEndTime - touchStartTime;
    
    if (timeDiff < 300 && touchStartPos) {
        const touch = e.changedTouches[0];
        const distance = Math.sqrt(
            Math.pow(touch.clientX - touchStartPos.x, 2) + 
            Math.pow(touch.clientY - touchStartPos.y, 2)
        );
        
        if (distance < 10) {
            handleMapTouch(e);
        }
    }
    
    touchStartPos = null;
});

mapArea.addEventListener('click', handleMapClick);

// Reservation Modal
const reservationModal = document.getElementById('reservationModal');
const reservationForm = document.getElementById('reservationForm');
const closeModal = document.getElementById('closeModal');
const cancelReservation = document.getElementById('cancelReservation');
const deleteReservation = document.getElementById('deleteReservation');

function openReservationModal(tableId, type, number) {
    if (currentUserType !== 'cafe') return;
    currentTableId = tableId;
    const reservation = getReservation(tableId);
    
    document.getElementById('tableInfo').value = `${type.charAt(0).toUpperCase() + type.slice(1)} Sto #${number}`;
    document.getElementById('firstName').value = reservation ? reservation.firstName : '';
    document.getElementById('lastName').value = reservation ? reservation.lastName : '';
    document.getElementById('phone').value = reservation ? reservation.phone : '';
    document.getElementById('reservationDate').value = reservation ? reservation.date : '';
    
    deleteReservation.style.display = reservation ? 'block' : 'none';
    
    reservationModal.classList.add('show');
}

function closeReservationModal() {
    reservationModal.classList.remove('show');
    currentTableId = null;
    reservationForm.reset();
}

closeModal.addEventListener('click', closeReservationModal);
cancelReservation.addEventListener('click', closeReservationModal);

reservationForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    if (!currentTableId || currentUserType !== 'cafe') return;
    
    const reservation = {
        tableId: currentTableId,
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        phone: document.getElementById('phone').value,
        date: document.getElementById('reservationDate').value
    };
    
    saveReservation(reservation);
    updateTableDisplay(currentTableId, reservation);
    closeReservationModal();
    showToast('Rezervacija je uspešno sačuvana', 'success');
});

deleteReservation.addEventListener('click', () => {
    if (!currentTableId || currentUserType !== 'cafe') return;
    
    showConfirm('Da li ste sigurni da želite da obrišete rezervaciju?', () => {
        removeReservation(currentTableId);
        updateTableDisplay(currentTableId, null);
        closeReservationModal();
        showToast('Rezervacija je uspešno obrisana', 'success');
    });
});

// ============================================
// INITIALIZATION
// ============================================

function initializeApp() {
    if (currentUserType === 'cafe') {
        tables = [];
        tableCounter = 0;
        mapArea.innerHTML = '<p class="map-placeholder">Klikni na tip stola sa strane, pa klikni ovde da ga postaviš</p>';
        loadLayout();
        loadReservations();
        checkExpiredReservations();
        setInterval(checkExpiredReservations, 60000);
    }
}

// Start app
checkSession();
