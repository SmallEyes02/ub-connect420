# Advertisement System - Verification & Testing Guide

## 📋 Current Implementation Status

### ✅ Completed Components

1. **Database Schema** (`ADS_MIGRATION.sql`)
   - `ads` table with columns: id, user_id, title, image_url, target_url, status, impressions, clicks, start_date, end_date
   - `ad_categories` table (optional, for future use)
   - RPC functions: `increment_ad_impressions(ad_id)` and `increment_ad_clicks(ad_id)`
   - Row Level Security (RLS) policies configured
   - Indexes for performance optimization

2. **Frontend Components**
   - **AdCard.js**: Displays individual ad with:
     - Automatic impression tracking via `useEffect` (fires when ad appears on screen)
     - Click tracking via `onClick` handler
     - Sponsored label with Amazon Orange styling
     - Clickable link to target_url (if provided)
   
   - **ProductFeedWithAds.js**: Interleaves ads into product feed
     - Shows 1 ad after every 6 products
     - Ads span full width (2 columns on mobile, 3 on tablet, 4 on desktop)
     - Maintains proper grid layout
   
   - **MyAdsTab.js**: Complete ad management interface
     - Create new ads with image upload
     - Edit existing ads
     - Delete ads
     - Pause/activate ads
     - View analytics: Impressions, Clicks, CTR (Click-Through Rate)
     - Image upload supports: JPEG, PNG, GIF, WebP, SVG

3. **Integration Points**
   - Home page (`/app/home/page.js`): Fetches active ads and passes to ProductFeedWithAds
   - Profile page (`/app/profile/page.js`): Includes "My Ads" tab
   - Supabase Storage: Uses 'ads' bucket for ad image uploads

---

## 🧪 How to Verify the Advertisement System

### Prerequisites
1. **Email Verification Required**: Supabase requires email confirmation for new accounts
   - See `/app/memory/test_credentials.md` for test account details
   - Follow instructions to confirm email in Supabase Dashboard

2. **Database Setup**: Ensure `ADS_MIGRATION.sql` has been executed in your Supabase project
   ```sql
   -- Run this in Supabase SQL Editor:
   -- Copy contents of /app/ADS_MIGRATION.sql and execute
   ```

3. **Storage Bucket**: Create 'ads' bucket in Supabase Storage
   - Go to Storage → Create Bucket → Name: "ads" → Public: YES

---

## 📝 Step-by-Step Verification

### Step 1: Create Your First Ad

1. **Log in** to the application
2. Navigate to **Profile** (bottom navigation)
3. Click the **"My Ads"** tab
4. Click **"Create Ad"** button
5. Fill in the form:
   - **Ad Image**: Upload a banner image (recommended: 1200x400px, 3:1 ratio)
   - **Ad Title**: e.g., "Premium Tutoring Services"
   - **Target URL** (optional): e.g., "/product/123" or "https://example.com"
   - **End Date** (optional): Select when the ad should expire
6. Click **"Create Ad"**
7. ✅ You should see success message: "Ad created! It will appear on the homepage."

### Step 2: Verify Ad Appears on Homepage

1. Navigate to **Home** (bottom navigation)
2. Scroll through the **"Recently Posted"** section
3. ✅ **Expected Behavior**:
   - After every 6 products, you should see your ad banner
   - Ad should span full width with "SPONSORED" label
   - Ad should have Amazon Orange border (dashed)
   - Ad should display your uploaded image and title

### Step 3: Test Ad Tracking

#### Impression Tracking:
1. Go to **Profile → My Ads**
2. Note the current **impression count** (should be 0 initially)
3. Navigate to **Home** and scroll to see your ad
4. Return to **Profile → My Ads**
5. ✅ **Expected**: Impression count should have increased by 1

#### Click Tracking:
1. Go to **Home** and find your ad
2. Click on the ad banner
3. If you set a target_url, you should be redirected
4. Return to **Profile → My Ads**
5. ✅ **Expected**: Click count should have increased by 1
6. ✅ **CTR (Click-Through Rate)** should update automatically

### Step 4: Test Ad Management

#### Edit Ad:
1. Go to **Profile → My Ads**
2. Click **"Edit"** button on your ad
3. Modify title or target URL
4. Click **"Update Ad"**
5. ✅ Changes should be reflected immediately

#### Pause Ad:
1. Click **"Pause"** button
2. Navigate to **Home**
3. ✅ **Expected**: Ad should NOT appear in the feed (only active ads show)

#### Activate Ad:
1. Go to **Profile → My Ads**
2. Click **"Activate"** button on paused ad
3. Navigate to **Home**
4. ✅ **Expected**: Ad should reappear in the feed

#### Delete Ad:
1. Click **"Delete"** button
2. Confirm deletion
3. ✅ Ad should be removed from your list

---

## 🔍 Technical Verification

### Database Checks (Supabase Dashboard → SQL Editor)

1. **Check ads table structure:**
   ```sql
   SELECT * FROM ads ORDER BY created_at DESC LIMIT 10;
   ```

2. **Verify RPC functions exist:**
   ```sql
   SELECT proname FROM pg_proc WHERE proname LIKE 'increment_ad_%';
   ```
   Should return: `increment_ad_impressions`, `increment_ad_clicks`

3. **Check active ads query (same as homepage):**
   ```sql
   SELECT * FROM ads 
   WHERE status = 'active' 
   AND (end_date IS NULL OR end_date > NOW())
   ORDER BY created_at DESC;
   ```

4. **Verify impression/click tracking:**
   ```sql
   SELECT 
     title, 
     status, 
     impressions, 
     clicks, 
     CASE 
       WHEN impressions > 0 THEN ROUND((clicks::numeric / impressions) * 100, 2)
       ELSE 0 
     END as ctr_percentage
   FROM ads
   ORDER BY created_at DESC;
   ```

### Browser Console Checks

1. Open browser DevTools (F12)
2. Go to **Home** page
3. Check Console for any errors related to:
   - `increment_ad_impressions`
   - `increment_ad_clicks`
   - Supabase RPC calls

---

## 🐛 Common Issues & Solutions

### Issue: "Email not confirmed"
**Solution**: Confirm email in Supabase Dashboard (see `/app/memory/test_credentials.md`)

### Issue: "Ads not appearing on homepage"
**Possible Causes:**
1. No active ads exist (check status is 'active' and not expired)
2. Not enough products (need at least 6 products to see first ad)
3. Storage bucket 'ads' not created or not public

**Solution:**
```sql
-- Check ad status
SELECT id, title, status, end_date FROM ads;

-- Activate ad if paused
UPDATE ads SET status = 'active' WHERE id = 'YOUR_AD_ID';
```

### Issue: "Failed to upload image"
**Solution:**
1. Ensure 'ads' storage bucket exists and is PUBLIC
2. Check file type is supported (JPEG, PNG, GIF, WebP, SVG)
3. Verify Supabase Storage policies allow authenticated users to upload

### Issue: "Impressions/Clicks not tracking"
**Solution:**
1. Check browser console for RPC errors
2. Verify RPC functions exist in database
3. Ensure RPC functions have EXECUTE permissions:
   ```sql
   GRANT EXECUTE ON FUNCTION increment_ad_impressions(UUID) TO authenticated;
   GRANT EXECUTE ON FUNCTION increment_ad_clicks(UUID) TO authenticated;
   ```

---

## 📊 Expected Analytics Behavior

- **Impressions**: Increment when ad becomes visible on screen (useEffect in AdCard)
- **Clicks**: Increment when user clicks on ad banner
- **CTR**: Automatically calculated as (Clicks / Impressions) × 100%

**Example:**
- Impressions: 50
- Clicks: 5
- CTR: 10%

---

## 🎨 Design Specifications

- **Ad Banner Size**: 3:1 aspect ratio (e.g., 1200x400px)
- **Border**: 2px dashed Amazon Orange (#FF9900)
- **Background**: Gradient from yellow-50 to orange-50
- **Label**: "SPONSORED" on Amazon Orange background
- **Grid Span**: Full width across all columns
- **Interleaving**: 1 ad per 6 products

---

## 📌 User Request: "Just have the ads after a few posts"

**Current Implementation**: Ads appear after every 6 products  
**Configurable**: You can adjust this in `/app/components/ProductFeedWithAds.js`:

```javascript
// Line 15: Change the number to adjust frequency
if ((i + 1) % 6 === 0 && adIndex < ads.length) {
  //         ^ Change this number to show ads less/more frequently
  //         3 = after every 3 products
  //         10 = after every 10 products
}
```

---

## ✅ Verification Checklist

- [ ] ADS_MIGRATION.sql executed in Supabase
- [ ] 'ads' storage bucket created and set to PUBLIC
- [ ] Test account email confirmed
- [ ] Can create new ad via "My Ads" tab
- [ ] Ad appears on homepage after 6 products
- [ ] Ad has "SPONSORED" label and Amazon Orange styling
- [ ] Impressions increment when viewing ad
- [ ] Clicks increment when clicking ad
- [ ] CTR calculates correctly
- [ ] Can edit ad details
- [ ] Can pause/activate ad
- [ ] Can delete ad
- [ ] Paused ads don't appear on homepage
- [ ] Expired ads (past end_date) don't appear

---

## 📝 Notes for User

The Advertisement System is **fully implemented** and ready for use. All tracking functionality is in place using Supabase RPC functions. The only requirement is to confirm the test email in your Supabase dashboard to access the application.

For production use, you may want to:
1. Add admin review/approval workflow before ads go live
2. Implement ad performance analytics dashboard
3. Add payment integration for paid advertisements
4. Set up automated email reports for ad performance
5. Add A/B testing for ad variations

**Need Help?** Check console logs and Supabase Dashboard for any errors during testing.
