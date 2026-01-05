const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3005;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname)));

// Serve index.html for root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Database connection
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'table_reservation_db'
};

let db;

async function initDB() {
    try {
        db = await mysql.createConnection(dbConfig);
        console.log('Connected to MySQL database');
        
        // Ensure role column exists in cafes table
        try {
            await db.execute(`
                ALTER TABLE cafes ADD COLUMN IF NOT EXISTS role ENUM('kafic', 'sport') DEFAULT 'kafic' AFTER password
            `);
        } catch (e) {
            // Column might already exist or syntax not supported, try alternative
            try {
                const [columns] = await db.execute(`SHOW COLUMNS FROM cafes LIKE 'role'`);
                if (columns.length === 0) {
                    await db.execute(`ALTER TABLE cafes ADD COLUMN role ENUM('kafic', 'sport') DEFAULT 'kafic' AFTER password`);
                }
            } catch (e2) {
                console.log('Role column check:', e2.message);
            }
        }
        
        // Create courts table if not exists
        await db.execute(`
            CREATE TABLE IF NOT EXISTS courts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                cafe_id INT NOT NULL,
                court_id VARCHAR(50) NOT NULL,
                court_type ENUM('fudbal', 'tenis', 'kosarka', 'odbojka', 'hala') NOT NULL,
                court_name VARCHAR(100) NOT NULL,
                position_x INT NOT NULL,
                position_y INT NOT NULL,
                court_number INT NOT NULL,
                price_per_hour DECIMAL(10, 2) DEFAULT 0,
                price_locked TINYINT(1) DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (cafe_id) REFERENCES cafes(id) ON DELETE CASCADE,
                UNIQUE KEY unique_court (cafe_id, court_id)
            )
        `);
        
        // Add price_locked column if it doesn't exist
        try {
            await db.execute(`ALTER TABLE courts ADD COLUMN price_locked TINYINT(1) DEFAULT 0`);
        } catch (e) {
            // Column already exists
        }
        
        // Create court_reservations table if not exists
        await db.execute(`
            CREATE TABLE IF NOT EXISTS court_reservations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                cafe_id INT NOT NULL,
                court_id VARCHAR(50) NOT NULL,
                first_name VARCHAR(100) NOT NULL,
                last_name VARCHAR(100) NOT NULL,
                phone VARCHAR(20) NOT NULL,
                reservation_date DATE NOT NULL,
                start_time TIME NOT NULL,
                end_time TIME NOT NULL,
                price DECIMAL(10, 2) DEFAULT 0,
                paid TINYINT(1) DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (cafe_id) REFERENCES cafes(id) ON DELETE CASCADE,
                INDEX idx_court_date (cafe_id, court_id, reservation_date),
                INDEX idx_date (reservation_date)
            )
        `);
        
        // Add paid column if it doesn't exist (for existing databases)
        try {
            await db.execute(`ALTER TABLE court_reservations ADD COLUMN paid TINYINT(1) DEFAULT 0`);
        } catch (e) {
            // Column already exists
        }
        
        console.log('Database tables verified/created');
    } catch (error) {
        console.error('Database connection error:', error);
        process.exit(1);
    }
}

// Middleware for authentication
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
}

// ============================================
// AUTHENTICATION ROUTES
// ============================================

// Verify Token
app.post('/api/auth/verify', authenticateToken, async (req, res) => {
    res.json({ success: true, user: req.user });
});

// Admin Login
app.post('/api/auth/admin/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const [admins] = await db.execute(
            'SELECT * FROM admins WHERE username = ?',
            [username]
        );

        if (admins.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // For default admin, check plain password
        if (username === 'admin' && password === 'admin123') {
            const token = jwt.sign(
                { id: admins[0].id, username: admins[0].username, type: 'admin' },
                JWT_SECRET,
                { expiresIn: '24h' }
            );
            return res.json({ token, user: { id: admins[0].id, username: admins[0].username, type: 'admin' } });
        }

        // For other admins, use bcrypt
        const validPassword = await bcrypt.compare(password, admins[0].password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: admins[0].id, username: admins[0].username, type: 'admin' },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({ token, user: { id: admins[0].id, username: admins[0].username, type: 'admin' } });
    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Cafe/Sport Login
app.post('/api/auth/cafe/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const [cafes] = await db.execute(
            'SELECT * FROM cafes WHERE username = ?',
            [username]
        );

        if (cafes.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(password, cafes[0].password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: cafes[0].id, username: cafes[0].username, type: 'cafe', role: cafes[0].role || 'kafic' },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: {
                id: cafes[0].id,
                name: cafes[0].name,
                username: cafes[0].username,
                type: 'cafe',
                role: cafes[0].role || 'kafic'
            }
        });
    } catch (error) {
        console.error('Cafe login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ============================================
// ADMIN ROUTES
// ============================================

// Get all cafes
app.get('/api/admin/cafes', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const [cafes] = await db.execute(
            'SELECT id, name, username, role, created_at FROM cafes ORDER BY created_at DESC'
        );

        res.json(cafes);
    } catch (error) {
        console.error('Get cafes error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create cafe
app.post('/api/admin/cafes', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { name, username, password, role } = req.body;
        const selectedRole = role || 'kafic';

        // Check if username exists
        const [existing] = await db.execute(
            'SELECT id FROM cafes WHERE username = ?',
            [username]
        );

        if (existing.length > 0) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.execute(
            'INSERT INTO cafes (name, username, password, role) VALUES (?, ?, ?, ?)',
            [name, username, hashedPassword, selectedRole]
        );

        res.json({
            id: result.insertId,
            name,
            username,
            role: selectedRole,
            message: 'Business created successfully'
        });
    } catch (error) {
        console.error('Create cafe error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete cafe
app.delete('/api/admin/cafes/:id', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const cafeId = parseInt(req.params.id);

        await db.execute('DELETE FROM cafes WHERE id = ?', [cafeId]);

        res.json({ message: 'Business deleted successfully' });
    } catch (error) {
        console.error('Delete cafe error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get dashboard stats for all profiles (Admin)
app.get('/api/admin/dashboard', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        // Get all cafes with their stats
        const [cafes] = await db.execute(`
            SELECT c.id, c.name, c.username, c.role, c.created_at
            FROM cafes c
            ORDER BY c.created_at DESC
        `);

        // Get stats for each cafe
        const stats = await Promise.all(cafes.map(async (cafe) => {
            if (cafe.role === 'sport') {
                // Get court reservation stats
                const [reservationStats] = await db.execute(`
                    SELECT 
                        COUNT(*) as total_reservations,
                        COALESCE(SUM(CASE WHEN paid = 1 THEN price ELSE 0 END), 0) as total_paid,
                        COALESCE(SUM(CASE WHEN paid = 0 THEN price ELSE 0 END), 0) as total_unpaid,
                        COALESCE(SUM(price), 0) as total_revenue
                    FROM court_reservations
                    WHERE cafe_id = ?
                `, [cafe.id]);

                // Get court count
                const [courtCount] = await db.execute(
                    'SELECT COUNT(*) as count FROM courts WHERE cafe_id = ?',
                    [cafe.id]
                );

                return {
                    ...cafe,
                    courts: courtCount[0].count,
                    totalReservations: reservationStats[0].total_reservations,
                    totalPaid: parseFloat(reservationStats[0].total_paid) || 0,
                    totalUnpaid: parseFloat(reservationStats[0].total_unpaid) || 0,
                    totalRevenue: parseFloat(reservationStats[0].total_revenue) || 0
                };
            } else {
                // Get table reservation stats (cafes don't have price tracking yet)
                const [reservationStats] = await db.execute(`
                    SELECT COUNT(*) as total_reservations
                    FROM reservations
                    WHERE cafe_id = ?
                `, [cafe.id]);

                // Get table count
                const [tableCount] = await db.execute(
                    'SELECT COUNT(*) as count FROM table_layouts WHERE cafe_id = ?',
                    [cafe.id]
                );

                return {
                    ...cafe,
                    tables: tableCount[0].count,
                    totalReservations: reservationStats[0].total_reservations,
                    totalPaid: 0,
                    totalUnpaid: 0,
                    totalRevenue: 0
                };
            }
        }));

        res.json(stats);
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get detailed stats for a specific profile (Admin)
app.get('/api/admin/cafes/:id/stats', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const cafeId = parseInt(req.params.id);

        // Get cafe info
        const [cafes] = await db.execute(
            'SELECT * FROM cafes WHERE id = ?',
            [cafeId]
        );

        if (cafes.length === 0) {
            return res.status(404).json({ error: 'Profile not found' });
        }

        const cafe = cafes[0];

        if (cafe.role === 'sport') {
            // Get courts with lock status
            const [courts] = await db.execute(
                'SELECT court_id, court_name, court_type, price_per_hour, price_locked FROM courts WHERE cafe_id = ?',
                [cafeId]
            );

            // Get reservation stats by date (last 30 days)
            const [dailyStats] = await db.execute(`
                SELECT 
                    reservation_date,
                    COUNT(*) as reservations,
                    COALESCE(SUM(CASE WHEN paid = 1 THEN price ELSE 0 END), 0) as paid,
                    COALESCE(SUM(CASE WHEN paid = 0 THEN price ELSE 0 END), 0) as unpaid
                FROM court_reservations
                WHERE cafe_id = ? AND reservation_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
                GROUP BY reservation_date
                ORDER BY reservation_date DESC
            `, [cafeId]);

            // Get all reservations
            const [reservations] = await db.execute(`
                SELECT * FROM court_reservations 
                WHERE cafe_id = ? 
                ORDER BY reservation_date DESC, start_time ASC
                LIMIT 100
            `, [cafeId]);

            res.json({
                cafe,
                courts,
                dailyStats,
                reservations
            });
        } else {
            // Get tables
            const [tables] = await db.execute(
                'SELECT * FROM table_layouts WHERE cafe_id = ?',
                [cafeId]
            );

            // Get reservations
            const [reservations] = await db.execute(`
                SELECT * FROM reservations 
                WHERE cafe_id = ? 
                ORDER BY reservation_date DESC
                LIMIT 100
            `, [cafeId]);

            res.json({
                cafe,
                tables,
                reservations
            });
        }
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Unlock court price (Admin only)
app.put('/api/admin/courts/:courtId/unlock', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { cafeId } = req.body;
        const courtId = req.params.courtId;

        await db.execute(
            'UPDATE courts SET price_locked = 0 WHERE cafe_id = ? AND court_id = ?',
            [cafeId, courtId]
        );

        res.json({ message: 'Price unlocked successfully' });
    } catch (error) {
        console.error('Unlock price error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update court price (Admin only)
app.put('/api/admin/courts/:courtId/price', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { cafeId, price } = req.body;
        const courtId = req.params.courtId;

        await db.execute(
            'UPDATE courts SET price_per_hour = ?, price_locked = 1 WHERE cafe_id = ? AND court_id = ?',
            [price, cafeId, courtId]
        );

        res.json({ message: 'Price updated successfully' });
    } catch (error) {
        console.error('Update price error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ============================================
// CAFE ROUTES - TABLE LAYOUT
// ============================================

// Get table layout
app.get('/api/cafe/tables', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Cafe access required' });
        }

        const [tables] = await db.execute(
            'SELECT * FROM table_layouts WHERE cafe_id = ? ORDER BY table_number',
            [req.user.id]
        );

        res.json(tables);
    } catch (error) {
        console.error('Get tables error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Save table layout (upsert)
app.post('/api/cafe/tables', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Cafe access required' });
        }

        const { tables } = req.body;
        const cafeId = req.user.id;

        // Delete existing tables
        await db.execute('DELETE FROM table_layouts WHERE cafe_id = ?', [cafeId]);

        // Insert new tables
        if (tables && tables.length > 0) {
            const values = tables.map(table => [
                cafeId,
                table.id,
                table.type,
                table.x,
                table.y,
                table.number
            ]);

            await db.query(
                'INSERT INTO table_layouts (cafe_id, table_id, table_type, position_x, position_y, table_number) VALUES ?',
                [values]
            );
        }

        res.json({ message: 'Table layout saved successfully' });
    } catch (error) {
        console.error('Save tables error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete all tables
app.delete('/api/cafe/tables', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Cafe access required' });
        }

        await db.execute('DELETE FROM table_layouts WHERE cafe_id = ?', [req.user.id]);
        await db.execute('DELETE FROM reservations WHERE cafe_id = ?', [req.user.id]);

        res.json({ message: 'All tables deleted successfully' });
    } catch (error) {
        console.error('Delete tables error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ============================================
// CAFE ROUTES - RESERVATIONS
// ============================================

// Get all reservations
app.get('/api/cafe/reservations', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Cafe access required' });
        }

        const [reservations] = await db.execute(
            'SELECT * FROM reservations WHERE cafe_id = ? ORDER BY reservation_date DESC',
            [req.user.id]
        );

        res.json(reservations);
    } catch (error) {
        console.error('Get reservations error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create/Update reservation
app.post('/api/cafe/reservations', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Cafe access required' });
        }

        const { table_id, first_name, last_name, phone, reservation_date } = req.body;
        const cafeId = req.user.id;

        // Check if reservation exists
        const [existing] = await db.execute(
            'SELECT id FROM reservations WHERE cafe_id = ? AND table_id = ?',
            [cafeId, table_id]
        );

        if (existing.length > 0) {
            // Update
            await db.execute(
                'UPDATE reservations SET first_name = ?, last_name = ?, phone = ?, reservation_date = ? WHERE id = ?',
                [first_name, last_name, phone, reservation_date, existing[0].id]
            );
            res.json({ message: 'Reservation updated successfully', id: existing[0].id });
        } else {
            // Create
            const [result] = await db.execute(
                'INSERT INTO reservations (cafe_id, table_id, first_name, last_name, phone, reservation_date) VALUES (?, ?, ?, ?, ?, ?)',
                [cafeId, table_id, first_name, last_name, phone, reservation_date]
            );
            res.json({ message: 'Reservation created successfully', id: result.insertId });
        }
    } catch (error) {
        console.error('Save reservation error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete reservation
app.delete('/api/cafe/reservations/:tableId', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Cafe access required' });
        }

        await db.execute(
            'DELETE FROM reservations WHERE cafe_id = ? AND table_id = ?',
            [req.user.id, req.params.tableId]
        );

        res.json({ message: 'Reservation deleted successfully' });
    } catch (error) {
        console.error('Delete reservation error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Clean expired reservations
app.post('/api/cafe/reservations/clean-expired', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Cafe access required' });
        }

        const today = new Date().toISOString().split('T')[0];
        const [result] = await db.execute(
            'DELETE FROM reservations WHERE cafe_id = ? AND reservation_date < ?',
            [req.user.id, today]
        );

        res.json({ message: `Deleted ${result.affectedRows} expired reservations` });
    } catch (error) {
        console.error('Clean expired error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ============================================
// SPORT ROUTES - COURTS
// ============================================

// Get court layout
app.get('/api/sport/courts', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        const [courts] = await db.execute(
            'SELECT * FROM courts WHERE cafe_id = ? ORDER BY court_number',
            [req.user.id]
        );

        res.json(courts);
    } catch (error) {
        console.error('Get courts error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Save court layout (upsert)
app.post('/api/sport/courts', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        const { courts } = req.body;
        const cafeId = req.user.id;

        // Delete existing courts
        await db.execute('DELETE FROM courts WHERE cafe_id = ?', [cafeId]);

        // Insert new courts
        if (courts && courts.length > 0) {
            const values = courts.map(court => [
                cafeId,
                court.id,
                court.type,
                court.name || `Teren ${court.number}`,
                court.x,
                court.y,
                court.number,
                court.pricePerHour || 0
            ]);

            await db.query(
                'INSERT INTO courts (cafe_id, court_id, court_type, court_name, position_x, position_y, court_number, price_per_hour) VALUES ?',
                [values]
            );
        }

        res.json({ message: 'Court layout saved successfully' });
    } catch (error) {
        console.error('Save courts error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete all courts
app.delete('/api/sport/courts', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        await db.execute('DELETE FROM courts WHERE cafe_id = ?', [req.user.id]);
        await db.execute('DELETE FROM court_reservations WHERE cafe_id = ?', [req.user.id]);

        res.json({ message: 'All courts deleted successfully' });
    } catch (error) {
        console.error('Delete courts error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update single court
app.put('/api/sport/courts/:courtId', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        const { name, pricePerHour } = req.body;
        const courtId = req.params.courtId;
        const cafeId = req.user.id;

        // Check if court exists and if price is locked
        const [existing] = await db.execute(
            'SELECT price_per_hour, price_locked FROM courts WHERE cafe_id = ? AND court_id = ?',
            [cafeId, courtId]
        );

        if (existing.length === 0) {
            return res.status(404).json({ error: 'Court not found' });
        }

        const currentPrice = parseFloat(existing[0].price_per_hour) || 0;
        const newPrice = parseFloat(pricePerHour) || 0;
        const isLocked = existing[0].price_locked === 1;

        // If price is locked and trying to change price, deny
        if (isLocked && newPrice !== currentPrice) {
            return res.status(403).json({ error: 'Cena je zaključana. Kontaktirajte administratora za izmenu.' });
        }

        // If setting price for first time (from 0 to something), lock it
        let shouldLock = false;
        if (currentPrice === 0 && newPrice > 0) {
            shouldLock = true;
        }

        if (shouldLock) {
            await db.execute(
                'UPDATE courts SET court_name = ?, price_per_hour = ?, price_locked = 1 WHERE cafe_id = ? AND court_id = ?',
                [name, newPrice, cafeId, courtId]
            );
        } else {
            await db.execute(
                'UPDATE courts SET court_name = ? WHERE cafe_id = ? AND court_id = ?',
                [name, cafeId, courtId]
            );
        }

        res.json({ message: 'Court updated successfully', priceLocked: shouldLock || isLocked });
    } catch (error) {
        console.error('Update court error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ============================================
// SPORT ROUTES - COURT RESERVATIONS
// ============================================

// Get all court reservations
app.get('/api/sport/reservations', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        const [reservations] = await db.execute(
            'SELECT * FROM court_reservations WHERE cafe_id = ? ORDER BY reservation_date DESC, start_time ASC',
            [req.user.id]
        );

        res.json(reservations);
    } catch (error) {
        console.error('Get court reservations error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get reservations for a specific court
app.get('/api/sport/reservations/:courtId', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        const courtId = req.params.courtId;
        const { date } = req.query;

        let query = 'SELECT * FROM court_reservations WHERE cafe_id = ? AND court_id = ?';
        let params = [req.user.id, courtId];

        if (date) {
            query += ' AND reservation_date = ?';
            params.push(date);
        }

        query += ' ORDER BY reservation_date DESC, start_time ASC';

        const [reservations] = await db.execute(query, params);

        res.json(reservations);
    } catch (error) {
        console.error('Get court reservations error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create court reservation
app.post('/api/sport/reservations', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        const { court_id, first_name, last_name, phone, reservation_date, start_time, end_time, price } = req.body;
        const cafeId = req.user.id;

        // Check for overlapping reservations
        const [overlapping] = await db.execute(
            `SELECT id FROM court_reservations 
             WHERE cafe_id = ? AND court_id = ? AND reservation_date = ?
             AND ((start_time < ? AND end_time > ?) OR (start_time < ? AND end_time > ?) OR (start_time >= ? AND end_time <= ?))`,
            [cafeId, court_id, reservation_date, end_time, start_time, end_time, start_time, start_time, end_time]
        );

        if (overlapping.length > 0) {
            return res.status(400).json({ error: 'Termin se preklapa sa postojećom rezervacijom' });
        }

        const [result] = await db.execute(
            'INSERT INTO court_reservations (cafe_id, court_id, first_name, last_name, phone, reservation_date, start_time, end_time, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [cafeId, court_id, first_name, last_name, phone, reservation_date, start_time, end_time, price || 0]
        );

        res.json({ message: 'Reservation created successfully', id: result.insertId });
    } catch (error) {
        console.error('Create court reservation error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete court reservation
app.delete('/api/sport/reservations/:reservationId', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        await db.execute(
            'DELETE FROM court_reservations WHERE cafe_id = ? AND id = ?',
            [req.user.id, req.params.reservationId]
        );

        res.json({ message: 'Reservation deleted successfully' });
    } catch (error) {
        console.error('Delete court reservation error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Mark court reservation as paid (cannot be undone)
app.put('/api/sport/reservations/:reservationId/paid', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        // Check if already paid
        const [existing] = await db.execute(
            'SELECT paid FROM court_reservations WHERE cafe_id = ? AND id = ?',
            [req.user.id, req.params.reservationId]
        );

        if (existing.length === 0) {
            return res.status(404).json({ error: 'Reservation not found' });
        }

        if (existing[0].paid === 1) {
            return res.status(400).json({ error: 'Rezervacija je već označena kao plaćena' });
        }

        await db.execute(
            'UPDATE court_reservations SET paid = 1 WHERE cafe_id = ? AND id = ?',
            [req.user.id, req.params.reservationId]
        );

        res.json({ message: 'Reservation marked as paid' });
    } catch (error) {
        console.error('Mark paid error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Clean expired court reservations
app.post('/api/sport/reservations/clean-expired', authenticateToken, async (req, res) => {
    try {
        if (req.user.type !== 'cafe') {
            return res.status(403).json({ error: 'Sport access required' });
        }

        const today = new Date().toISOString().split('T')[0];
        const [result] = await db.execute(
            'DELETE FROM court_reservations WHERE cafe_id = ? AND reservation_date < ?',
            [req.user.id, today]
        );

        res.json({ message: `Deleted ${result.affectedRows} expired reservations` });
    } catch (error) {
        console.error('Clean expired court reservations error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Start server
initDB().then(() => {
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on http://localhost:${PORT}`);
        console.log(`Also accessible on your network at http://YOUR_IP:${PORT}`);
        console.log(`For iOS testing, use ngrok: ngrok http ${PORT}`);
    });
});

