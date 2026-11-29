-- 1. Create and select the database
CREATE DATABASE IF NOT EXISTS yorkstore;
USE yorkstore;

-- 2. Address table
CREATE TABLE Address (
    id INT AUTO_INCREMENT PRIMARY KEY,
    street VARCHAR(100) NOT NULL,
    province VARCHAR(20) NOT NULL,
    country VARCHAR(50) NOT NULL,
    zip VARCHAR(20) NOT NULL,
    phone VARCHAR(20)
);

-- 3. Customer & Admin table
-- Extended with email, password, creditCard, and role for authentication and admin features
CREATE TABLE Customer (
    id INT AUTO_INCREMENT PRIMARY KEY,
    firstName VARCHAR(50) NOT NULL,
    lastName VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    creditCard VARCHAR(20),
    role ENUM('CUSTOMER', 'ADMIN') DEFAULT 'CUSTOMER',
    addressID INT,
    FOREIGN KEY (addressID) REFERENCES Address(id) ON DELETE SET NULL
);

-- 4. Item (Product) table
-- Extended with imageUrl and TEXT description
CREATE TABLE Item (
    itemID VARCHAR(20) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(60) NOT NULL,
    brand VARCHAR(60) NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    price DECIMAL(10, 2) NOT NULL,
    imageUrl VARCHAR(255)
);

-- 5. Purchase Order (PO) table
-- Stores order-level details (date, total amount, shipping address, payment status)
CREATE TABLE PO (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customerID INT NOT NULL,
    dateOfPurchase DATETIME DEFAULT CURRENT_TIMESTAMP,
    totalAmount DECIMAL(10, 2) NOT NULL,
    shippingAddress VARCHAR(255) NOT NULL,
    status VARCHAR(20) DEFAULT 'APPROVED',
    FOREIGN KEY (customerID) REFERENCES Customer(id)
);

-- 6. Purchase Order Items (POItem) table
-- Allows a single order (PO) to contain multiple different items
CREATE TABLE POItem (
    id INT AUTO_INCREMENT PRIMARY KEY,
    poID INT NOT NULL,
    itemID VARCHAR(20) NOT NULL,
    quantity INT NOT NULL,
    priceAtPurchase DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (poID) REFERENCES PO(id) ON DELETE CASCADE,
    FOREIGN KEY (itemID) REFERENCES Item(itemID)
);

-- ==========================================
-- Initial Seed Data for Testing
-- ==========================================

-- Sample Addresses
INSERT INTO Address (street, province, country, zip, phone) VALUES 
('567 Yonge St', 'ON', 'Canada', 'K1E 6T5', '647-123-4567'),
('189 Keele St', 'ON', 'Canada', 'K3C 9T5', '416-123-9568');

-- Sample Admin and Customer Accounts
INSERT INTO Customer (firstName, lastName, email, password, creditCard, role, addressID) VALUES 
('Admin', 'User', 'admin@yorkstore.com', 'admin123', NULL, 'ADMIN', 1),
('John', 'Doe', 'john@yorku.ca', 'pass123', '4532-1111-2222-3333', 'CUSTOMER', 2);

-- Sample Catalog Items
INSERT INTO Item (itemID, name, description, category, brand, quantity, price, imageUrl) VALUES 
('b001', 'Little Prince', 'A classic book for all ages.', 'Book', 'Penguin', 100, 20.00, 'https://placehold.co/300x300?text=Little+Prince'),
('c001', 'iPad Air', 'A portable tablet device for personal use.', 'Electronics', 'Apple', 50, 500.00, 'https://placehold.co/300x300?text=iPad+Air'),
('d001', 'XPS 13 Laptop', 'A lightweight laptop for work and study.', 'Electronics', 'Dell', 30, 1500.00, 'https://placehold.co/300x300?text=Dell+Laptop'),
('a001', 'Classic Hoodie', 'Comfortable cotton hoodie.', 'Apparel', 'Nike', 80, 65.00, 'https://placehold.co/300x300?text=Hoodie');


CREATE TABLE IF NOT EXISTS CartItem (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customerID INT NOT NULL,
    itemID VARCHAR(20) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    UNIQUE KEY unique_cart_item (customerID, itemID),
    FOREIGN KEY (customerID) REFERENCES Customer(id) ON DELETE CASCADE,
    FOREIGN KEY (itemID) REFERENCES Item(itemID) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS WishlistItem (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customerID INT NOT NULL,
    itemID VARCHAR(20) NOT NULL,
    UNIQUE KEY unique_wishlist_item (customerID, itemID),
    FOREIGN KEY (customerID) REFERENCES Customer(id) ON DELETE CASCADE,
    FOREIGN KEY (itemID) REFERENCES Item(itemID) ON DELETE CASCADE
);