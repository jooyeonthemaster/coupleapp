-- ============================================================================
-- Migration 034: Seed Data
-- Sample pet items across all categories and rarities
-- ============================================================================

-- -------------------------------------------------------
-- HAT items (5)
-- -------------------------------------------------------
INSERT INTO pet_items (id, name, name_i18n, description, category, slot, rarity, price_type, price_amount, is_available, image_url, preview_url) VALUES
(gen_random_uuid(), 'Classic Beret', '{"en": "Classic Beret", "ko": "클래식 베레모"}', 'A stylish French beret for your pet.', 'hat', 'head', 'common', 'coin', 50, true, '/items/hats/classic_beret.png', '/items/hats/classic_beret_preview.png'),
(gen_random_uuid(), 'Party Crown', '{"en": "Party Crown", "ko": "파티 왕관"}', 'A sparkling crown for celebrations.', 'hat', 'head', 'rare', 'coin', 150, true, '/items/hats/party_crown.png', '/items/hats/party_crown_preview.png'),
(gen_random_uuid(), 'Wizard Hat', '{"en": "Wizard Hat", "ko": "마법사 모자"}', 'A mystical wizard hat with stars.', 'hat', 'head', 'epic', 'gem', 30, true, '/items/hats/wizard_hat.png', '/items/hats/wizard_hat_preview.png'),
(gen_random_uuid(), 'Flower Crown', '{"en": "Flower Crown", "ko": "꽃 화관"}', 'A beautiful crown made of spring flowers.', 'hat', 'head', 'common', 'coin', 75, true, '/items/hats/flower_crown.png', '/items/hats/flower_crown_preview.png'),
(gen_random_uuid(), 'Dragon Horns', '{"en": "Dragon Horns", "ko": "드래곤 뿔"}', 'Legendary dragon horns radiating power.', 'hat', 'head', 'legendary', 'gem', 100, true, '/items/hats/dragon_horns.png', '/items/hats/dragon_horns_preview.png');

-- -------------------------------------------------------
-- CLOTHES items (5)
-- -------------------------------------------------------
INSERT INTO pet_items (id, name, name_i18n, description, category, slot, rarity, price_type, price_amount, is_available, image_url, preview_url) VALUES
(gen_random_uuid(), 'Cozy Sweater', '{"en": "Cozy Sweater", "ko": "포근한 스웨터"}', 'A warm knitted sweater in pastel colors.', 'clothes', 'body', 'common', 'coin', 60, true, '/items/clothes/cozy_sweater.png', '/items/clothes/cozy_sweater_preview.png'),
(gen_random_uuid(), 'Tuxedo', '{"en": "Tuxedo", "ko": "턱시도"}', 'A formal black tuxedo for special occasions.', 'clothes', 'body', 'rare', 'coin', 200, true, '/items/clothes/tuxedo.png', '/items/clothes/tuxedo_preview.png'),
(gen_random_uuid(), 'Hanbok', '{"en": "Hanbok", "ko": "한복"}', 'A traditional Korean hanbok outfit.', 'clothes', 'body', 'epic', 'gem', 40, true, '/items/clothes/hanbok.png', '/items/clothes/hanbok_preview.png'),
(gen_random_uuid(), 'Sailor Uniform', '{"en": "Sailor Uniform", "ko": "세일러 유니폼"}', 'A cute sailor-style uniform.', 'clothes', 'body', 'common', 'coin', 80, true, '/items/clothes/sailor_uniform.png', '/items/clothes/sailor_uniform_preview.png'),
(gen_random_uuid(), 'Phoenix Robe', '{"en": "Phoenix Robe", "ko": "불사조 로브"}', 'A legendary robe woven from phoenix feathers.', 'clothes', 'body', 'legendary', 'gem', 120, true, '/items/clothes/phoenix_robe.png', '/items/clothes/phoenix_robe_preview.png');

-- -------------------------------------------------------
-- ACCESSORY items (5)
-- -------------------------------------------------------
INSERT INTO pet_items (id, name, name_i18n, description, category, slot, rarity, price_type, price_amount, is_available, image_url, preview_url) VALUES
(gen_random_uuid(), 'Heart Necklace', '{"en": "Heart Necklace", "ko": "하트 목걸이"}', 'A simple heart-shaped pendant necklace.', 'accessory', 'neck', 'common', 'coin', 40, true, '/items/accessories/heart_necklace.png', '/items/accessories/heart_necklace_preview.png'),
(gen_random_uuid(), 'Round Glasses', '{"en": "Round Glasses", "ko": "둥근 안경"}', 'Cute round glasses for a scholarly look.', 'accessory', 'face', 'common', 'coin', 45, true, '/items/accessories/round_glasses.png', '/items/accessories/round_glasses_preview.png'),
(gen_random_uuid(), 'Angel Wings', '{"en": "Angel Wings", "ko": "천사 날개"}', 'Glowing angelic wings.', 'accessory', 'back', 'epic', 'gem', 50, true, '/items/accessories/angel_wings.png', '/items/accessories/angel_wings_preview.png'),
(gen_random_uuid(), 'Love Letter', '{"en": "Love Letter", "ko": "러브 레터"}', 'A sealed love letter held in paws.', 'accessory', 'hand', 'rare', 'coin', 120, true, '/items/accessories/love_letter.png', '/items/accessories/love_letter_preview.png'),
(gen_random_uuid(), 'Infinity Amulet', '{"en": "Infinity Amulet", "ko": "무한의 부적"}', 'A legendary amulet symbolizing eternal love.', 'accessory', 'neck', 'legendary', 'gem', 150, true, '/items/accessories/infinity_amulet.png', '/items/accessories/infinity_amulet_preview.png');

-- -------------------------------------------------------
-- SHOES items (5)
-- -------------------------------------------------------
INSERT INTO pet_items (id, name, name_i18n, description, category, slot, rarity, price_type, price_amount, is_available, image_url, preview_url) VALUES
(gen_random_uuid(), 'Sneakers', '{"en": "Sneakers", "ko": "운동화"}', 'Comfortable everyday sneakers.', 'shoes', 'feet', 'common', 'coin', 35, true, '/items/shoes/sneakers.png', '/items/shoes/sneakers_preview.png'),
(gen_random_uuid(), 'Rain Boots', '{"en": "Rain Boots", "ko": "레인 부츠"}', 'Colorful rubber rain boots.', 'shoes', 'feet', 'common', 'coin', 50, true, '/items/shoes/rain_boots.png', '/items/shoes/rain_boots_preview.png'),
(gen_random_uuid(), 'Glass Slippers', '{"en": "Glass Slippers", "ko": "유리 구두"}', 'Sparkling fairy-tale glass slippers.', 'shoes', 'feet', 'rare', 'coin', 180, true, '/items/shoes/glass_slippers.png', '/items/shoes/glass_slippers_preview.png'),
(gen_random_uuid(), 'Rocket Boots', '{"en": "Rocket Boots", "ko": "로켓 부츠"}', 'Boots with tiny rocket boosters.', 'shoes', 'feet', 'epic', 'gem', 45, true, '/items/shoes/rocket_boots.png', '/items/shoes/rocket_boots_preview.png'),
(gen_random_uuid(), 'Cloud Walkers', '{"en": "Cloud Walkers", "ko": "구름 신발"}', 'Legendary shoes that walk on clouds.', 'shoes', 'feet', 'legendary', 'gem', 130, true, '/items/shoes/cloud_walkers.png', '/items/shoes/cloud_walkers_preview.png');

-- -------------------------------------------------------
-- BACKGROUND items (5)
-- -------------------------------------------------------
INSERT INTO pet_items (id, name, name_i18n, description, category, slot, rarity, price_type, price_amount, is_available, image_url, preview_url) VALUES
(gen_random_uuid(), 'Sunny Meadow', '{"en": "Sunny Meadow", "ko": "햇살 초원"}', 'A bright green meadow with sunshine.', 'background', 'background', 'common', 'coin', 100, true, '/items/backgrounds/sunny_meadow.png', '/items/backgrounds/sunny_meadow_preview.png'),
(gen_random_uuid(), 'Cherry Blossom Park', '{"en": "Cherry Blossom Park", "ko": "벚꽃 공원"}', 'A beautiful park with falling cherry blossoms.', 'background', 'background', 'rare', 'coin', 250, true, '/items/backgrounds/cherry_blossom_park.png', '/items/backgrounds/cherry_blossom_park_preview.png'),
(gen_random_uuid(), 'Northern Lights', '{"en": "Northern Lights", "ko": "오로라"}', 'A stunning aurora borealis night sky.', 'background', 'background', 'epic', 'gem', 60, true, '/items/backgrounds/northern_lights.png', '/items/backgrounds/northern_lights_preview.png'),
(gen_random_uuid(), 'Cozy Cafe', '{"en": "Cozy Cafe", "ko": "아늑한 카페"}', 'A warm coffee shop interior.', 'background', 'background', 'common', 'coin', 120, true, '/items/backgrounds/cozy_cafe.png', '/items/backgrounds/cozy_cafe_preview.png'),
(gen_random_uuid(), 'Enchanted Forest', '{"en": "Enchanted Forest", "ko": "마법의 숲"}', 'A legendary mystical forest with glowing trees.', 'background', 'background', 'legendary', 'gem', 200, true, '/items/backgrounds/enchanted_forest.png', '/items/backgrounds/enchanted_forest_preview.png');

-- -------------------------------------------------------
-- HOME FURNITURE items (5)
-- -------------------------------------------------------
INSERT INTO pet_items (id, name, name_i18n, description, category, slot, rarity, price_type, price_amount, is_available, image_url, preview_url) VALUES
(gen_random_uuid(), 'Pet Bed', '{"en": "Pet Bed", "ko": "펫 침대"}', 'A soft cushioned bed for your pet.', 'home_furniture', 'floor', 'common', 'coin', 80, true, '/items/furniture/pet_bed.png', '/items/furniture/pet_bed_preview.png'),
(gen_random_uuid(), 'Bookshelf', '{"en": "Bookshelf", "ko": "책장"}', 'A wooden bookshelf filled with stories.', 'home_furniture', 'wall', 'common', 'coin', 90, true, '/items/furniture/bookshelf.png', '/items/furniture/bookshelf_preview.png'),
(gen_random_uuid(), 'Grand Piano', '{"en": "Grand Piano", "ko": "그랜드 피아노"}', 'An elegant grand piano for serenading.', 'home_furniture', 'floor', 'rare', 'coin', 300, true, '/items/furniture/grand_piano.png', '/items/furniture/grand_piano_preview.png'),
(gen_random_uuid(), 'Crystal Fountain', '{"en": "Crystal Fountain", "ko": "크리스탈 분수"}', 'A fountain made of pure crystal.', 'home_furniture', 'floor', 'epic', 'gem', 70, true, '/items/furniture/crystal_fountain.png', '/items/furniture/crystal_fountain_preview.png'),
(gen_random_uuid(), 'Wishing Tree', '{"en": "Wishing Tree", "ko": "소원 나무"}', 'A legendary tree where wishes come true.', 'home_furniture', 'floor', 'legendary', 'gem', 180, true, '/items/furniture/wishing_tree.png', '/items/furniture/wishing_tree_preview.png');

-- -------------------------------------------------------
-- HOME DECORATION items (5)
-- -------------------------------------------------------
INSERT INTO pet_items (id, name, name_i18n, description, category, slot, rarity, price_type, price_amount, is_available, image_url, preview_url) VALUES
(gen_random_uuid(), 'Heart Balloons', '{"en": "Heart Balloons", "ko": "하트 풍선"}', 'Floating heart-shaped balloons.', 'home_decoration', 'ceiling', 'common', 'coin', 30, true, '/items/decorations/heart_balloons.png', '/items/decorations/heart_balloons_preview.png'),
(gen_random_uuid(), 'Photo Wall', '{"en": "Photo Wall", "ko": "포토 월"}', 'A wall collage of couple photos.', 'home_decoration', 'wall', 'common', 'coin', 55, true, '/items/decorations/photo_wall.png', '/items/decorations/photo_wall_preview.png'),
(gen_random_uuid(), 'Fairy Lights', '{"en": "Fairy Lights", "ko": "페어리 라이트"}', 'Twinkling string lights for a magical ambience.', 'home_decoration', 'ceiling', 'rare', 'coin', 130, true, '/items/decorations/fairy_lights.png', '/items/decorations/fairy_lights_preview.png'),
(gen_random_uuid(), 'Love Painting', '{"en": "Love Painting", "ko": "사랑 그림"}', 'An epic masterpiece painting of love.', 'home_decoration', 'wall', 'epic', 'gem', 55, true, '/items/decorations/love_painting.png', '/items/decorations/love_painting_preview.png'),
(gen_random_uuid(), 'Starfall Mobile', '{"en": "Starfall Mobile", "ko": "별빛 모빌"}', 'A legendary mobile with real falling stars.', 'home_decoration', 'ceiling', 'legendary', 'gem', 160, true, '/items/decorations/starfall_mobile.png', '/items/decorations/starfall_mobile_preview.png');
