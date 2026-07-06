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

        -- ✅ relaxed availability (no false error now)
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