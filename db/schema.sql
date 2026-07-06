

--  SCHEMA Real Estate Management System

--  Database : real_estate

CREATE DATABASE real_estate;

USE real_estate;

-- 1. USER

TE TABLE USER (

    user_id  INT          PRIMARY KEY AUTO_INCREMENT,

    name     VARCHAR(100) NOT NULL,

    email    VARCHAR(100) NOT NULL UNIQUE,

    password VARCHAR(255) NOT NULL,

    phone    VARCHAR(15)

);



 2. AGENT


CREATE TABLE AGENT (

    agent_id        INT            PRIMARY KEY,

    commission_rate DECIMAL(5,2)   NOT NULL,

    joining_date    DATE           NOT NULL,

    FOREIGN KEY (agent_id) REFERENCES USER(user_id)

);



-- 3. OWNER

CREATE TABLE OWNER (

    owner_id INT PRIMARY KEY,

    FOREIGN KEY (owner_id) REFERENCES USER(user_id)

);




-- 4. CITY


CREATE TABLE CITY (

    city_id INT          PRIMARY KEY AUTO_INCREMENT,

    name    VARCHAR(100) NOT NULL,

    state   VARCHAR(100) NOT NULL

);

-- 5. LOCALITCREATE TABLE LOCALITY (

    area_id INT         PRIMARY KEY AUTO_INCREMENT,

    name    VARCHAR(100) NOT NULL,

    pincode VARCHAR(10)  NOT NULL,

    city_id INT          NOT NULL,

    FOREIGN KEY (city_id) REFERENCES CITY(city_id)

);


-- 6. CLIENT
CREATE TABLE CLIENT (

    client_id      INT            PRIMARY KEY,

    client_type    VARCHAR(50),

    preferred_area INT,

    budget         DECIMAL(15,2),

    FOREIGN KEY (client_id)      REFERENCES USER(user_id),

    FOREIGN KEY (preferred_area) REFERENCES LOCALITY(area_id)

);


-- 7. PROPERTY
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


-- 8. OWNERSHIP
CREATE TABLE OWNERSHIP (

    owner_id    INT  NOT NULL,

    property_id INT  NOT NULL,

    start_date  DATE NOT NULL,

    end_date    DATE,

    PRIMARY KEY (owner_id, property_id, start_date),

    FOREIGN KEY (owner_id)    REFERENCES OWNER(owner_id),

    FOREIGN KEY (property_id) REFERENCES PROPERTY(property_id)

);


-- 9. AMENITY_LAND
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


-- 10. AMENITY_HOUSE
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



-- 11. AMENITY_FLAT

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



-- 12. LISTING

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




-- 13. VISIT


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




-- 14. TRANSACTION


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




-- 15. USER_ROLE


CREATE TABLE USER_ROLE (

    user_id INT         NOT NULL,

    role    VARCHAR(20) NOT NULL,

    PRIMARY KEY (user_id, role),

    FOREIGN KEY (user_id) REFERENCES USER(user_id) ON DELETE CASCADE

);




-- 16. INDEXES for Performance


CREATE INDEX idx_user_email ON USER(email);

CREATE INDEX idx_property_area ON PROPERTY(area_id);

CREATE INDEX idx_listing_status ON LISTING(status);

CREATE INDEX idx_listing_type ON LISTING(listing_type);

CREATE INDEX idx_visit_status ON VISIT(visit_status);

CREATE INDEX idx_transaction_status ON TRANSACTION(transaction_status);

CREATE INDEX idx_ownership_dates ON OWNERSHIP(start_date, end_date);

CREATE INDEX idx_transaction_dates ON TRANSACTION(start_date, end_date);

CREATE INDEX idx_listing_availability ON LISTING(available_from, available_to);

DELIMITER $$



-- 1. OWNERSHIP (no overlap)



CREATE TRIGGER trg_one_active_owner

BEFORE INSERT ON OWNERSHIP

FOR EACH ROW

BEGIN

    DECLARE overlap INT;



    IF NEW.end_date IS NOT NULL AND NEW.end_date <= NEW.start_date THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT = 'Invalid ownership dates';

    END IF;



    SELECT COUNT(*) INTO overlap

    FROM OWNERSHIP

    WHERE property_id = NEW.property_id

      AND (

        end_date IS NULL OR

        (start_date < IFNULL(NEW.end_date,'9999-12-31')

         AND IFNULL(end_date,'9999-12-31') > NEW.start_date)

      );



    IF overlap > 0 THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT = 'Ownership overlap';

    END IF;

END$$





-- 1. OWNERSHIP (no overlap)



CREATE TRIGGER trg_listing_no_auto

BEFORE INSERT ON LISTING

FOR EACH ROW

BEGIN

    DECLARE next_no INT;



    SELECT COALESCE(MAX(listing_no),0)+1 INTO next_no

    FROM LISTING

    WHERE property_id = NEW.property_id

      AND listing_date = NEW.listing_date;



    SET NEW.listing_no = next_no;

END$$





-- 3. LISTING VALIDATION



CREATE TRIGGER trg_listing_active_check_insert

BEFORE INSERT ON LISTING

FOR EACH ROW

BEGIN

    DECLARE cnt INT;



    IF NEW.expected_price <= 0 THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT = 'Invalid price';

    END IF;



    IF NEW.status = 'active' THEN

        SELECT COUNT(*) INTO cnt

        FROM LISTING

        WHERE property_id = NEW.property_id

          AND listing_type = NEW.listing_type

          AND status = 'active';



        IF cnt > 0 THEN

            SIGNAL SQLSTATE '45000'

            SET MESSAGE_TEXT = 'Duplicate active listing';

        END IF;

    END IF;

END$$





-- 4. LISTING UPDATE



CREATE TRIGGER trg_listing_active_check_update

BEFORE UPDATE ON LISTING

FOR EACH ROW

BEGIN

    DECLARE cnt INT;



    IF NEW.expected_price <= 0 THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT = 'Invalid price';

    END IF;



    IF NEW.status='active' AND OLD.status!='active' THEN

        SELECT COUNT(*) INTO cnt

        FROM LISTING

        WHERE property_id = NEW.property_id

          AND listing_type = NEW.listing_type

          AND status='active'

          AND NOT (

            property_id=OLD.property_id

            AND listing_date=OLD.listing_date

            AND listing_no=OLD.listing_no

          );



        IF cnt > 0 THEN

            SIGNAL SQLSTATE '45000'

            SET MESSAGE_TEXT = 'Duplicate active listing';

        END IF;

    END IF;

END$$





-- 5. VISIT INSERT



CREATE TRIGGER trg_visit_listing_status_insert

BEFORE INSERT ON VISIT

FOR EACH ROW

BEGIN

    DECLARE st VARCHAR(20);



    SELECT status INTO st

    FROM LISTING

    WHERE property_id=NEW.property_id

      AND listing_date=NEW.listing_date

      AND listing_no=NEW.listing_no;



    IF st IS NULL THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT='Listing not found';

    END IF;



    IF st!='active' THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT='Listing not active';

    END IF;

END$$





-- 6. VISIT UPDATE



CREATE TRIGGER trg_visit_listing_status_update

BEFORE UPDATE ON VISIT

FOR EACH ROW

BEGIN

    DECLARE st VARCHAR(20);



    IF NEW.visit_status IN ('confirmed','completed')

       AND OLD.visit_status NOT IN ('confirmed','completed') THEN



        SELECT status INTO st

        FROM LISTING

        WHERE property_id=NEW.property_id

          AND listing_date=NEW.listing_date

          AND listing_no=NEW.listing_no;



        IF st!='active' THEN

            SIGNAL SQLSTATE '45000'

            SET MESSAGE_TEXT='Listing inactive';

        END IF;

    END IF;

END$$





-- 7. TRANSACTION



CREATE TRIGGER trg_no_overlapping_rent

BEFORE INSERT ON TRANSACTION

FOR EACH ROW

BEGIN

    DECLARE l_type VARCHAR(10);

    DECLARE l_from DATE;

    DECLARE l_to DATE;



    SELECT listing_type, available_from, available_to

    INTO l_type, l_from, l_to

    FROM LISTING

    WHERE property_id=NEW.property_id

      AND listing_date=NEW.listing_date

      AND listing_no=NEW.listing_no;



    IF l_type IS NULL THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT='Listing not found';

    END IF;



    IF NEW.final_price <= 0 THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT='Invalid price';

    END IF;



    IF NEW.transaction_type != l_type THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT='Type mismatch';

    END IF;



    IF NEW.transaction_type='rent' THEN



        IF NEW.start_date IS NULL OR NEW.end_date IS NULL THEN

            SIGNAL SQLSTATE '45000'

            SET MESSAGE_TEXT='Dates required';

        END IF;



        IF NEW.end_date <= NEW.start_date THEN

            SIGNAL SQLSTATE '45000'

            SET MESSAGE_TEXT='Invalid date range';

        END IF;



        -- 뿯½œ… relaxed availability (no false error now)

        IF NEW.start_date < l_from THEN

            SIGNAL SQLSTATE '45000'

            SET MESSAGE_TEXT='Start before availability';

        END IF;



        IF l_to IS NOT NULL AND NEW.start_date > l_to THEN

            SIGNAL SQLSTATE '45000'

            SET MESSAGE_TEXT='Beyond availability';

        END IF;



        -- overlap

        IF EXISTS (

            SELECT 1 FROM TRANSACTION t

            WHERE t.property_id=NEW.property_id

              AND t.listing_date=NEW.listing_date

              AND t.listing_no=NEW.listing_no

              AND t.transaction_status!='cancelled'

              AND t.start_date < NEW.end_date

              AND t.end_date > NEW.start_date

        ) THEN

            SIGNAL SQLSTATE '45000'

            SET MESSAGE_TEXT='Already booked';

        END IF;



    END IF;

END$$





-- 8. CLOSE LISTING





CREATE TRIGGER trg_transaction_close_listing

AFTER INSERT ON TRANSACTION

FOR EACH ROW

BEGIN

    IF NEW.transaction_status='completed' THEN



        IF NEW.transaction_type='sale' THEN

            UPDATE LISTING

            SET status='sold'

            WHERE property_id=NEW.property_id

              AND listing_date=NEW.listing_date

              AND listing_no=NEW.listing_no;



        ELSEIF NEW.transaction_type='rent' THEN

            UPDATE LISTING

            SET status='rented'

            WHERE property_id=NEW.property_id

              AND listing_date=NEW.listing_date

              AND listing_no=NEW.listing_no

              AND (available_to IS NULL OR NEW.end_date>=available_to);

        END IF;



    END IF;

END$$





-- 9. FREEZE TRANSACTION



CREATE TRIGGER trg_transaction_freeze

BEFORE UPDATE ON TRANSACTION

FOR EACH ROW

BEGIN

    IF OLD.transaction_status='completed' THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT='Cannot modify completed transaction';

    END IF;

END$$





-- 10. ROLE TRIGGERS



CREATE TRIGGER trg_owner_role_sync

AFTER INSERT ON OWNER

FOR EACH ROW

BEGIN

    INSERT IGNORE INTO USER_ROLE VALUES (NEW.owner_id,'owner');

END$$



CREATE TRIGGER trg_agent_role_sync

AFTER INSERT ON AGENT

FOR EACH ROW

BEGIN

    INSERT IGNORE INTO USER_ROLE VALUES (NEW.agent_id,'agent');

END$$



CREATE TRIGGER trg_client_role_sync

AFTER INSERT ON CLIENT

FOR EACH ROW

BEGIN

    INSERT IGNORE INTO USER_ROLE VALUES (NEW.client_id,'client');

END$$





-- 11. AMENITY VALIDATION



CREATE TRIGGER trg_validate_amenity_land

BEFORE INSERT ON AMENITY_LAND

FOR EACH ROW

BEGIN

    DECLARE t VARCHAR(20);

    SELECT property_type INTO t FROM PROPERTY WHERE property_id=NEW.property_id;



    IF t!='land' THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT='Invalid land amenity';

    END IF;

END$$



CREATE TRIGGER trg_validate_amenity_house

BEFORE INSERT ON AMENITY_HOUSE

FOR EACH ROW

BEGIN

    DECLARE t VARCHAR(20);

    SELECT property_type INTO t FROM PROPERTY WHERE property_id=NEW.property_id;



    IF t!='house' THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT='Invalid house amenity';

    END IF;

END$$



CREATE TRIGGER trg_validate_amenity_flat

BEFORE INSERT ON AMENITY_FLAT

FOR EACH ROW

BEGIN

    DECLARE t VARCHAR(20);

    SELECT property_type INTO t FROM PROPERTY WHERE property_id=NEW.property_id;



    IF t!='flat' THEN

        SIGNAL SQLSTATE '45000'

        SET MESSAGE_TEXT='Invalid flat amenity';

    END IF;

END$$



DELIMITER ;

