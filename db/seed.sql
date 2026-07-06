-- Seed data for testing and demo purposes
-- Assumes db/schema.sql has been fully imported.

USE real_estate;

-- Insert an Admin
INSERT INTO USER (user_id, name, email, password, phone) 
VALUES (1, 'System Admin', 'admin@test.com', 'admin123', '0000000000')
ON DUPLICATE KEY UPDATE name=name;
INSERT INTO USER_ROLE (user_id, role) VALUES (1, 'admin') ON DUPLICATE KEY UPDATE role=role;

-- Insert an Agent
INSERT INTO USER (user_id, name, email, password, phone) 
VALUES (2, 'Agent Smith', 'agent@test.com', 'agent123', '1111111111')
ON DUPLICATE KEY UPDATE name=name;
INSERT INTO USER_ROLE (user_id, role) VALUES (2, 'agent') ON DUPLICATE KEY UPDATE role=role;
INSERT INTO AGENT (agent_id, commission_rate, joining_date) VALUES (2, 5.00, '2025-01-01') ON DUPLICATE KEY UPDATE commission_rate=commission_rate;

-- Insert an Owner
INSERT INTO USER (user_id, name, email, password, phone) 
VALUES (3, 'Owner Johnson', 'owner@test.com', 'owner123', '2222222222')
ON DUPLICATE KEY UPDATE name=name;
INSERT INTO USER_ROLE (user_id, role) VALUES (3, 'owner') ON DUPLICATE KEY UPDATE role=role;
INSERT INTO OWNER (owner_id) VALUES (3) ON DUPLICATE KEY UPDATE owner_id=owner_id;

-- Insert a Client
INSERT INTO USER (user_id, name, email, password, phone) 
VALUES (4, 'Client Doe', 'client@test.com', 'client123', '3333333333')
ON DUPLICATE KEY UPDATE name=name;
INSERT INTO USER_ROLE (user_id, role) VALUES (4, 'client') ON DUPLICATE KEY UPDATE role=role;
INSERT INTO CLIENT (client_id, client_type, preferred_area, budget) VALUES (4, 'individual', NULL, 5000000) ON DUPLICATE KEY UPDATE client_type=client_type;
