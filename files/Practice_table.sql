-- ═════════════════════════════════════════════════════════════════
--  SCHEMA — Real Estate Management System
--  Database : real_estate
-- ═════════════════════════════════════════════════════════════════

CREATE DATABASE real_estate;
USE real_estate;

-- ─────────────────────────────────────────
-- 1. USER
-- ─────────────────────────────────────────
CREATE TABLE USER (
    user_id  INT          PRIMARY KEY AUTO_INCREMENT,
    name     VARCHAR(100) NOT NULL,
    email    VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone    VARCHAR(15)
);

-- ─────────────────────────────────────────
-- 2. AGENT
-- ─────────────────────────────────────────
CREATE TABLE AGENT (
    agent_id        INT            PRIMARY KEY,
    commission_rate DECIMAL(5,2)   NOT NULL,
    joining_date    DATE           NOT NULL,
    FOREIGN KEY (agent_id) REFERENCES USER(user_id)
);

-- ─────────────────────────────────────────
-- 3. OWNER
-- ─────────────────────────────────────────
CREATE TABLE OWNER (
    owner_id INT PRIMARY KEY,
    FOREIGN KEY (owner_id) REFERENCES USER(user_id)
);

-- ─────────────────────────────────────────
-- 4. CITY
-- ─────────────────────────────────────────
CREATE TABLE CITY (
    city_id INT          PRIMARY KEY AUTO_INCREMENT,
    name    VARCHAR(100) NOT NULL,
    state   VARCHAR(100) NOT NULL
);

-- ─────────────────────────────────────────
-- 5. LOCALITY
-- ─────────────────────────────────────────
CREATE TABLE LOCALITY (
    area_id INT         PRIMARY KEY AUTO_INCREMENT,
    name    VARCHAR(100) NOT NULL,
    pincode VARCHAR(10)  NOT NULL,
    city_id INT          NOT NULL,
    FOREIGN KEY (city_id) REFERENCES CITY(city_id)
);

-- ─────────────────────────────────────────
-- 6. CLIENT
-- ─────────────────────────────────────────
CREATE TABLE CLIENT (
    client_id      INT            PRIMARY KEY,
    client_type    VARCHAR(50),
    preferred_area INT,
    budget         DECIMAL(15,2),
    FOREIGN KEY (client_id)      REFERENCES USER(user_id),
    FOREIGN KEY (preferred_area) REFERENCES LOCALITY(area_id)
);

-- ─────────────────────────────────────────
-- 7. PROPERTY
-- ─────────────────────────────────────────
CREATE TABLE PROPERTY (
    property_id   INT            PRIMARY KEY AUTO_INCREMENT,
    address       VARCHAR(255)   NOT NULL,
    property_type VARCHAR(20)    NOT NULL,
    size_sqft     DECIMAL(10,2),
    built_year    INT,
    bedrooms      INT,
    area_id       INT            NOT NULL,
    FOREIGN KEY (area_id) REFERENCES LOCALITY(area_id)
);

-- ─────────────────────────────────────────
-- 8. OWNERSHIP
-- ─────────────────────────────────────────
CREATE TABLE OWNERSHIP (
    owner_id    INT  NOT NULL,
    property_id INT  NOT NULL,
    start_date  DATE NOT NULL,
    end_date    DATE,
    PRIMARY KEY (owner_id, property_id, start_date),
    FOREIGN KEY (owner_id)    REFERENCES OWNER(owner_id),
    FOREIGN KEY (property_id) REFERENCES PROPERTY(property_id)
);

-- ─────────────────────────────────────────
-- 9. AMENITY_LAND
-- ─────────────────────────────────────────
CREATE TABLE AMENITY_LAND (
    property_id     INT            PRIMARY KEY,
    plot_length     DECIMAL(10,2),
    plot_width      DECIMAL(10,2),
    boundary_wall   VARCHAR(50),
    num_open_sides  INT,
    land_use_type   VARCHAR(50),
    is_labled       BOOLEAN        DEFAULT FALSE,
    is_gated_colony BOOLEAN        DEFAULT FALSE,
    FOREIGN KEY (property_id) REFERENCES PROPERTY(property_id)
);

-- ─────────────────────────────────────────
-- 10. AMENITY_HOUSE
-- ─────────────────────────────────────────
CREATE TABLE AMENITY_HOUSE (
    property_id        INT          PRIMARY KEY,
    num_floors         INT,
    private_garden     BOOLEAN      DEFAULT FALSE,
    terrace_area       DECIMAL(10,2),
    servant_room_count INT          DEFAULT 0,
    pooja_room_count   INT          DEFAULT 0,
    parking_type       VARCHAR(50),
    construction_type  VARCHAR(50),
    FOREIGN KEY (property_id) REFERENCES PROPERTY(property_id)
);

-- ─────────────────────────────────────────
-- 11. AMENITY_FLAT
-- ─────────────────────────────────────────
CREATE TABLE AMENITY_FLAT (
    property_id        INT          PRIMARY KEY,
    apartment_type     VARCHAR(20),
    floor_number       INT,
    total_floors       INT,
    balcony_count      INT          DEFAULT 0,
    maintenance_charge DECIMAL(10,2),
    has_lift           BOOLEAN      DEFAULT FALSE,
    parking_spaces     INT          DEFAULT 0,
    FOREIGN KEY (property_id) REFERENCES PROPERTY(property_id)
);

-- ─────────────────────────────────────────
-- 12. LISTING
-- ─────────────────────────────────────────
CREATE TABLE LISTING (
    property_id    INT          NOT NULL,
    listing_date   DATE         NOT NULL,
    listing_no     INT          NOT NULL,
    listing_type   VARCHAR(10)  NOT NULL,
    expected_price DECIMAL(15,2),
    status         VARCHAR(20)  NOT NULL DEFAULT 'pending',
    agent_id       INT          NOT NULL,
    available_from DATE         NOT NULL DEFAULT (CURDATE()),
    available_to   DATE,
    PRIMARY KEY (property_id, listing_date, listing_no),
    FOREIGN KEY (property_id) REFERENCES PROPERTY(property_id),
    FOREIGN KEY (agent_id)    REFERENCES AGENT(agent_id)
);

-- ─────────────────────────────────────────
-- 13. VISIT
-- ─────────────────────────────────────────
CREATE TABLE VISIT (
    property_id     INT         NOT NULL,
    client_id       INT         NOT NULL,
    visit_date      DATE        NOT NULL,
    listing_date    DATE        NOT NULL,
    listing_no      INT         NOT NULL,
    visit_time      TIME,
    visit_status    VARCHAR(20) NOT NULL DEFAULT 'requested',
    feedback        TEXT,
    property_rating INT,
    agent_id        INT,
    PRIMARY KEY (property_id, client_id, visit_date),
    FOREIGN KEY (property_id, listing_date, listing_no)
        REFERENCES LISTING(property_id, listing_date, listing_no),
    FOREIGN KEY (client_id) REFERENCES CLIENT(client_id),
    FOREIGN KEY (agent_id)  REFERENCES AGENT(agent_id)
);

-- ─────────────────────────────────────────
-- 14. TRANSACTION
-- ─────────────────────────────────────────
CREATE TABLE TRANSACTION (
    transaction_id       INT            PRIMARY KEY AUTO_INCREMENT,
    property_id          INT            NOT NULL,
    listing_date         DATE           NOT NULL,
    listing_no           INT            NOT NULL,
    agent_id             INT            NOT NULL,
    client_id            INT            NOT NULL,
    transaction_status   VARCHAR(20)    NOT NULL,
    transaction_type     VARCHAR(10)    NOT NULL,
    transaction_date     DATE           NOT NULL,
    final_price          DECIMAL(15,2)  NOT NULL,
    commission_rate_used DECIMAL(5,2)   NOT NULL,
    payment_mode         VARCHAR(50),
    start_date           DATE,
    end_date             DATE,
    FOREIGN KEY (property_id, listing_date, listing_no)
        REFERENCES LISTING(property_id, listing_date, listing_no),
    FOREIGN KEY (agent_id)  REFERENCES AGENT(agent_id),
    FOREIGN KEY (client_id) REFERENCES CLIENT(client_id)
);

-- ─────────────────────────────────────────
-- 15. USER_ROLE
-- ─────────────────────────────────────────
CREATE TABLE USER_ROLE (
    user_id INT         NOT NULL,
    role    VARCHAR(20) NOT NULL,
    PRIMARY KEY (user_id, role),
    FOREIGN KEY (user_id) REFERENCES USER(user_id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────
-- 16. INDEXES for Performance
-- ─────────────────────────────────────────
CREATE INDEX idx_user_email ON USER(email);
CREATE INDEX idx_property_area ON PROPERTY(area_id);
CREATE INDEX idx_listing_status ON LISTING(status);
CREATE INDEX idx_listing_type ON LISTING(listing_type);
CREATE INDEX idx_visit_status ON VISIT(visit_status);
CREATE INDEX idx_transaction_status ON TRANSACTION(transaction_status);
CREATE INDEX idx_ownership_dates ON OWNERSHIP(start_date, end_date);
CREATE INDEX idx_transaction_dates ON TRANSACTION(start_date, end_date);
CREATE INDEX idx_listing_availability ON LISTING(available_from, available_to);