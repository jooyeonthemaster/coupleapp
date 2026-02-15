-- ============================================================================
-- Migration 007: Pet Items
-- Catalog of items that can be purchased/equipped on pets
-- ============================================================================

CREATE TABLE pet_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  name_i18n       JSONB DEFAULT '{}',
  description     TEXT,
  description_i18n JSONB DEFAULT '{}',
  category        item_category NOT NULL,
  slot            TEXT,
  rarity          item_rarity DEFAULT 'common',
  price_type      TEXT CHECK (price_type IN ('coin', 'gem', 'iap', 'reward', 'event')),
  price_amount    INT,
  is_available    BOOLEAN DEFAULT true,
  image_url       TEXT NOT NULL,
  preview_url     TEXT,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_pet_items_category ON pet_items(category);
CREATE INDEX idx_pet_items_rarity ON pet_items(rarity);
CREATE INDEX idx_pet_items_available ON pet_items(is_available) WHERE is_available = true;
