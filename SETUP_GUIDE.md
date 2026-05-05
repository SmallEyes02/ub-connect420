# 🚀 UB CampusConnect - Quick Setup Guide

## Step 1: Database Setup (CRITICAL - Do This First!)

### A. Run SQL Schema in Supabase

1. **Open Supabase Dashboard**: https://supabase.com/dashboard
2. **Select your project**: Click on your project
3. **Open SQL Editor**: Click "SQL Editor" in left sidebar
4. **Create new query**: Click "New query" button
5. **Copy & paste**: Copy ALL contents from `/app/SUPABASE_SCHEMA.sql`
6. **Run**: Click the "Run" button (or press Cmd/Ctrl + Enter)
7. **Verify**: You should see "Success. No rows returned" message

This creates:
- ✅ 9 tables with proper relationships
- ✅ Row Level Security (RLS) policies
- ✅ 3 database triggers (profile creation, commission calculation, timestamps)
- ✅ Indexes for performance

### B. Create Storage Buckets

1. **Go to Storage**: Click "Storage" in left sidebar
2. **Create first bucket**:
   - Click "New bucket"
   - Name: `product-images`
   - Make it **Public**
   - Click "Create bucket"

3. **Create second bucket**:
   - Click "New bucket"
   - Name: `avatars`
   - Make it **Public**
   - Click "Create bucket"

### C. Enable Realtime for Chat

1. **Go to Database**: Click "Database" in left sidebar
2. **Click on "Replication"** tab
3. **Find tables**: Scroll to find `messages` and `conversations` tables
4. **Enable replication**: Toggle ON for both tables
5. **Save changes**

---

## Step 2: (Optional) Google OAuth Setup

If you want "Continue with Google" to work:

1. **Go to Authentication**: Click "Authentication" in Supabase sidebar
2. **Click "Providers"** tab
3. **Find Google**: Scroll to Google provider
4. **Enable**: Toggle it ON
5. **Configure**:
   - Follow Supabase's instructions to create Google OAuth credentials
   - Add your Google Client ID and Secret
   - Add redirect URL: `https://your-project-url.supabase.co/auth/v1/callback`
6. **Save**

---

## Step 3: Test the Application

### A. Start Development Server

```bash
cd /app
yarn dev
```

Visit: http://localhost:3000

### B. Test Flow

1. **Splash Screen**: Should see two splash screens (only shown once)
2. **Sign Up**: Create an account with any email
3. **Complete Profile**: Fill in all required fields
   - Full name
   - Course
   - Year of study
   - Phone (7 digits starting with 7, e.g., 71234567)
   - Location (optional)
   - Avatar (optional)
4. **Home Page**: Should see marketplace with categories
5. **List Item**: Click the big orange "+" button
   - Upload images (1-5)
   - Fill in details
   - Submit
6. **View Product**: Click on any product card
7. **Make Offer**: Try making an offer (if enabled)
8. **Chat**: Send a message to seller
9. **Profile**: Check all tabs (Listings, Purchases, Sold, Favorites)
10. **Wanted Board**: Post a wanted item

---

## 🔍 Troubleshooting

### Issue: "Failed to fetch" errors

**Solution**: Make sure you've run the SQL schema in Supabase. Check that all tables exist:
```sql
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
```

### Issue: Images not uploading

**Solution**: 
1. Check that storage buckets exist
2. Make sure buckets are **Public**
3. Check browser console for errors

### Issue: Chat not real-time

**Solution**: Enable replication for `messages` table in Database → Replication

### Issue: Profile completion keeps redirecting

**Solution**: Make sure you filled ALL required fields:
- Full name
- Course
- Year of study
- Phone (exactly 7 digits, starting with 7)

### Issue: Commission not calculating

**Solution**: The database trigger handles this automatically. Check:
1. Trigger `handle_product_sold` exists in Supabase
2. Product status changed to 'sold'
3. An offer was accepted (buyer_id is set)

### Issue: Google OAuth not working

**Solution**:
1. Enable Google provider in Supabase
2. Add correct redirect URLs
3. Test the OAuth flow in Supabase auth settings

---

## 📊 Verify Database Setup

Run this query in Supabase SQL Editor to verify all tables exist:

```sql
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE columns.table_name = tables.table_name) as column_count
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'profiles', 'products', 'favorites', 'conversations', 
    'messages', 'offers', 'transactions', 'reviews', 'wanted_posts'
  )
ORDER BY table_name;
```

You should see 9 tables listed.

---

## 🔐 Check RLS Policies

Run this to verify RLS is enabled:

```sql
SELECT 
  tablename, 
  (SELECT COUNT(*) FROM pg_policies WHERE pg_policies.tablename = pg_tables.tablename) as policy_count
FROM pg_tables 
WHERE schemaname = 'public'
  AND tablename IN (
    'profiles', 'products', 'favorites', 'conversations', 
    'messages', 'offers', 'transactions', 'reviews', 'wanted_posts'
  );
```

Each table should have at least 1 policy.

---

## 🎯 Test Specific Features

### Test Commission System

1. Create a product as User A
2. Make an offer as User B
3. Accept offer as User A
4. Check User A's Profile → Sold tab
5. Should see: Sale price, Commission (5%), Payout (95%)

### Test Real-time Chat

1. Open app in two browser windows (different users)
2. Start conversation about a product
3. Send message from one window
4. Message should appear instantly in other window (no refresh needed)

### Test Wanted Board

1. Go to Wanted Board (access via home or direct URL: /wanted)
2. Click "Post" button
3. Create a wanted item
4. Should appear immediately in sticky-note style

---

## 🚨 Common Mistakes

1. ❌ **Forgetting to run SUPABASE_SCHEMA.sql** → Nothing will work
2. ❌ **Not making storage buckets public** → Image uploads fail
3. ❌ **Not enabling realtime replication** → Chat won't update live
4. ❌ **Using wrong phone format** → Must be 7 digits starting with 7
5. ❌ **Not completing profile** → Will be stuck in redirect loop

---

## ✅ Success Checklist

Before testing, make sure:

- [ ] Ran `SUPABASE_SCHEMA.sql` in Supabase SQL Editor
- [ ] Created `product-images` bucket (public)
- [ ] Created `avatars` bucket (public)
- [ ] Enabled replication for `messages` table
- [ ] (Optional) Configured Google OAuth
- [ ] `yarn install` completed successfully
- [ ] No errors in terminal when running `yarn dev`
- [ ] Can access http://localhost:3000

---

## 📞 Need Help?

Check these resources:
1. **Supabase Docs**: https://supabase.com/docs
2. **Next.js Docs**: https://nextjs.org/docs
3. **Console Errors**: Check browser console (F12) for detailed errors
4. **Network Tab**: Check if API calls are failing

---

## 🎉 You're Ready!

Once all steps are complete, you should have a fully functional student marketplace with:
- User authentication
- Product listings with images
- Real-time chat
- Offers and commission system
- Profile management
- Wanted board

**Happy selling! 🛍️**
