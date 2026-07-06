USE real_estate;

-- ─────────────────────────────────────────
-- CITY (10 records)
-- ─────────────────────────────────────────
INSERT INTO CITY (city_id, name, state) VALUES
    (1,'Mumbai','Maharashtra'),
    (2,'Delhi','Delhi'),
    (3,'Bengaluru','Karnataka'),
    (4,'Hyderabad','Telangana'),
    (5,'Chennai','Tamil Nadu'),
    (6,'Kolkata','West Bengal'),
    (7,'Pune','Maharashtra'),
    (8,'Ahmedabad','Gujarat'),
    (9,'Jaipur','Rajasthan'),
    (10,'Lucknow','Uttar Pradesh');

-- ─────────────────────────────────────────
-- LOCALITY (33 records)
-- ─────────────────────────────────────────
select * from user;
INSERT INTO LOCALITY (area_id, name, pincode, city_id) VALUES
    (1,'Andheri','400053',1),
    (2,'Bandra','400050',1),
    (3,'Juhu','400049',1),
    (4,'Powai','400076',1),
    (5,'Connaught Place','110001',2),
    (6,'Dwarka','110075',2),
    (7,'Rohini','110085',2),
    (8,'Lajpat Nagar','110024',2),
    (9,'Koramangala','560034',3),
    (10,'Whitefield','560066',3),
    (11,'Indiranagar','560038',3),
    (12,'Jayanagar','560041',3),
    (13,'Banjara Hills','500034',4),
    (14,'Madhapur','500081',4),
    (15,'Secunderabad','500003',4),
    (16,'Anna Nagar','600040',5),
    (17,'Adyar','600020',5),
    (18,'Velachery','600042',5),
    (19,'Salt Lake','700064',6),
    (20,'Park Street','700016',6),
    (21,'Ballygunge','700019',6),
    (22,'Kothrud','411038',7),
    (23,'Viman Nagar','411014',7),
    (24,'Hinjewadi','411057',7),
    (25,'Satellite','380015',8),
    (26,'Navrangpura','380009',8),
    (27,'Bopal','380058',8),
    (28,'Malviya Nagar','302017',9),
    (29,'Vaishali Nagar','302021',9),
    (30,'C Scheme','302001',9),
    (31,'Hazratganj','226001',10),
    (32,'Gomti Nagar','226010',10),
    (33,'Aliganj','226024',10);

-- ─────────────────────────────────────────
-- USER (65 records)
-- ─────────────────────────────────────────
select * from agent;
INSERT INTO USER (user_id, name, email, password, phone) VALUES
    (1,'Ankita Joshi','ankita.joshi1@gmail.com','hashed_pw_1','9000000001'),
    (2,'Anjali Yadav','anjali.yadav2@gmail.com','hashed_pw_2','9000000002'),
    (3,'Hemant Tiwari','hemant.tiwari3@gmail.com','hashed_pw_3','9000000003'),
    (4,'Sonal Desai','sonal.desai4@gmail.com','hashed_pw_4','9000000004'),
    (5,'Zara Khanna','zara.khanna5@gmail.com','hashed_pw_5','9000000005'),
    (6,'Hitesh Patel','hitesh.patel6@gmail.com','hashed_pw_6','9000000006'),
    (7,'Priya Chauhan','priya.chauhan7@gmail.com','hashed_pw_7','9000000007'),
    (8,'Jaya Chauhan','jaya.chauhan8@gmail.com','hashed_pw_8','9000000008'),
    (9,'Madhuri Khanna','madhuri.khanna9@gmail.com','hashed_pw_9','9000000009'),
    (10,'Gaurav Agarwal','gaurav.agarwal10@gmail.com','hashed_pw_10','9000000010'),
    (11,'Suresh Pawar','suresh.pawar11@gmail.com','hashed_pw_11','9000000011'),
    (12,'Faraz Das','faraz.das12@gmail.com','hashed_pw_12','9000000012'),
    (13,'Tejas Shukla','tejas.shukla13@gmail.com','hashed_pw_13','9000000013'),
    (14,'Nisha Sharma','nisha.sharma14@gmail.com','hashed_pw_14','9000000014'),
    (15,'Yamini Joshi','yamini.joshi15@gmail.com','hashed_pw_15','9000000015'),
    (16,'Lalita Patil','lalita.patil16@gmail.com','hashed_pw_16','9000000016'),
    (17,'Payal Nair','payal.nair17@gmail.com','hashed_pw_17','9000000017'),
    (18,'Qasim Naidu','qasim.naidu18@gmail.com','hashed_pw_18','9000000018'),
    (19,'Neha Joshi','neha.joshi19@gmail.com','hashed_pw_19','9000000019'),
    (20,'Sarita Pillai','sarita.pillai20@gmail.com','hashed_pw_20','9000000020'),
    (21,'Tushar Desai','tushar.desai21@gmail.com','hashed_pw_21','9000000021'),
    (22,'Wasim Tiwari','wasim.tiwari22@gmail.com','hashed_pw_22','9000000022'),
    (23,'Hari Agarwal','hari.agarwal23@gmail.com','hashed_pw_23','9000000023'),
    (24,'Vikram Sharma','vikram.sharma24@gmail.com','hashed_pw_24','9000000024'),
    (25,'Akash Das','akash.das25@gmail.com','hashed_pw_25','9000000025'),
    (26,'Jatin Kulkarni','jatin.kulkarni26@gmail.com','hashed_pw_26','9000000026'),
    (27,'Radha Pandey','radha.pandey27@gmail.com','hashed_pw_27','9000000027'),
    (28,'Rakesh Kulkarni','rakesh.kulkarni28@gmail.com','hashed_pw_28','9000000028'),
    (29,'Trisha Mehta','trisha.mehta29@gmail.com','hashed_pw_29','9000000029'),
    (30,'Aditi Iyer','aditi.iyer30@gmail.com','hashed_pw_30','9000000030'),
    (31,'Manish Kulkarni','manish.kulkarni31@gmail.com','hashed_pw_31','9000000031'),
    (32,'Farhan Khanna','farhan.khanna32@gmail.com','hashed_pw_32','9000000032'),
    (33,'Veena Chopra','veena.chopra33@gmail.com','hashed_pw_33','9000000033'),
    (34,'Jayesh Yadav','jayesh.yadav34@gmail.com','hashed_pw_34','9000000034'),
    (35,'Deepak Sinha','deepak.sinha35@gmail.com','hashed_pw_35','9000000035'),
    (36,'Bharat Tiwari','bharat.tiwari36@gmail.com','hashed_pw_36','9000000036'),
    (37,'Simran Patil','simran.patil37@gmail.com','hashed_pw_37','9000000037'),
    (38,'Vijay Pawar','vijay.pawar38@gmail.com','hashed_pw_38','9000000038'),
    (39,'Naresh Sharma','naresh.sharma39@gmail.com','hashed_pw_39','9000000039'),
    (40,'Sneha Khanna','sneha.khanna40@gmail.com','hashed_pw_40','9000000040'),
    (41,'Jagdish Reddy','jagdish.reddy41@gmail.com','hashed_pw_41','9000000041'),
    (42,'Pooja Trivedi','pooja.trivedi42@gmail.com','hashed_pw_42','9000000042'),
    (43,'Devika Verma','devika.verma43@gmail.com','hashed_pw_43','9000000043'),
    (44,'Kalpana Joshi','kalpana.joshi44@gmail.com','hashed_pw_44','9000000044'),
    (45,'Rajesh Sinha','rajesh.sinha45@gmail.com','hashed_pw_45','9000000045'),
    (46,'Irfan Iyer','irfan.iyer46@gmail.com','hashed_pw_46','9000000046'),
    (47,'Reena Bose','reena.bose47@gmail.com','hashed_pw_47','9000000047'),
    (48,'Vivek Gupta','vivek.gupta48@gmail.com','hashed_pw_48','9000000048'),
    (49,'Omkar Bose','omkar.bose49@gmail.com','hashed_pw_49','9000000049'),
    (50,'Varun Dubey','varun.dubey50@gmail.com','hashed_pw_50','9000000050'),
    (51,'Ritesh Kumar','ritesh.kumar51@gmail.com','hashed_pw_51','9000000051'),
    (52,'Komal Kumar','komal.kumar52@gmail.com','hashed_pw_52','9000000052'),
    (53,'Karan Trivedi','karan.trivedi53@gmail.com','hashed_pw_53','9000000053'),
    (54,'Vikas Patel','vikas.patel54@gmail.com','hashed_pw_54','9000000054'),
    (55,'Yasmin Patil','yasmin.patil55@gmail.com','hashed_pw_55','9000000055'),
    (56,'Kavita Mishra','kavita.mishra56@gmail.com','hashed_pw_56','9000000056'),
    (57,'Mahesh Mishra','mahesh.mishra57@gmail.com','hashed_pw_57','9000000057'),
    (58,'Ravi Bhatt','ravi.bhatt58@gmail.com','hashed_pw_58','9000000058'),
    (59,'Vinay Shukla','vinay.shukla59@gmail.com','hashed_pw_59','9000000059'),
    (60,'Naveen Tiwari','naveen.tiwari60@gmail.com','hashed_pw_60','9000000060'),
    (61,'Nalini Das','nalini.das61@gmail.com','hashed_pw_61','9000000061'),
    (62,'Savita Pawar','savita.pawar62@gmail.com','hashed_pw_62','9000000062'),
    (63,'Tarun Khanna','tarun.khanna63@gmail.com','hashed_pw_63','9000000063'),
    (64,'Yash Desai','yash.desai64@gmail.com','hashed_pw_64','9000000064'),
    (65,'Girish Malhotra','girish.malhotra65@gmail.com','hashed_pw_65','9000000065');

-- ─────────────────────────────────────────
-- USER_ROLE
-- ─────────────────────────────────────────
INSERT INTO USER_ROLE (user_id, role) VALUES
    (1,'owner'),(2,'owner'),(3,'owner'),(4,'owner'),(5,'owner'),
    (6,'owner'),(7,'owner'),(8,'owner'),(9,'owner'),(10,'owner'),
    (11,'owner'),(12,'owner'),(13,'owner'),(14,'owner'),(15,'owner'),
    (16,'owner'),(17,'owner'),(18,'owner'),(19,'owner'),(20,'owner'),
    (21,'owner'),(22,'owner'),(23,'owner'),(24,'owner'),(25,'owner'),
    (26,'owner'),(27,'owner'),(28,'owner'),(29,'owner'),(30,'owner'),
    (1,'client'),(2,'client'),(3,'client'),(4,'client'),(5,'client'),
    (31,'agent'),(32,'agent'),(33,'agent'),(34,'agent'),(35,'agent'),
    (36,'agent'),(37,'agent'),(38,'agent'),(39,'agent'),(40,'agent'),
    (41,'agent'),(42,'agent'),(43,'agent'),(44,'agent'),(45,'agent'),
    (31,'owner'),(32,'owner'),(33,'owner'),
    (56,'client'),(57,'client'),(58,'client'),(59,'client'),(60,'client');

-- ─────────────────────────────────────────
-- OWNER
-- ─────────────────────────────────────────
INSERT INTO OWNER (owner_id) VALUES
    (1),(2),(3),(4),(5),(6),(7),(8),(9),(10),
    (11),(12),(13),(14),(15),(16),(17),(18),(19),(20),
    (21),(22),(23),(24),(25),(26),(27),(28),(29),(30),
    (31),(32),(33);

-- ─────────────────────────────────────────
-- AGENT
-- ─────────────────────────────────────────
INSERT INTO AGENT (agent_id, commission_rate, joining_date) VALUES
    (31,4.5,'2020-01-15'),
    (32,3.5,'2020-03-20'),
    (33,5.0,'2020-06-10'),
    (34,2.5,'2021-01-05'),
    (35,4.0,'2021-04-12'),
    (36,3.0,'2021-07-18'),
    (37,4.8,'2022-02-01'),
    (38,3.2,'2022-05-25'),
    (39,4.2,'2022-08-30'),
    (40,3.8,'2023-01-10');

-- ─────────────────────────────────────────
-- CLIENT
-- ─────────────────────────────────────────
INSERT INTO CLIENT (client_id, client_type, preferred_area, budget) VALUES
    (1,'individual',5,5000000),
    (2,'individual',10,7500000),
    (3,'investor',15,10000000),
    (4,'corporate',20,25000000),
    (5,'nri',25,15000000),
    (56,'individual',30,3000000),
    (57,'investor',2,20000000),
    (58,'corporate',8,5000000),
    (59,'nri',12,8000000),
    (60,'individual',18,12000000);

-- ─────────────────────────────────────────
-- PROPERTY (Complete 25 properties)
-- ─────────────────────────────────────────
INSERT INTO PROPERTY (property_id, address, property_type, size_sqft, built_year, area_id, bedrooms) VALUES
    (1,'123 Andheri West, Mumbai','flat',1200,2015,1,2),
    (2,'45 Bandra East, Mumbai','house',2500,2010,2,4),
    (3,'78 Juhu, Mumbai','flat',900,2018,3,1),
    (4,'90 Powai, Mumbai','land',5000,2020,4,NULL),
    (5,'15 Connaught Place, Delhi','flat',1500,2012,5,3),
    (6,'22 Dwarka, Delhi','house',3000,2015,6,5),
    (7,'33 Rohini, Delhi','flat',1000,2019,7,2),
    (8,'44 Lajpat Nagar, Delhi','land',8000,2018,8,NULL),
    (9,'55 Koramangala, Bengaluru','flat',1800,2016,9,3),
    (10,'66 Whitefield, Bengaluru','house',3500,2014,10,5),
    (11,'77 Indiranagar, Bengaluru','flat',1100,2020,11,2),
    (12,'88 Jayanagar, Bengaluru','land',6000,2019,12,NULL),
    (13,'99 Banjara Hills, Hyderabad','flat',2000,2017,13,4),
    (14,'111 Madhapur, Hyderabad','house',4000,2013,14,6),
    (15,'222 Secunderabad, Hyderabad','flat',1300,2021,15,2),
    (16,'333 Anna Nagar, Chennai','land',7000,2018,16,NULL),
    (17,'444 Adyar, Chennai','flat',1600,2019,17,3),
    (18,'555 Velachery, Chennai','house',2800,2016,18,4),
    (19,'666 Salt Lake, Kolkata','flat',1400,2020,19,2),
    (20,'777 Park Street, Kolkata','land',5500,2017,20,NULL),
    (21,'888 Kothrud, Pune','flat',1700,2018,21,3),
    (22,'999 Viman Nagar, Pune','house',3200,2015,22,5),
    (23,'1111 Hinjewadi, Pune','flat',950,2021,23,1),
    (24,'2222 Satellite, Ahmedabad','land',6500,2019,24,NULL),
    (25,'3333 Malviya Nagar, Jaipur','flat',1250,2020,25,2);

-- ─────────────────────────────────────────
-- OWNERSHIP (Current ownership records)
-- ─────────────────────────────────────────
INSERT INTO OWNERSHIP (owner_id, property_id, start_date, end_date) VALUES
    (1,1,'2020-01-01',NULL),
    (2,2,'2019-06-15',NULL),
    (3,3,'2021-03-10',NULL),
    (4,4,'2020-12-01',NULL),
    (5,5,'2018-08-20',NULL),
    (6,6,'2019-11-05',NULL),
    (7,7,'2022-01-15',NULL),
    (8,8,'2021-07-01',NULL),
    (9,9,'2020-09-25',NULL),
    (10,10,'2017-04-10',NULL),
    (11,11,'2021-11-30',NULL),
    (12,12,'2020-03-15',NULL),
    (13,13,'2019-10-20',NULL),
    (14,14,'2018-12-01',NULL),
    (15,15,'2022-02-28',NULL),
    (16,16,'2021-05-10',NULL),
    (17,17,'2020-08-15',NULL),
    (18,18,'2019-09-01',NULL),
    (19,19,'2021-12-20',NULL),
    (20,20,'2020-06-25',NULL),
    (21,21,'2022-03-15',NULL),
    (22,22,'2019-07-30',NULL),
    (23,23,'2021-01-10',NULL),
    (24,24,'2020-10-05',NULL),
    (25,25,'2021-08-20',NULL);

-- ─────────────────────────────────────────
-- AMENITY_LAND (for land properties: 4,8,12,16,20,24)
-- ─────────────────────────────────────────
INSERT INTO AMENITY_LAND (property_id, plot_length, plot_width, boundary_wall, num_open_sides, land_use_type, is_labled, is_gated_colony) VALUES
    (4,100.5,80.2,'brick',4,'residential',1,1),
    (8,150.0,120.5,'compound',3,'commercial',1,0),
    (12,120.0,90.0,'partial',4,'residential',0,1),
    (16,180.5,130.0,'brick',2,'industrial',1,1),
    (20,140.0,110.0,'compound',4,'commercial',1,0),
    (24,160.0,125.5,'partial',3,'residential',0,1);

-- ─────────────────────────────────────────
-- AMENITY_HOUSE (for house properties: 2,6,10,14,18,22)
-- ─────────────────────────────────────────
INSERT INTO AMENITY_HOUSE (property_id, num_floors, private_garden, terrace_area, servant_room_count, pooja_room_count, parking_type, construction_type) VALUES
    (2,2,1,250.0,1,1,'covered','RCC'),
    (6,3,1,350.0,2,1,'covered','steel_frame'),
    (10,2,0,300.0,1,0,'open','RCC'),
    (14,3,1,400.0,2,1,'covered','prefab'),
    (18,2,1,280.0,1,1,'open','RCC'),
    (22,2,0,320.0,1,0,'covered','steel_frame');

-- ─────────────────────────────────────────
-- AMENITY_FLAT (for flat properties: 1,3,5,7,9,11,13,15,17,19,21,23,25)
-- ─────────────────────────────────────────
INSERT INTO AMENITY_FLAT (property_id, apartment_type, floor_number, total_floors, balcony_count, maintenance_charge, has_lift, parking_spaces) VALUES
    (1,'2BHK',3,10,2,3000,1,1),
    (3,'1BHK',5,8,1,2000,1,1),
    (5,'3BHK',7,12,2,4000,1,2),
    (7,'2BHK',2,15,1,2500,1,1),
    (9,'3BHK',4,9,2,3500,1,2),
    (11,'2BHK',6,11,1,2800,1,1),
    (13,'4BHK',8,15,3,5000,1,2),
    (15,'2BHK',3,10,1,3000,1,1),
    (17,'3BHK',5,12,2,3800,1,2),
    (19,'2BHK',7,14,1,3200,1,1),
    (21,'3BHK',4,8,2,3500,1,2),
    (23,'1BHK',2,6,1,1800,1,1),
    (25,'2BHK',5,9,2,3000,1,1);

-- ─────────────────────────────────────────
-- LISTING (Active listings for sale/rent)
-- ─────────────────────────────────────────
INSERT INTO LISTING (property_id, listing_date, listing_no, listing_type, expected_price, status, agent_id, available_from, available_to) VALUES
    (1,'2024-01-01',1,'sale',7500000,'active',31,'2024-01-01',NULL),
    (2,'2024-01-15',1,'sale',25000000,'active',32,'2024-01-15',NULL),
    (3,'2024-02-01',1,'rent',25000,'active',33,'2024-02-01','2025-02-01'),
    (4,'2024-02-10',1,'sale',5000000,'active',34,'2024-02-10',NULL),
    (5,'2024-03-01',1,'rent',35000,'active',35,'2024-03-01','2025-03-01'),
    (6,'2024-03-15',1,'sale',45000000,'active',36,'2024-03-15',NULL),
    (7,'2024-04-01',1,'rent',22000,'active',37,'2024-04-01','2025-04-01'),
    (8,'2024-04-10',1,'sale',12000000,'active',38,'2024-04-10',NULL),
    (9,'2024-05-01',1,'sale',8500000,'active',39,'2024-05-01',NULL),
    (10,'2024-05-15',1,'rent',55000,'active',40,'2024-05-15','2025-05-15'),
    (11,'2024-06-01',1,'rent',28000,'active',31,'2024-06-01','2025-06-01'),
    (12,'2024-06-10',1,'sale',8000000,'active',32,'2024-06-10',NULL),
    (13,'2024-07-01',1,'sale',15000000,'active',33,'2024-07-01',NULL),
    (14,'2024-07-15',1,'rent',65000,'active',34,'2024-07-15','2025-07-15'),
    (15,'2024-08-01',1,'rent',30000,'active',35,'2024-08-01','2025-08-01'),
    (16,'2024-08-10',1,'sale',9500000,'active',36,'2024-08-10',NULL),
    (17,'2024-09-01',1,'rent',38000,'active',37,'2024-09-01','2025-09-01'),
    (18,'2024-09-15',1,'sale',35000000,'active',38,'2024-09-15',NULL),
    (19,'2024-10-01',1,'rent',32000,'active',39,'2024-10-01','2025-10-01'),
    (20,'2024-10-10',1,'sale',11000000,'active',40,'2024-10-10',NULL),
    (21,'2024-11-01',1,'rent',40000,'active',31,'2024-11-01','2025-11-01'),
    (22,'2024-11-15',1,'sale',40000000,'active',32,'2024-11-15',NULL),
    (23,'2024-12-01',1,'rent',20000,'active',33,'2024-12-01','2025-12-01'),
    (24,'2024-12-10',1,'sale',7000000,'active',34,'2024-12-10',NULL),
    (25,'2025-01-01',1,'rent',35000,'active',35,'2025-01-01','2026-01-01');

-- ─────────────────────────────────────────
-- VISIT (Scheduled and completed visits)
-- ─────────────────────────────────────────
INSERT INTO VISIT (property_id, client_id, visit_date, listing_date, listing_no, visit_time, visit_status, feedback, property_rating, agent_id) VALUES
    (1,1,'2024-01-10','2024-01-01',1,'10:30:00','completed','Very nice property, well maintained',5,31),
    (2,2,'2024-01-20','2024-01-15',1,'14:00:00','completed','Good location, price negotiation possible',4,32),
    (3,3,'2024-02-05','2024-02-01',1,'11:00:00','completed','Perfect for small family',5,33),
    (4,4,'2024-02-15','2024-02-10',1,'15:30:00','completed','Great investment opportunity',4,34),
    (5,5,'2024-03-05','2024-03-01',1,'12:00:00','completed','Excellent property',5,35),
    (1,56,'2024-01-15','2024-01-01',1,'16:00:00','cancelled',NULL,NULL,31),
    (2,57,'2024-01-25','2024-01-15',1,'11:30:00','confirmed',NULL,NULL,32),
    (3,58,'2024-02-10','2024-02-01',1,'13:00:00','completed','Very good value',4,33),
    (6,59,'2024-03-20','2024-03-15',1,'10:00:00','requested',NULL,NULL,36),
    (7,60,'2024-04-05','2024-04-01',1,'14:30:00','confirmed',NULL,NULL,37),
    (8,1,'2024-04-15','2024-04-10',1,'12:00:00','completed','Prime location',5,38),
    (9,2,'2024-05-05','2024-05-01',1,'15:00:00','completed','Nice neighborhood',4,39),
    (10,3,'2024-05-20','2024-05-15',1,'11:00:00','confirmed',NULL,NULL,40),
    (11,4,'2024-06-05','2024-06-01',1,'16:30:00','requested',NULL,NULL,31);

-- ─────────────────────────────────────────
-- TRANSACTION (Completed and pending transactions)
-- ─────────────────────────────────────────
INSERT INTO TRANSACTION (transaction_id, property_id, listing_date, listing_no, agent_id, client_id, transaction_status, transaction_type, transaction_date, final_price, commission_rate_used, payment_mode, start_date, end_date) VALUES
    (1,1,'2024-01-01',1,31,1,'completed','sale','2024-02-01',7200000,4.5,'bank_transfer',NULL,NULL),
    (2,2,'2024-01-15',1,32,2,'completed','sale','2024-02-15',24000000,3.5,'loan',NULL,NULL),
    (3,3,'2024-02-01',1,33,3,'completed','rent','2024-03-01',24000,5.0,'upi','2024-03-01','2025-03-01'),
    (4,4,'2024-02-10',1,34,4,'pending','sale','2024-02-20',4800000,2.5,'cash',NULL,NULL),
    (5,5,'2024-03-01',1,35,5,'completed','rent','2024-04-01',34000,4.0,'bank_transfer','2024-04-01','2025-04-01'),
    (6,6,'2024-03-15',1,36,56,'pending','sale','2024-03-25',43000000,3.0,'loan',NULL,NULL),
    (7,7,'2024-04-01',1,37,57,'completed','rent','2024-05-01',21000,4.8,'upi','2024-05-01','2025-05-01'),
    (8,8,'2024-04-10',1,38,58,'completed','sale','2024-05-10',11500000,3.2,'bank_transfer',NULL,NULL),
    (9,9,'2024-05-01',1,39,59,'pending','sale','2024-05-15',8200000,4.2,'loan',NULL,NULL),
    (10,10,'2024-05-15',1,40,60,'completed','rent','2024-06-15',53000,3.8,'upi','2024-06-15','2025-06-15');