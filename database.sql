-- Database Schema for Table Reservation System
-- Import this file in phpMyAdmin

CREATE DATABASE IF NOT EXISTS table_reservation_db;
USE table_reservation_db;

-- Admin table
CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cafes/Sports table (unified for both roles)
CREATE TABLE IF NOT EXISTS cafes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('kafic', 'sport') DEFAULT 'kafic',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tables layout (stolovi) - for cafes
CREATE TABLE IF NOT EXISTS table_layouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cafe_id INT NOT NULL,
    table_id VARCHAR(50) NOT NULL,
    table_type ENUM('barski', 'sedenje', 'separe') NOT NULL,
    position_x INT NOT NULL,
    position_y INT NOT NULL,
    table_number INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cafe_id) REFERENCES cafes(id) ON DELETE CASCADE,
    UNIQUE KEY unique_table (cafe_id, table_id)
);

-- Reservations for cafe tables (one per table)
CREATE TABLE IF NOT EXISTS reservations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cafe_id INT NOT NULL,
    table_id VARCHAR(50) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    reservation_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cafe_id) REFERENCES cafes(id) ON DELETE CASCADE,
    INDEX idx_cafe_table (cafe_id, table_id),
    INDEX idx_date (reservation_date)
);

-- Sports courts (tereni) - for sport role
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
);

-- Court reservations (multiple per court per day)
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
);

-- Note: Default admin is created by setup.js script
-- Username: admin, Password: admin123
-- Change password after first login!

-- Add role column to existing cafes table if it doesn't exist
-- Run this if you have existing data:
-- ALTER TABLE cafes ADD COLUMN role ENUM('kafic', 'sport') DEFAULT 'kafic' AFTER password;

