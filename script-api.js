// Import API functions
import * as API from './api.js?v=17';

// ============================================
// AUTHENTICATION & SESSION MANAGEMENT
// ============================================

// Application State
let currentUser = null;
let currentUserType = null;
let currentUserRole = null; // 'kafic' or 'sport'
let selectedTableType = null;
let selectedCourtType = null;
let tables = [];
let courts = [];
let tableCounter = 0;
let courtCounter = 0;
let currentTableId = null;
let currentCourtId = null;
let currentCourtData = null;

// Check if user is logged in
async function checkSession() {
    const token = API.getAuthToken();
    if (token) {
        try {
            const response = await API.verifyToken();
            if (response.success) {
                currentUser = response.user.id;
                currentUserType = response.user.type;
                currentUserRole = response.user.role || 'kafic';
                showApp();
                initializeApp();
            } else {
                showLogin();
            }
        } catch (error) {
            console.error('Session verification failed:', error);
            showLogin();
        }
    } else {
        showLogin();
    }
}

// Login function
async function login(username, password, userType) {
    try {
        let data;
        if (userType === 'admin') {
            data = await API.adminLogin(username, password);
        } else {
            data = await API.cafeLogin(username, password);
        }

        currentUser = data.user.id;
        currentUserType = data.user.type;
        currentUserRole = data.user.role || 'kafic';
        showApp();
        initializeApp();
        return true;
    } catch (error) {
        console.error('Login error:', error);
        return false;
    }
}

// Logout
function logout() {
    currentUser = null;
    currentUserType = null;
    currentUserRole = null;
    API.clearAuthToken();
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

async function updateUserInfo() {
    const userInfo = document.getElementById('userInfo');
    const appTitle = document.getElementById('appTitle');

    const adminDashboard = document.getElementById('adminDashboard');
    const mapArea = document.getElementById('mapArea');

    if (currentUserType === 'admin') {
        userInfo.textContent = 'Admin';
        appTitle.textContent = 'Admin Dashboard';
        document.getElementById('headerControls').innerHTML = '<button class="btn btn-primary" id="adminPanelBtn">Dodaj Profil</button>';
        document.getElementById('adminPanelBtn').addEventListener('click', openAdminPanel);
        // Hide both sidebars for admin
        document.getElementById('cafeSidebar').style.display = 'none';
        document.getElementById('sportSidebar').style.display = 'none';
        // Hide map area and show admin dashboard
        if (mapArea) mapArea.style.display = 'none';
        if (adminDashboard) adminDashboard.style.display = 'flex';
        // Load admin dashboard with small delay to ensure token is set
        setTimeout(() => {
            loadAdminDashboard();
        }, 100);
    } else {
        userInfo.textContent = currentUser?.name || (currentUserRole === 'sport' ? 'Sport' : 'Kafić');
        // Hide admin dashboard and show map area
        if (adminDashboard) adminDashboard.style.display = 'none';
        if (mapArea) mapArea.style.display = 'block';

        if (currentUserRole === 'sport') {
            appTitle.textContent = 'Rezervacije Terena';
            document.getElementById('cafeSidebar').style.display = 'none';
            document.getElementById('sportSidebar').style.display = 'block';
        } else {
            appTitle.textContent = 'Rezervacija Stolova';
            document.getElementById('cafeSidebar').style.display = 'block';
            document.getElementById('sportSidebar').style.display = 'none';
        }

        document.getElementById('headerControls').innerHTML = `
            <button class="btn btn-primary" id="saveLayoutBtn">Sačuvaj Raspored</button>
            <button class="btn btn-secondary" id="clearLayoutBtn">Obriši Raspored</button>
        `;
        attachLayoutControls();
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
// ADMIN PANEL
// ============================================

async function openAdminPanel() {
    const modal = document.getElementById('adminPanelModal');
    modal.classList.add('show');
    await loadCafesList();
}

function closeAdminPanel() {
    const modal = document.getElementById('adminPanelModal');
    modal.classList.remove('show');
}

async function loadCafesList() {
    try {
        const cafesList = document.getElementById('cafesList');
        const cafes = await API.getCafes();

        if (cafes.length === 0) {
            cafesList.innerHTML = '<p style="color: #95a5a6;">Nema kreiranih profila</p>';
            return;
        }

        cafesList.innerHTML = cafes.map(cafe => `
            <div class="cafe-item">
                <div class="cafe-item-info">
                    <div class="cafe-item-name">${cafe.name}</div>
                    <div class="cafe-item-username">Korisničko ime: ${cafe.username}</div>
                    <div class="cafe-item-role ${cafe.role || 'kafic'}">${(cafe.role || 'kafic') === 'sport' ? '🏟️ Sport' : '☕ Kafić'}</div>
                </div>
                <div class="cafe-item-actions">
                    <button class="btn btn-primary btn-small" onclick="openProfileManagement(${cafe.id})">Upravljaj</button>
                    <button class="btn btn-danger btn-small" onclick="deleteCafeHandler('${cafe.id}')">Obriši</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        showToast('Greška pri učitavanju profila', 'error');
    }
}

// ============================================
// ADMIN DASHBOARD
// ============================================

async function loadAdminDashboard() {
    const adminDashboard = document.getElementById('adminDashboard');
    const mapArea = document.getElementById('mapArea');

    if (!adminDashboard || !mapArea) {
        console.error('Admin dashboard or map area element not found');
        return;
    }

    // Hide map area and show admin dashboard
    mapArea.style.display = 'none';
    adminDashboard.style.display = 'flex';

    // Show loading
    const dashboardSummary = document.getElementById('dashboardSummary');
    const dashboardProfiles = document.getElementById('dashboardProfiles');
    if (dashboardSummary) dashboardSummary.innerHTML = '<p class="loading-text">Učitavanje...</p>';
    if (dashboardProfiles) dashboardProfiles.innerHTML = '<p class="loading-text">Učitavanje...</p>';

    try {
        console.log('Loading admin dashboard...');
        const stats = await API.getAdminDashboard();
        console.log('Dashboard stats:', stats);

        // Calculate totals
        let totalPaidAll = 0;
        let totalUnpaidAll = 0;
        stats.forEach(s => {
            totalPaidAll += s.totalPaid || 0;
            totalUnpaidAll += s.totalUnpaid || 0;
        });

        // Update summary cards
        if (dashboardSummary) {
            dashboardSummary.innerHTML = `
                <div class="summary-card total-revenue">
                    <span class="summary-card-label">Ukupan Promet</span>
                    <span class="summary-card-value" id="dashTotalRevenue">${(totalPaidAll + totalUnpaidAll).toLocaleString('sr-RS')} RSD</span>
                </div>
                <div class="summary-card total-paid">
                    <span class="summary-card-label">Ukupno Plaćeno</span>
                    <span class="summary-card-value" id="dashTotalPaid">${totalPaidAll.toLocaleString('sr-RS')} RSD</span>
                </div>
                <div class="summary-card total-unpaid">
                    <span class="summary-card-label">Ukupno Neplaćeno</span>
                    <span class="summary-card-value" id="dashTotalUnpaid">${totalUnpaidAll.toLocaleString('sr-RS')} RSD</span>
                </div>
                <div class="summary-card total-profiles">
                    <span class="summary-card-label">Broj Profila</span>
                    <span class="summary-card-value" id="dashTotalProfiles">${stats.length}</span>
                </div>
            `;
        }

        // Update profiles list
        if (dashboardProfiles) {
            if (stats.length === 0) {
                dashboardProfiles.innerHTML = `
                    <div class="admin-dashboard-empty">
                        <h2>Dobrodošli u Admin Panel</h2>
                        <p>Nemate kreiranih profila. Kliknite na "Dodaj Profil" da kreirate novi.</p>
                    </div>
                `;
            } else {
                dashboardProfiles.innerHTML = stats.map(profile => `
                    <div class="profile-card" onclick="openProfileManagement(${profile.id})">
                        <div class="profile-card-info">
                            <div class="profile-card-name">${profile.name}</div>
                            <span class="profile-card-role ${profile.role || 'kafic'}">${(profile.role || 'kafic') === 'sport' ? '🏟️ Sport' : '☕ Kafić'}</span>
                        </div>
                        <div class="profile-card-stats">
                            ${profile.role === 'sport' ? `
                                <div class="profile-stat">
                                    <span class="stat-value">${profile.courts || 0}</span>
                                    <span class="stat-label">Terena</span>
                                </div>
                                <div class="profile-stat">
                                    <span class="stat-value">${profile.totalReservations || 0}</span>
                                    <span class="stat-label">Rezervacija</span>
                                </div>
                                <div class="profile-stat paid">
                                    <span class="stat-value">${(profile.totalPaid || 0).toLocaleString('sr-RS')}</span>
                                    <span class="stat-label">Plaćeno</span>
                                </div>
                                <div class="profile-stat unpaid">
                                    <span class="stat-value">${(profile.totalUnpaid || 0).toLocaleString('sr-RS')}</span>
                                    <span class="stat-label">Neplaćeno</span>
                                </div>
                            ` : `
                                <div class="profile-stat">
                                    <span class="stat-value">${profile.tables || 0}</span>
                                    <span class="stat-label">Stolova</span>
                                </div>
                                <div class="profile-stat">
                                    <span class="stat-value">${profile.totalReservations || 0}</span>
                                    <span class="stat-label">Rezervacija</span>
                                </div>
                            `}
                        </div>
                        <div class="profile-card-actions">
                            <button class="btn btn-primary btn-small" onclick="event.stopPropagation(); openProfileManagement(${profile.id})">Upravljaj</button>
                        </div>
                    </div>
                `).join('');
            }
        }
    } catch (error) {
        console.error('Load dashboard error:', error);
        if (dashboardProfiles) {
            dashboardProfiles.innerHTML = `<p class="error-text">Greška pri učitavanju dashboard-a<br><small>${error.message}</small></p>`;
        }
    }
}

// ============================================
// PROFILE MANAGEMENT
// ============================================

let currentManagingProfileId = null;

async function openProfileManagement(profileId) {
    currentManagingProfileId = profileId;
    const modal = document.getElementById('profileManageModal');

    try {
        const data = await API.getProfileStats(profileId);
        const cafe = data.cafe;

        document.getElementById('profileModalTitle').textContent = `Upravljanje: ${cafe.name}`;

        // Show/hide courts section based on role
        const courtsSection = document.getElementById('profileCourtsSection');
        if (cafe.role === 'sport') {
            courtsSection.style.display = 'block';
            renderProfileCourts(data.courts, profileId);
        } else {
            courtsSection.style.display = 'none';
        }

        // Render stats
        renderProfileStats(data, cafe.role);

        // Render reservations
        renderProfileReservations(data.reservations, cafe.role);

        modal.classList.add('show');
    } catch (error) {
        showToast('Greška pri učitavanju profila', 'error');
    }
}

function closeProfileManagement() {
    const modal = document.getElementById('profileManageModal');
    modal.classList.remove('show');
    currentManagingProfileId = null;
}

// Event listener for closing profile modal
document.getElementById('closeProfileModal')?.addEventListener('click', closeProfileManagement);

// Event listener for refresh dashboard button
document.getElementById('refreshDashboard')?.addEventListener('click', () => {
    if (currentUserType === 'admin') {
        loadAdminDashboard();
    }
});

// Event listener for toggle unpaid panel button
document.getElementById('toggleUnpaidPanel')?.addEventListener('click', () => {
    const content = document.getElementById('unpaidSummaryContent');
    const btn = document.getElementById('toggleUnpaidPanel');
    if (content && btn) {
        if (content.style.display === 'none') {
            content.style.display = 'flex';
            btn.textContent = 'Sakrij';
        } else {
            content.style.display = 'none';
            btn.textContent = 'Prikaži';
        }
    }
});

function renderProfileStats(data, role) {
    const statsGrid = document.getElementById('profileStatsGrid');

    if (role === 'sport') {
        let totalPaid = 0;
        let totalUnpaid = 0;
        data.reservations.forEach(r => {
            if (r.paid === 1) {
                totalPaid += parseFloat(r.price) || 0;
            } else {
                totalUnpaid += parseFloat(r.price) || 0;
            }
        });

        statsGrid.innerHTML = `
            <div class="stat-box">
                <div class="stat-box-value">${data.courts?.length || 0}</div>
                <div class="stat-box-label">Terena</div>
            </div>
            <div class="stat-box">
                <div class="stat-box-value">${data.reservations?.length || 0}</div>
                <div class="stat-box-label">Rezervacija</div>
            </div>
            <div class="stat-box paid">
                <div class="stat-box-value">${totalPaid.toLocaleString('sr-RS')} RSD</div>
                <div class="stat-box-label">Plaćeno</div>
            </div>
            <div class="stat-box unpaid">
                <div class="stat-box-value">${totalUnpaid.toLocaleString('sr-RS')} RSD</div>
                <div class="stat-box-label">Neplaćeno</div>
            </div>
        `;
    } else {
        statsGrid.innerHTML = `
            <div class="stat-box">
                <div class="stat-box-value">${data.tables?.length || 0}</div>
                <div class="stat-box-label">Stolova</div>
            </div>
            <div class="stat-box">
                <div class="stat-box-value">${data.reservations?.length || 0}</div>
                <div class="stat-box-label">Rezervacija</div>
            </div>
        `;
    }
}

function renderProfileCourts(courts, profileId) {
    const courtsList = document.getElementById('profileCourtsList');

    if (!courts || courts.length === 0) {
        courtsList.innerHTML = '<p class="no-data">Nema terena</p>';
        return;
    }

    courtsList.innerHTML = courts.map(court => `
        <div class="court-management-item">
            <div class="court-management-info">
                <span class="court-management-name">${court.court_name}</span>
                <span class="court-management-type">${court.court_type}</span>
            </div>
            <div class="court-management-price">
                <span class="price-value">${court.price_per_hour} RSD/sat</span>
                <span class="price-status ${court.price_locked ? 'locked' : 'unlocked'}">
                    ${court.price_locked ? '🔒 Zaključano' : '🔓 Otključano'}
                </span>
            </div>
            <div class="court-management-actions">
                ${court.price_locked ? `
                    <button class="btn btn-secondary btn-small" onclick="unlockCourtPriceHandler('${court.court_id}', ${profileId})">Otključaj</button>
                ` : `
                    <input type="number" class="price-input" id="price-${court.court_id}" value="${court.price_per_hour}" min="0" step="100">
                    <button class="btn btn-primary btn-small" onclick="updateCourtPriceHandler('${court.court_id}', ${profileId})">Sačuvaj</button>
                `}
            </div>
        </div>
    `).join('');
}

function renderProfileReservations(reservations, role) {
    const reservationsList = document.getElementById('profileReservationsList');

    if (!reservations || reservations.length === 0) {
        reservationsList.innerHTML = '<p class="no-data">Nema rezervacija</p>';
        return;
    }

    if (role === 'sport') {
        reservationsList.innerHTML = reservations.slice(0, 20).map(r => {
            const date = new Date(r.reservation_date).toLocaleDateString('sr-RS');
            return `
                <div class="profile-reservation-item ${r.paid ? 'paid' : 'unpaid'}">
                    <span class="res-date">${date}</span>
                    <span class="res-time">${r.start_time?.substring(0, 5)} - ${r.end_time?.substring(0, 5)}</span>
                    <span class="res-person">${r.first_name} ${r.last_name}</span>
                    <span class="res-price">${r.price} RSD</span>
                    <span class="res-status">${r.paid ? '✓ Plaćeno' : '✗ Neplaćeno'}</span>
                </div>
            `;
        }).join('');
    } else {
        reservationsList.innerHTML = reservations.slice(0, 20).map(r => {
            const date = new Date(r.reservation_date).toLocaleDateString('sr-RS');
            return `
                <div class="profile-reservation-item">
                    <span class="res-date">${date}</span>
                    <span class="res-person">${r.first_name} ${r.last_name}</span>
                    <span class="res-phone">${r.phone}</span>
                </div>
            `;
        }).join('');
    }
}

async function unlockCourtPriceHandler(courtId, cafeId) {
    showConfirm('Da li ste sigurni da želite da otključate cenu ovog terena? Korisnik će moći da je promeni.', async () => {
        try {
            await API.unlockCourtPrice(courtId, cafeId);
            showToast('Cena je otključana', 'success');
            // Refresh profile data
            await openProfileManagement(cafeId);
            // Refresh dashboard
            if (currentUserType === 'admin') {
                loadAdminDashboard();
            }
        } catch (error) {
            showToast('Greška pri otključavanju cene', 'error');
        }
    });
}

async function updateCourtPriceHandler(courtId, cafeId) {
    const priceInput = document.getElementById(`price-${courtId}`);
    const price = parseFloat(priceInput.value) || 0;

    try {
        await API.adminUpdateCourtPrice(courtId, cafeId, price);
        showToast('Cena je ažurirana i zaključana', 'success');
        // Refresh profile data
        await openProfileManagement(cafeId);
        // Refresh dashboard
        if (currentUserType === 'admin') {
            loadAdminDashboard();
        }
    } catch (error) {
        showToast('Greška pri ažuriranju cene', 'error');
    }
}

window.openProfileManagement = openProfileManagement;
window.unlockCourtPriceHandler = unlockCourtPriceHandler;
window.updateCourtPriceHandler = updateCourtPriceHandler;

async function deleteCafeHandler(cafeId) {
    showConfirm('Da li ste sigurni da želite da obrišete ovaj profil? Ovo će obrisati sve podatke!', async () => {
        try {
            await API.deleteCafe(cafeId);
            await loadCafesList();
            showToast('Profil je uspešno obrisan', 'success');
        } catch (error) {
            showToast('Greška pri brisanju profila', 'error');
        }
    });
}

window.deleteCafeHandler = deleteCafeHandler;

// ============================================
// TABLE MANAGEMENT (Cafe)
// ============================================

async function saveLayout() {
    if (currentUserType !== 'cafe') return;

    try {
        if (currentUserRole === 'sport') {
            const courtsData = courts.map(c => ({
                id: c.id,
                type: c.type,
                name: c.name,
                x: c.x,
                y: c.y,
                number: c.number,
                pricePerHour: c.pricePerHour || 0
            }));
            await API.saveCourts(courtsData);
        } else {
            const tablesData = tables.map(t => ({
                id: t.id,
                type: t.type,
                x: t.x,
                y: t.y,
                number: t.number
            }));
            await API.saveTables(tablesData);
        }
    } catch (error) {
        showToast('Greška pri čuvanju rasporeda', 'error');
    }
}

async function loadLayout() {
    if (currentUserType !== 'cafe') return;

    try {
        if (currentUserRole === 'sport') {
            const courtsData = await API.getCourts();

            if (courtsData && courtsData.length > 0) {
                courts = courtsData.map(c => ({
                    id: c.court_id,
                    type: c.court_type,
                    name: c.court_name,
                    x: c.position_x,
                    y: c.position_y,
                    number: c.court_number,
                    pricePerHour: c.price_per_hour || 0
                }));

                courtCounter = Math.max(...courts.map(c => c.number), 0);

                courts.forEach(courtData => {
                    createCourtElement(courtData);
                });

                if (courts.length > 0) {
                    const placeholder = mapArea.querySelector('.map-placeholder');
                    if (placeholder) {
                        placeholder.remove();
                    }
                }
            }
        } else {
            const tablesData = await API.getTables();

            if (tablesData && tablesData.length > 0) {
                tables = tablesData.map(t => ({
                    id: t.table_id,
                    type: t.table_type,
                    x: t.position_x,
                    y: t.position_y,
                    number: t.table_number
                }));

                tableCounter = Math.max(...tables.map(t => t.number), 0);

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
    } catch (error) {
        console.error('Load layout error:', error);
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
        showConfirm('Da li ste sigurni da želite da obrišete ovaj sto?', async () => {
            await deleteTable(tableData.id);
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

async function deleteTable(tableId) {
    const table = document.getElementById(tableId);
    if (table) {
        table.remove();
        tables = tables.filter(t => t.id !== tableId);
        await removeReservation(tableId);
        await saveLayout();
    }
}

// ============================================
// COURT MANAGEMENT (Sport)
// ============================================

function createCourtElement(courtData) {
    const court = document.createElement('div');
    court.className = `court ${courtData.type}`;
    court.id = courtData.id;
    court.style.left = `${courtData.x}px`;
    court.style.top = `${courtData.y}px`;

    const courtNumber = document.createElement('div');
    courtNumber.className = 'court-number';
    courtNumber.textContent = courtData.name || `#${courtData.number}`;

    const courtInfo = document.createElement('div');
    courtInfo.className = 'court-info';
    const typeNames = {
        fudbal: 'Fudbal',
        tenis: 'Tenis',
        kosarka: 'Košarka',
        odbojka: 'Odbojka',
        hala: 'Hala'
    };
    courtInfo.textContent = typeNames[courtData.type] || courtData.type;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'court-delete';
    deleteBtn.innerHTML = '×';
    deleteBtn.onclick = (e) => {
        e.stopPropagation();
        showConfirm('Da li ste sigurni da želite da obrišete ovaj teren?', async () => {
            await deleteCourt(courtData.id);
            showToast('Teren je uspešno obrisan', 'success');
        });
    };

    // Reservation count badge
    const reservationBadge = document.createElement('div');
    reservationBadge.className = 'court-reservation-badge';
    reservationBadge.id = `badge-${courtData.id}`;
    reservationBadge.style.display = 'none';

    court.appendChild(courtNumber);
    court.appendChild(courtInfo);
    court.appendChild(deleteBtn);
    court.appendChild(reservationBadge);

    court.addEventListener('click', (e) => {
        if (e.target !== deleteBtn) {
            openCourtModal(courtData);
        }
    });

    mapArea.appendChild(court);
}

function createCourt(type, x, y) {
    courtCounter++;
    const courtId = `court-${courtCounter}`;

    const courtData = {
        id: courtId,
        type: type,
        name: `Teren ${courtCounter}`,
        x: x,
        y: y,
        number: courtCounter,
        pricePerHour: 0
    };

    createCourtElement(courtData);
    courts.push(courtData);

    const placeholder = mapArea.querySelector('.map-placeholder');
    if (placeholder) {
        placeholder.remove();
    }
}

async function deleteCourt(courtId) {
    const court = document.getElementById(courtId);
    if (court) {
        court.remove();
        courts = courts.filter(c => c.id !== courtId);
        await saveLayout();
    }
}

// ============================================
// RESERVATION MANAGEMENT (Cafe)
// ============================================

async function getReservations() {
    try {
        const reservations = await API.getReservations();
        const reservationsMap = {};
        reservations.forEach(r => {
            reservationsMap[r.table_id] = {
                tableId: r.table_id,
                firstName: r.first_name,
                lastName: r.last_name,
                phone: r.phone,
                date: r.reservation_date
            };
        });
        return reservationsMap;
    } catch (error) {
        console.error('Get reservations error:', error);
        return {};
    }
}

async function getReservation(tableId) {
    const reservations = await getReservations();
    return reservations[tableId] || null;
}

async function saveReservation(reservation) {
    try {
        await API.saveReservation(reservation);
    } catch (error) {
        showToast('Greška pri čuvanju rezervacije', 'error');
        throw error;
    }
}

async function removeReservation(tableId) {
    try {
        await API.deleteReservation(tableId);
    } catch (error) {
        console.error('Remove reservation error:', error);
    }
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

async function loadReservations() {
    try {
        if (currentUserRole === 'sport') {
            await loadCourtReservationCounts();
        } else {
            const reservations = await getReservations();
            Object.keys(reservations).forEach(tableId => {
                const reservation = reservations[tableId];
                if (document.getElementById(tableId)) {
                    updateTableDisplay(tableId, reservation);
                }
            });
        }
    } catch (error) {
        console.error('Load reservations error:', error);
    }
}

async function checkExpiredReservations() {
    if (currentUserType !== 'cafe') return;

    try {
        if (currentUserRole === 'sport') {
            const result = await API.cleanExpiredCourtReservations();
            if (result.message && result.message.includes('Deleted')) {
                const count = parseInt(result.message.match(/\d+/)[0]);
                if (count > 0) {
                    await loadCourtReservationCounts();
                    showToast(`${count} rezervacija je automatski obrisano (istekao datum)`, 'info');
                }
            }
        } else {
            const result = await API.cleanExpiredReservations();
            if (result.message && result.message.includes('Deleted')) {
                await loadReservations();
                const count = parseInt(result.message.match(/\d+/)[0]);
                if (count > 0) {
                    showToast(`${count} rezervacija je automatski obrisano (istekao datum)`, 'info');
                }
            }
        }
    } catch (error) {
        console.error('Check expired error:', error);
    }
}

// ============================================
// COURT RESERVATION MANAGEMENT (Sport)
// ============================================

async function loadCourtReservationCounts() {
    try {
        const reservations = await API.getCourtReservations();
        const today = new Date().toISOString().split('T')[0];

        console.log('All reservations:', reservations);
        console.log('Today:', today);

        // Count reservations and unpaid per court for today and future
        const counts = {};
        const unpaidCounts = {};
        const unpaidAmounts = {};

        reservations.forEach(r => {
            // Format date for comparison (handle both date string and Date object)
            const resDate = r.reservation_date ? r.reservation_date.split('T')[0] : '';

            // Check paid - handle various formats (0, "0", false, null, undefined)
            const isPaid = r.paid === 1 || r.paid === '1' || r.paid === true;

            console.log('Checking reservation:', r.id, 'date:', resDate, 'paid:', r.paid, 'isPaid:', isPaid);

            // Count ALL unpaid reservations (regardless of date)
            if (!isPaid) {
                unpaidCounts[r.court_id] = (unpaidCounts[r.court_id] || 0) + 1;
                unpaidAmounts[r.court_id] = (unpaidAmounts[r.court_id] || 0) + (parseFloat(r.price) || 0);
            }

            // Count only today and future for total reservations badge
            if (resDate >= today) {
                counts[r.court_id] = (counts[r.court_id] || 0) + 1;
            }
        });

        // Update badges on courts
        courts.forEach(court => {
            const badge = document.getElementById(`badge-${court.id}`);
            if (badge) {
                const unpaidCount = unpaidCounts[court.id] || 0;
                const totalCount = counts[court.id] || 0;

                if (unpaidCount > 0) {
                    // Show unpaid count in red
                    badge.textContent = unpaidCount;
                    badge.style.display = 'flex';
                    badge.style.background = '#dc3545';
                    badge.title = `${unpaidCount} neplaćenih termina`;
                } else if (totalCount > 0) {
                    // Show total count in green
                    badge.textContent = totalCount;
                    badge.style.display = 'flex';
                    badge.style.background = '#27ae60';
                    badge.title = `${totalCount} rezervacija`;
                } else {
                    badge.style.display = 'none';
                }
            }
        });

        // Update unpaid summary panel
        updateUnpaidSummaryPanel(unpaidCounts, unpaidAmounts);

    } catch (error) {
        console.error('Load court reservation counts error:', error);
    }
}

function updateUnpaidSummaryPanel(unpaidCounts, unpaidAmounts) {
    const panel = document.getElementById('unpaidSummaryPanel');
    const content = document.getElementById('unpaidSummaryContent');

    console.log('Updating unpaid panel:', { unpaidCounts, unpaidAmounts, courts: courts.length });

    if (!panel || !content) {
        console.log('Panel or content element not found');
        return;
    }

    // Check if there are any unpaid
    const courtsWithUnpaid = courts.filter(c => unpaidCounts[c.id] > 0);
    console.log('Courts with unpaid:', courtsWithUnpaid.length);

    if (courtsWithUnpaid.length === 0) {
        panel.style.display = 'none';
        return;
    }

    panel.style.display = 'block';

    content.innerHTML = courtsWithUnpaid.map(court => {
        const count = unpaidCounts[court.id] || 0;
        const amount = unpaidAmounts[court.id] || 0;

        return `
            <div class="unpaid-court-item" onclick="openCourtModalById('${court.id}')">
                <span class="unpaid-court-name">${court.name || 'Teren ' + court.number}</span>
                <span class="unpaid-court-count">${count} neplaćeno</span>
                <span class="unpaid-court-amount">${amount.toLocaleString('sr-RS')} RSD</span>
            </div>
        `;
    }).join('');
}

function openCourtModalById(courtId) {
    const court = courts.find(c => c.id === courtId);
    if (court) {
        openCourtModal(court);
    }
}

window.openCourtModalById = openCourtModalById;

async function openCourtModal(courtData) {
    currentCourtId = courtData.id;
    currentCourtData = courtData;

    const modal = document.getElementById('courtModal');
    const title = document.getElementById('courtModalTitle');

    const typeNames = {
        fudbal: 'Fudbal',
        tenis: 'Tenis',
        kosarka: 'Košarka',
        odbojka: 'Odbojka',
        hala: 'Hala'
    };

    title.textContent = `${courtData.name || typeNames[courtData.type]} - Rezervacije`;

    // Set court settings
    document.getElementById('courtName').value = courtData.name || '';
    document.getElementById('courtPrice').value = courtData.pricePerHour || 0;

    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('courtDate').value = today;
    document.getElementById('filterDate').value = '';

    // Auto-calculate price based on time
    updateCourtReservationPrice();

    // Load reservations for this court
    await loadCourtReservationsList();

    modal.classList.add('show');
}

function closeCourtModal() {
    const modal = document.getElementById('courtModal');
    modal.classList.remove('show');
    currentCourtId = null;
    currentCourtData = null;
    document.getElementById('courtReservationForm').reset();
}

async function loadCourtReservationsList(filterDate = null) {
    if (!currentCourtId) return;

    try {
        const reservations = await API.getCourtReservationsByCourtId(currentCourtId, filterDate);
        const listContainer = document.getElementById('courtReservationsList');

        // Calculate summary
        let totalPaid = 0;
        let totalUnpaid = 0;

        reservations.forEach(r => {
            const price = parseFloat(r.price) || 0;
            if (r.paid === 1) {
                totalPaid += price;
            } else {
                totalUnpaid += price;
            }
        });

        // Update summary display
        document.getElementById('totalPaid').textContent = totalPaid.toLocaleString('sr-RS') + ' RSD';
        document.getElementById('totalUnpaid').textContent = totalUnpaid.toLocaleString('sr-RS') + ' RSD';
        document.getElementById('totalAll').textContent = (totalPaid + totalUnpaid).toLocaleString('sr-RS') + ' RSD';

        if (reservations.length === 0) {
            listContainer.innerHTML = '<p class="no-reservations">Nema rezervacija za ovaj teren</p>';
            return;
        }

        // Sort by date and time
        reservations.sort((a, b) => {
            const dateCompare = a.reservation_date.localeCompare(b.reservation_date);
            if (dateCompare !== 0) return dateCompare;
            return a.start_time.localeCompare(b.start_time);
        });

        listContainer.innerHTML = reservations.map(r => {
            const date = new Date(r.reservation_date).toLocaleDateString('sr-RS');
            const startTime = r.start_time.substring(0, 5);
            const endTime = r.end_time.substring(0, 5);
            const isPaid = r.paid === 1;

            return `
                <div class="reservation-item ${isPaid ? 'paid' : 'unpaid'}">
                    <div class="reservation-item-info">
                        <div class="reservation-item-date">${date}</div>
                        <div class="reservation-item-time">${startTime} - ${endTime}</div>
                        <div class="reservation-item-person">${r.first_name} ${r.last_name}</div>
                        <div class="reservation-item-phone">${r.phone}</div>
                        <div class="reservation-item-price">${r.price ? r.price + ' RSD' : '-'}</div>
                        <div class="reservation-item-paid-status ${isPaid ? 'paid' : 'unpaid'}">${isPaid ? '✓ Plaćeno' : '✗ Nije plaćeno'}</div>
                    </div>
                    <div class="reservation-item-actions">
                        ${!isPaid ? `<button class="btn btn-success btn-small" onclick="markAsPaidHandler(${r.id})">Plaćeno</button>` : ''}
                        <button class="btn btn-danger btn-small" onclick="deleteCourtReservationHandler(${r.id})">Obriši</button>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Load court reservations error:', error);
        showToast('Greška pri učitavanju rezervacija', 'error');
    }
}

async function deleteCourtReservationHandler(reservationId) {
    showConfirm('Da li ste sigurni da želite da obrišete ovu rezervaciju?', async () => {
        try {
            await API.deleteCourtReservation(reservationId);
            await loadCourtReservationsList(document.getElementById('filterDate').value || null);
            await loadCourtReservationCounts();
            showToast('Rezervacija je uspešno obrisana', 'success');
        } catch (error) {
            showToast('Greška pri brisanju rezervacije', 'error');
        }
    });
}

async function markAsPaidHandler(reservationId) {
    showConfirm('Da li ste sigurni da želite da označite ovu rezervaciju kao plaćenu? Ova akcija se ne može poništiti.', async () => {
        try {
            await API.markCourtReservationPaid(reservationId);
            await loadCourtReservationsList(document.getElementById('filterDate').value || null);
            showToast('Rezervacija je označena kao plaćena', 'success');
        } catch (error) {
            showToast(error.message || 'Greška pri označavanju rezervacije', 'error');
        }
    });
}

window.deleteCourtReservationHandler = deleteCourtReservationHandler;
window.markAsPaidHandler = markAsPaidHandler;

function updateCourtReservationPrice() {
    const startTime = document.getElementById('courtStartTime').value;
    const endTime = document.getElementById('courtEndTime').value;
    const pricePerHour = parseFloat(document.getElementById('courtPrice').value) || 0;

    if (startTime && endTime && pricePerHour > 0) {
        const start = new Date(`2000-01-01 ${startTime}`);
        const end = new Date(`2000-01-01 ${endTime}`);
        const hours = (end - start) / (1000 * 60 * 60);

        if (hours > 0) {
            const totalPrice = Math.round(hours * pricePerHour);
            document.getElementById('courtReservationPrice').value = totalPrice;
        }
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

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    const success = await login(username, password, currentLoginTab);
    if (success) {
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
document.getElementById('closeProfileModal').addEventListener('click', closeProfileManagement);

// Close profile modal when clicking outside
document.getElementById('profileManagementModal').addEventListener('click', (e) => {
    if (e.target.id === 'profileManagementModal') {
        closeProfileManagement();
    }
});

// Role selector change label
document.getElementById('cafeRole').addEventListener('change', (e) => {
    const label = document.getElementById('cafeNameLabel');
    if (e.target.value === 'sport') {
        label.textContent = 'Naziv Sportskog Centra:';
    } else {
        label.textContent = 'Naziv Kafića:';
    }
});

document.getElementById('createCafeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('cafeName').value;
    const username = document.getElementById('cafeUsername').value;
    const password = document.getElementById('cafePassword').value;
    const role = document.getElementById('cafeRole').value;

    try {
        await API.createCafe(name, username, password, role);
        showToast('Profil je uspešno kreiran', 'success');
        document.getElementById('createCafeForm').reset();
        await loadCafesList();
    } catch (error) {
        showToast(error.message || 'Greška pri kreiranju profila', 'error');
    }
});

// Layout Controls
function attachLayoutControls() {
    document.getElementById('saveLayoutBtn').addEventListener('click', async () => {
        await saveLayout();
        showToast('Raspored je uspešno sačuvan', 'success');
    });

    document.getElementById('clearLayoutBtn').addEventListener('click', async () => {
        const itemType = currentUserRole === 'sport' ? 'terena' : 'stolova';
        showConfirm(`Da li ste sigurni da želite da obrišete ceo raspored ${itemType}? Ovo će obrisati i sve rezervacije!`, async () => {
            try {
                if (currentUserRole === 'sport') {
                    await API.deleteAllCourts();
                    courts = [];
                    courtCounter = 0;
                } else {
                    await API.deleteAllTables();
                    tables = [];
                    tableCounter = 0;
                }
                mapArea.innerHTML = '<p class="map-placeholder">Klikni na tip sa strane, pa klikni ovde da ga postaviš</p>';
                showToast('Raspored je uspešno obrisan', 'success');
            } catch (error) {
                showToast('Greška pri brisanju rasporeda', 'error');
            }
        });
    });
}

// Table Type Selection (Cafe)
const tableTypeItems = document.querySelectorAll('.table-type-item');
tableTypeItems.forEach(item => {
    item.addEventListener('click', () => {
        tableTypeItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        selectedTableType = item.dataset.type;
        selectedCourtType = null;
        document.querySelectorAll('.court-type-item').forEach(i => i.classList.remove('active'));
    });
});

// Court Type Selection (Sport)
const courtTypeItems = document.querySelectorAll('.court-type-item');
courtTypeItems.forEach(item => {
    item.addEventListener('click', () => {
        courtTypeItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        selectedCourtType = item.dataset.type;
        selectedTableType = null;
        document.querySelectorAll('.table-type-item').forEach(i => i.classList.remove('active'));
    });
});

// Map Click/Touch
const mapArea = document.getElementById('mapArea');
let touchStartTime = 0;
let touchStartPos = null;

function handleMapClick(e) {
    if (currentUserType !== 'cafe') return;

    // Only handle clicks directly on the map area or placeholder
    if (e.target !== mapArea && !e.target.classList.contains('map-placeholder')) {
        return; // Click was on a court/table element, let that handler deal with it
    }

    const hasSelection = currentUserRole === 'sport' ? selectedCourtType : selectedTableType;

    if (!hasSelection) {
        const itemType = currentUserRole === 'sport' ? 'terena' : 'stola';
        showToast(`Molimo izaberite tip ${itemType} sa strane!`, 'warning');
        return;
    }

    if (e.target === mapArea || e.target.classList.contains('map-placeholder')) {
        const rect = mapArea.getBoundingClientRect();
        const x = e.clientX - rect.left - 40;
        const y = e.clientY - rect.top - 30;

        if (currentUserRole === 'sport') {
            createCourt(selectedCourtType, x, y);
        } else {
            createTable(selectedTableType, x, y);
        }
        saveLayout();
    }
}

function handleMapTouch(e) {
    if (currentUserType !== 'cafe') return;

    const hasSelection = currentUserRole === 'sport' ? selectedCourtType : selectedTableType;

    if (!hasSelection) {
        const itemType = currentUserRole === 'sport' ? 'terena' : 'stola';
        showToast(`Molimo izaberite tip ${itemType} sa strane!`, 'warning');
        return;
    }

    if (e.target === mapArea || e.target.classList.contains('map-placeholder')) {
        e.preventDefault();
        const touch = e.changedTouches[0];
        const rect = mapArea.getBoundingClientRect();
        const x = touch.clientX - rect.left - 40;
        const y = touch.clientY - rect.top - 30;

        if (currentUserRole === 'sport') {
            createCourt(selectedCourtType, x, y);
        } else {
            createTable(selectedTableType, x, y);
        }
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

// Reservation Modal (Cafe)
const reservationModal = document.getElementById('reservationModal');
const reservationForm = document.getElementById('reservationForm');
const closeModal = document.getElementById('closeModal');
const cancelReservation = document.getElementById('cancelReservation');
const deleteReservation = document.getElementById('deleteReservation');

async function openReservationModal(tableId, type, number) {
    if (currentUserType !== 'cafe') return;
    currentTableId = tableId;
    const reservation = await getReservation(tableId);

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

reservationForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!currentTableId || currentUserType !== 'cafe') return;

    const reservation = {
        tableId: currentTableId,
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        phone: document.getElementById('phone').value,
        date: document.getElementById('reservationDate').value
    };

    try {
        await saveReservation(reservation);
        updateTableDisplay(currentTableId, reservation);
        closeReservationModal();
        showToast('Rezervacija je uspešno sačuvana', 'success');
    } catch (error) {
        showToast('Greška pri čuvanju rezervacije', 'error');
    }
});

deleteReservation.addEventListener('click', async () => {
    if (!currentTableId || currentUserType !== 'cafe') return;

    showConfirm('Da li ste sigurni da želite da obrišete rezervaciju?', async () => {
        try {
            await removeReservation(currentTableId);
            updateTableDisplay(currentTableId, null);
            closeReservationModal();
            showToast('Rezervacija je uspešno obrisana', 'success');
        } catch (error) {
            showToast('Greška pri brisanju rezervacije', 'error');
        }
    });
});

// Court Modal (Sport)
const courtModal = document.getElementById('courtModal');
const courtReservationForm = document.getElementById('courtReservationForm');
const closeCourtModalBtn = document.getElementById('closeCourtModal');

closeCourtModalBtn.addEventListener('click', closeCourtModal);

// Save court settings
document.getElementById('saveCourtSettings').addEventListener('click', async () => {
    if (!currentCourtId || !currentCourtData) return;

    const name = document.getElementById('courtName').value;
    const pricePerHour = parseFloat(document.getElementById('courtPrice').value) || 0;

    try {
        await API.updateCourt(currentCourtId, name, pricePerHour);

        // Update local data
        const court = courts.find(c => c.id === currentCourtId);
        if (court) {
            court.name = name;
            court.pricePerHour = pricePerHour;

            // Update display
            const courtElement = document.getElementById(currentCourtId);
            if (courtElement) {
                const numberEl = courtElement.querySelector('.court-number');
                if (numberEl) {
                    numberEl.textContent = name || `#${court.number}`;
                }
            }
        }

        currentCourtData.name = name;
        currentCourtData.pricePerHour = pricePerHour;

        // Update modal title
        document.getElementById('courtModalTitle').textContent = `${name || 'Teren'} - Rezervacije`;

        showToast('Podešavanja terena su sačuvana', 'success');
    } catch (error) {
        showToast('Greška pri čuvanju podešavanja', 'error');
    }
});

// Auto-calculate price when time changes
document.getElementById('courtStartTime').addEventListener('change', updateCourtReservationPrice);
document.getElementById('courtEndTime').addEventListener('change', updateCourtReservationPrice);

// Court reservation form
courtReservationForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!currentCourtId) return;

    const startTime = document.getElementById('courtStartTime').value;
    const endTime = document.getElementById('courtEndTime').value;

    // Validate time
    if (startTime >= endTime) {
        showToast('Vreme završetka mora biti posle vremena početka', 'error');
        return;
    }

    const reservation = {
        courtId: currentCourtId,
        firstName: document.getElementById('courtFirstName').value,
        lastName: document.getElementById('courtLastName').value,
        phone: document.getElementById('courtPhone').value,
        date: document.getElementById('courtDate').value,
        startTime: startTime,
        endTime: endTime,
        price: parseFloat(document.getElementById('courtReservationPrice').value) || 0
    };

    try {
        await API.saveCourtReservation(reservation);

        // Reset form but keep date and calculate price
        document.getElementById('courtFirstName').value = '';
        document.getElementById('courtLastName').value = '';
        document.getElementById('courtPhone').value = '';
        document.getElementById('courtStartTime').value = '';
        document.getElementById('courtEndTime').value = '';
        document.getElementById('courtReservationPrice').value = '';

        await loadCourtReservationsList(document.getElementById('filterDate').value || null);
        await loadCourtReservationCounts();

        showToast('Rezervacija je uspešno dodata', 'success');
    } catch (error) {
        showToast(error.message || 'Greška pri čuvanju rezervacije', 'error');
    }
});

// Filter reservations by date
document.getElementById('filterDate').addEventListener('change', (e) => {
    loadCourtReservationsList(e.target.value || null);
});

document.getElementById('clearFilter').addEventListener('click', () => {
    document.getElementById('filterDate').value = '';
    loadCourtReservationsList(null);
});

// Close court modal when clicking outside
courtModal.addEventListener('click', (e) => {
    if (e.target === courtModal) {
        closeCourtModal();
    }
});

// ============================================
// INITIALIZATION
// ============================================

async function initializeApp() {
    if (currentUserType === 'cafe') {
        tables = [];
        courts = [];
        tableCounter = 0;
        courtCounter = 0;

        const placeholder = currentUserRole === 'sport'
            ? 'Klikni na tip terena sa strane, pa klikni ovde da ga postaviš'
            : 'Klikni na tip stola sa strane, pa klikni ovde da ga postaviš';

        mapArea.innerHTML = `<p class="map-placeholder">${placeholder}</p>`;

        await loadLayout();
        await loadReservations();
        checkExpiredReservations();
        setInterval(checkExpiredReservations, 60000);
    }
}

// Start app
// ============================================
// PWA - Service Worker Registration
// ============================================

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                console.log('Service Worker registered:', registration.scope);
            })
            .catch((error) => {
                console.error('Service Worker registration failed:', error);
            });
    });
}

// ============================================
// INITIALIZE APP
// ============================================

checkSession();

