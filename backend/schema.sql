-- SocioSolve System (S3) - Team ID: GI2026030
-- Team: Ayush Singh (2503601530045) & Hariom Jee Rai (2503601530059)
-- Database: sociosolve_db

CREATE DATABASE IF NOT EXISTS sociosolve_db;
USE sociosolve_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    date_of_birth DATE,
    gender VARCHAR(50),
    state VARCHAR(100),
    village VARCHAR(150),
    password_hash VARCHAR(255),
    password_reset_token_hash CHAR(64),
    password_reset_expires_at BIGINT,
    role ENUM('citizen', 'university_solver', 'industry_solver', 'admin') DEFAULT 'citizen',
    organization VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Societal Problems Table (Core Citizen Submission)
CREATE TABLE IF NOT EXISTS problems (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    urgency ENUM('Low', 'Medium', 'High', 'Critical') DEFAULT 'Medium',
    status ENUM('Reported', 'Analyzed', 'Matched', 'In Progress', 'Resolved') DEFAULT 'Reported',
    location_name VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    citizen_name VARCHAR(150) NOT NULL,
    citizen_contact VARCHAR(100),
    upvotes INT DEFAULT 1,
    ai_summary TEXT,
    ai_urgency_score INT DEFAULT 50,
    matched_solver_type VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Solutions Table (Universities & Industries collaboration)
CREATE TABLE IF NOT EXISTS solutions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    problem_id INT NOT NULL,
    solver_name VARCHAR(200) NOT NULL,
    solver_type ENUM('University / Academia', 'Industry / Corporate', 'NGO / Community') NOT NULL,
    proposal_title VARCHAR(255) NOT NULL,
    proposal_details TEXT NOT NULL,
    estimated_cost VARCHAR(100),
    estimated_timeline VARCHAR(100),
    status ENUM('Proposed', 'Accepted', 'Under Implementation', 'Completed') DEFAULT 'Proposed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

-- 4. Impact & Verification Tracking
CREATE TABLE IF NOT EXISTS impact_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    problem_id INT NOT NULL,
    solution_id INT,
    beneficiaries_reached INT DEFAULT 0,
    citizen_satisfaction_rating INT DEFAULT 5,
    outcome_summary TEXT,
    verified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

-- 5. Early Warning & Hazard Alerts (GIS / Sachet / IMD inspired)
CREATE TABLE IF NOT EXISTS emergency_alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    severity ENUM('Advisory', 'Watch', 'Warning', 'Emergency') DEFAULT 'Warning',
    category VARCHAR(100) NOT NULL,
    region VARCHAR(200) NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sample Seed Data for immediate testing
INSERT INTO problems (title, description, category, urgency, status, location_name, latitude, longitude, citizen_name, citizen_contact, upvotes, ai_summary, ai_urgency_score, matched_solver_type)
VALUES
('Contaminated Drinking Water Supply in Sector 14', 'The municipal water pipeline has been leaking sewage into drinking supply lines for 5 days. Water is discolored and causing illnesses.', 'Water & Sanitation', 'Critical', 'Matched', 'Sector 14 Community Center, Rohini', 28.7183, 77.1234, 'Ramesh Kumar', 'ramesh.k@example.com', 48, 'High health hazard. Potential pathogen contamination. Recommend immediate filtration unit & pipeline overhaul.', 92, 'University Chemical & Civil Eng Dept'),
('Dangerous Potholes Causing Frequent Bike Accidents', 'Major crater-sized potholes near Metro Pillar 128 leading to severe traffic congestion and multiple bike skid accidents.', 'Roads & Infrastructure', 'High', 'In Progress', 'MG Road Junction, Ward 9', 28.6139, 77.2090, 'Priya Sharma', 'priya.s@example.com', 35, 'Structural road base degradation. Traffic risk. Cold mix asphalt polymer repair needed.', 78, 'Civil Engineering Labs & Municipal Contractor'),
('Open Garbage Dumping & Burning Toxic Smog', 'Illegal dumping of plastic and industrial waste behind government school. Burning creates severe smoke affecting children.', 'Environment & Pollution', 'Critical', 'Reported', 'Near Sarvodaya Vidyalaya, Mayur Vihar', 28.6012, 77.2985, 'Sunil Verma', 'sunil.v@example.com', 62, 'Severe air quality degradation with hazardous PM2.5 emissions. Needs immediate bio-remediation and waste segregation.', 89, 'Environmental Sciences Faculty + Recycler Network');
SELECT * FROM problems;
SELECT * FROM users;
