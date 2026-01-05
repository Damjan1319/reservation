const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setupDatabase() {
    console.log('🚀 Starting database setup...\n');

    // Database configuration
    const config = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true
    };

    const dbName = process.env.DB_NAME || 'table_reservation_db';

    try {
        // Connect to MySQL (without database)
        console.log('📡 Connecting to MySQL...');
        const connection = await mysql.createConnection(config);
        console.log('✅ Connected to MySQL\n');

        // Read SQL file
        console.log('📖 Reading database schema...');
        const sqlFile = path.join(__dirname, 'database.sql');
        const sql = fs.readFileSync(sqlFile, 'utf8');
        console.log('✅ Schema file loaded\n');

        // Execute SQL
        console.log('🔧 Creating database and tables...');
        await connection.query(sql);
        console.log('✅ Database and tables created successfully!\n');

        // Insert default admin (if not exists)
        console.log('👤 Setting up default admin...');
        try {
            await connection.query(
                `INSERT IGNORE INTO ${dbName}.admins (username, password) VALUES (?, ?)`,
                ['admin', 'admin123']
            );
            console.log('✅ Default admin created (username: admin, password: admin123)\n');
        } catch (err) {
            console.log('ℹ️  Admin already exists or table not found\n');
        }

        await connection.end();
        console.log('🎉 Database setup completed successfully!\n');
        console.log('📝 Next steps:');
        console.log('   1. Run: npm start');
        console.log('   2. Open: http://localhost:3000');
        console.log('   3. Login as admin: admin / admin123\n');

    } catch (error) {
        console.error('❌ Setup error:', error.message);
        console.error('\n💡 Make sure:');
        console.error('   - MySQL is running');
        console.error('   - MySQL credentials are correct in .env file');
        console.error('   - You have permission to create databases\n');
        process.exit(1);
    }
}

setupDatabase();


