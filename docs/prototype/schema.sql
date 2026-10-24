CREATE DATABASE IF NOT EXISTS sportklub CHARACTER SET utf8mb4;
USE sportklub;
CREATE TABLE IF NOT EXISTS clients(
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    group_name VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX(full_name),
    INDEX(phone)
);
CREATE TABLE IF NOT EXISTS users(
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('admin', 'coach', 'owner', 'accountant', 'client') NOT NULL,
    client_id INT NULL,
    FOREIGN KEY(client_id) REFERENCES clients(id)
);
CREATE TABLE IF NOT EXISTS memberships(
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    CHECK(end_date >= start_date),
    FOREIGN KEY(client_id) REFERENCES clients(id)
);
CREATE TABLE IF NOT EXISTS payments(
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    membership_id INT NULL,
    paid_on DATE NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    status ENUM('paid', 'pending') NOT NULL DEFAULT 'paid',
    FOREIGN KEY(client_id) REFERENCES clients(id),
    FOREIGN KEY(membership_id) REFERENCES memberships(id)
);
CREATE TABLE IF NOT EXISTS classes(
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    class_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    group_name VARCHAR(50) NULL,
    coach_id INT NOT NULL,
    CHECK(end_time > start_time),
    FOREIGN KEY(coach_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS attendance(
    id INT AUTO_INCREMENT PRIMARY KEY,
    class_id INT NOT NULL,
    client_id INT NOT NULL,
    status ENUM('present', 'absent', 'late') NOT NULL,
    marked_by INT NOT NULL,
    UNIQUE(class_id, client_id),
    FOREIGN KEY(class_id) REFERENCES classes(id),
    FOREIGN KEY(client_id) REFERENCES clients(id)
);
CREATE TABLE IF NOT EXISTS audit(
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(30),
    entity VARCHAR(30),
    entity_id INT,
    at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);