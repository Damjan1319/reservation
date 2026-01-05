// API Configuration
const API_BASE_URL = 'http://localhost:3005/api';

let authToken = null;

// Set auth token
function setAuthToken(token) {
    authToken = token;
    localStorage.setItem('authToken', token);
}

// Get auth token
function getAuthToken() {
    if (!authToken) {
        authToken = localStorage.getItem('authToken');
    }
    return authToken;
}

// Clear auth token
function clearAuthToken() {
    authToken = null;
    localStorage.removeItem('authToken');
}

// API Request helper
async function apiRequest(endpoint, options = {}) {
    const token = getAuthToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Request failed');
        }

        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// ============================================
// AUTHENTICATION API
// ============================================

export async function adminLogin(username, password) {
    const data = await apiRequest('/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
    });
    setAuthToken(data.token);
    return data;
}

export async function cafeLogin(username, password) {
    const data = await apiRequest('/auth/cafe/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
    });
    setAuthToken(data.token);
    return data;
}

export async function verifyToken() {
    return await apiRequest('/auth/verify', {
        method: 'POST'
    });
}

// ============================================
// ADMIN API
// ============================================

export async function getCafes() {
    return await apiRequest('/admin/cafes');
}

export async function createCafe(name, username, password, role = 'kafic') {
    return await apiRequest('/admin/cafes', {
        method: 'POST',
        body: JSON.stringify({ name, username, password, role })
    });
}

export async function deleteCafe(cafeId) {
    return await apiRequest(`/admin/cafes/${cafeId}`, {
        method: 'DELETE'
    });
}

export async function getAdminDashboard() {
    return await apiRequest('/admin/dashboard');
}

export async function getProfileStats(cafeId) {
    return await apiRequest(`/admin/cafes/${cafeId}/stats`);
}

export async function unlockCourtPrice(courtId, cafeId) {
    return await apiRequest(`/admin/courts/${courtId}/unlock`, {
        method: 'PUT',
        body: JSON.stringify({ cafeId })
    });
}

export async function adminUpdateCourtPrice(courtId, cafeId, price) {
    return await apiRequest(`/admin/courts/${courtId}/price`, {
        method: 'PUT',
        body: JSON.stringify({ cafeId, price })
    });
}

// ============================================
// CAFE API - TABLES
// ============================================

export async function getTables() {
    return await apiRequest('/cafe/tables');
}

export async function saveTables(tables) {
    return await apiRequest('/cafe/tables', {
        method: 'POST',
        body: JSON.stringify({ tables })
    });
}

export async function deleteAllTables() {
    return await apiRequest('/cafe/tables', {
        method: 'DELETE'
    });
}

// ============================================
// CAFE API - RESERVATIONS
// ============================================

export async function getReservations() {
    return await apiRequest('/cafe/reservations');
}

export async function saveReservation(reservation) {
    return await apiRequest('/cafe/reservations', {
        method: 'POST',
        body: JSON.stringify({
            table_id: reservation.tableId,
            first_name: reservation.firstName,
            last_name: reservation.lastName,
            phone: reservation.phone,
            reservation_date: reservation.date
        })
    });
}

export async function deleteReservation(tableId) {
    return await apiRequest(`/cafe/reservations/${tableId}`, {
        method: 'DELETE'
    });
}

export async function cleanExpiredReservations() {
    return await apiRequest('/cafe/reservations/clean-expired', {
        method: 'POST'
    });
}

// ============================================
// SPORT API - COURTS
// ============================================

export async function getCourts() {
    return await apiRequest('/sport/courts');
}

export async function saveCourts(courts) {
    return await apiRequest('/sport/courts', {
        method: 'POST',
        body: JSON.stringify({ courts })
    });
}

export async function deleteAllCourts() {
    return await apiRequest('/sport/courts', {
        method: 'DELETE'
    });
}

export async function updateCourt(courtId, name, pricePerHour) {
    return await apiRequest(`/sport/courts/${courtId}`, {
        method: 'PUT',
        body: JSON.stringify({ name, pricePerHour })
    });
}

// ============================================
// SPORT API - COURT RESERVATIONS
// ============================================

export async function getCourtReservations() {
    return await apiRequest('/sport/reservations');
}

export async function getCourtReservationsByCourtId(courtId, date = null) {
    let url = `/sport/reservations/${courtId}`;
    if (date) {
        url += `?date=${date}`;
    }
    return await apiRequest(url);
}

export async function saveCourtReservation(reservation) {
    return await apiRequest('/sport/reservations', {
        method: 'POST',
        body: JSON.stringify({
            court_id: reservation.courtId,
            first_name: reservation.firstName,
            last_name: reservation.lastName,
            phone: reservation.phone,
            reservation_date: reservation.date,
            start_time: reservation.startTime,
            end_time: reservation.endTime,
            price: reservation.price
        })
    });
}

export async function deleteCourtReservation(reservationId) {
    return await apiRequest(`/sport/reservations/${reservationId}`, {
        method: 'DELETE'
    });
}

export async function markCourtReservationPaid(reservationId) {
    return await apiRequest(`/sport/reservations/${reservationId}/paid`, {
        method: 'PUT'
    });
}

export async function cleanExpiredCourtReservations() {
    return await apiRequest('/sport/reservations/clean-expired', {
        method: 'POST'
    });
}

// Export helper functions that aren't exported inline
export { clearAuthToken, getAuthToken };

