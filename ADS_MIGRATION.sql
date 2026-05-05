-- ============================================
-- UB CampusConnect Advertisement System
-- ============================================

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- Table: ads
-- ============================================
CREATE TABLE IF NOT EXISTS ads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  image_url TEXT NOT NULL,
  target_url TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'pending', 'expired', 'rejected', 'paused')),
  impressions INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  start_date TIMESTAMPTZ DEFAULT NOW(),
  end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ads_user ON ads(user_id);
CREATE INDEX idx_ads_status ON ads(status);
CREATE INDEX idx_ads_created ON ads(created_at DESC);
CREATE INDEX idx_ads_end_date ON ads(end_date);

-- ============================================
-- Table: ad_categories (optional)
-- ============================================
CREATE TABLE IF NOT EXISTS ad_categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT
);

-- Insert default categories
INSERT INTO ad_categories (name, description) VALUES 
  ('homepage', 'Homepage product feed'),
  ('category_feed', 'Category-specific feeds'),
  ('search_results', 'Search results page')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- Trigger: update updated_at on ads
-- ============================================
CREATE TRIGGER update_ads_updated_at BEFORE UPDATE ON ads
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Row Level Security (RLS) for ads
-- ============================================
ALTER TABLE ads ENABLE ROW LEVEL SECURITY;

-- Anyone can view active ads (not expired)
CREATE POLICY "Active ads are viewable by everyone"
  ON ads FOR SELECT
  USING (
    status = 'active' AND 
    (end_date IS NULL OR end_date > NOW())
  );

-- Users can view their own ads (any status)
CREATE POLICY "Users can view own ads"
  ON ads FOR SELECT
  USING (auth.uid() = user_id);

-- Authenticated users can create ads
CREATE POLICY "Authenticated users can create ads"
  ON ads FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own ads
CREATE POLICY "Users can update own ads"
  ON ads FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own ads
CREATE POLICY "Users can delete own ads"
  ON ads FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- RLS for ad_categories
-- ============================================
ALTER TABLE ad_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ad categories are viewable by everyone"
  ON ad_categories FOR SELECT
  USING (true);

-- ============================================
-- Storage Bucket Setup (Run in Supabase Dashboard)
-- ============================================
-- 1. Go to Storage in Supabase Dashboard
-- 2. Create new bucket named 'ads'
-- 3. Set bucket to PUBLIC
-- 4. Storage policies will be created automatically for public bucket

-- ============================================
-- Function to increment ad impressions
-- ============================================
CREATE OR REPLACE FUNCTION increment_ad_impressions(ad_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE ads
  SET impressions = impressions + 1
  WHERE id = ad_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Function to increment ad clicks
-- ============================================
CREATE OR REPLACE FUNCTION increment_ad_clicks(ad_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE ads
  SET clicks = clicks + 1
  WHERE id = ad_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Grant execute permissions on functions
-- ============================================
GRANT EXECUTE ON FUNCTION increment_ad_impressions(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION increment_ad_clicks(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION increment_ad_impressions(UUID) TO anon;
GRANT EXECUTE ON FUNCTION increment_ad_clicks(UUID) TO anon;
