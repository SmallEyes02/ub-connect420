# UB CampusConnect - Student Marketplace

A complete, production-ready student marketplace web application built for University of Botswana students using **Next.js 15**, **Supabase**, **Tailwind CSS**, and **shadcn/ui**.

## 🚀 Features

### 🔐 Authentication & Onboarding
- Email/Password sign up and login
- Google OAuth integration (Continue with Google)
- Profile completion with validation (phone: 7 digits starting with 7)
- Avatar upload to Supabase Storage
- Two splash screens (shown once)

### 🛒 Marketplace
- Unified buyer/seller accounts
- Product listing with up to 5 images
- Categories: Textbooks, Electronics, Furniture, Services, Housing
- Product conditions: NEW, GOOD, FAIR
- "Near You" section (location-based filtering)
- "Recently Posted" feed
- Real-time product search with filters
- Favorites system

### 💰 Commission System
- Automatic 5% commission deduction on sales
- Transaction tracking with detailed breakdown
- Commission displayed in "Sold" tab

### 💬 Offers & Real-time Chat
- Make offers on products
- Real-time messaging using Supabase Realtime
- Offer acceptance flow (marks product as sold, creates transaction)
- Conversation history

### 👤 User Profile
- **My Listings** - View and manage your products
- **Purchases** - Items you've bought
- **Sold** - Items you've sold with commission breakdown
- **Favorites** - Saved items
- Edit profile functionality

### 📢 Wanted Board
- Post items you're looking for
- Sticky-note style UI with rotation effects
- Delete your own posts
- Community-driven feature

### 🎨 Design
- **Colors**: Deep Emerald Green (#0F6D5B), Warm Cream (#F7F5F2), Muted Orange (#F4A261), Dusty Gold (#E9C46A)
- **Fonts**: Poppins (headings), Inter (body)
- **Mobile-first** with bottom navigation
- Loading skeletons, hover effects, smooth transitions
- "Hot near you" and "Meet at Library" badges

---

## 📦 Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Database & Backend**: Supabase (PostgreSQL + Auth + Storage + Realtime)
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: React hooks + Supabase client
- **Fonts**: Poppins, Inter (from Google Fonts)

---

## 🔧 Setup Instructions

### Prerequisites
- Node.js 18+
- A Supabase account and project

### 1. Clone and Install Dependencies

```bash
cd /app
yarn install
```

### 2. Set Up Supabase

#### A. Create Database Schema

1. Go to your Supabase dashboard: https://supabase.com/dashboard
2. Select your project
3. Go to **SQL Editor** (left sidebar)
4. Click **"New query"**
5. Copy the contents of `/app/SUPABASE_SCHEMA.sql`
6. Paste and click **"Run"**

This creates:
- All tables (profiles, products, favorites, conversations, messages, offers, transactions, reviews, wanted_posts)
- Row Level Security (RLS) policies
- Database triggers (auto-profile creation, commission calculation)

#### B. Create Storage Buckets

1. Go to **Storage** in Supabase Dashboard
2. Click **"New bucket"**
3. Create bucket `product-images` with **public** access
4. Create bucket `avatars` with **public** access

#### C. Enable Realtime (for chat)

1. Go to **Database** → **Replication**
2. Find `messages` table
3. Enable replication for `messages` table

#### D. (Optional) Configure Google OAuth

1. Go to **Authentication** → **Providers**
2. Enable **Google** provider
3. Follow Supabase instructions to set up Google OAuth credentials

### 3. Environment Variables

Your `.env` file already contains the Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xsjeanwpuihyvzffqfbe.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_ShGKn83ES78WWfMCCAsX2w_GKUgzFlR
```

### 4. Run the Application

```bash
yarn dev
```

Visit: http://localhost:3000

---

## 📱 App Structure

```
/app
├── app/
│   ├── layout.js                 # Root layout with fonts
│   ├── page.js                   # Redirect to splash
│   ├── splash/page.js            # Two splash screens
│   ├── login/page.js             # Login page
│   ├── signup/page.js            # Signup page
│   ├── complete-profile/page.js  # Profile completion
│   ├── home/page.js              # Main marketplace (server)
│   ├── sell/page.js              # List item for sale
│   ├── search/page.js            # Search with filters
│   ├── product/[id]/page.js      # Product detail (server)
│   ├── messages/page.js          # Real-time chat
│   ├── profile/page.js           # User profile with tabs
│   ├── wanted/page.js            # Wanted board
│   └── auth/callback/route.js    # OAuth callback
│
├── components/
│   ├── BottomNav.js              # Mobile bottom navigation
│   ├── ProductCard.js            # Reusable product card
│   ├── ProductDetailClient.js    # Client component for product detail
│   └── ui/                       # shadcn/ui components
│
├── lib/
│   ├── supabase/
│   │   ├── client.js             # Browser Supabase client
│   │   └── server.js             # Server Supabase client
│   └── utils.js                  # Utility functions
│
├── middleware.js                 # Auth + profile completion redirect
└── SUPABASE_SCHEMA.sql           # Database schema
```

---

## 🔑 Key Features Implementation

### Authentication Flow
1. User visits app → Splash screens (localStorage check)
2. Sign up/Login → Profile completion (forced by middleware)
3. Middleware checks if profile fields are complete
4. Redirects to `/complete-profile` if incomplete

### Product Listing
1. Upload images to `product-images` bucket
2. Save product with image URLs to `products` table
3. RLS ensures only seller can update/delete

### Offers & Sales
1. Buyer makes offer → Creates `offer` record + sends message
2. Seller accepts offer → Updates offer status + marks product as sold
3. Database trigger creates `transaction` record with 5% commission
4. Transaction shows in both buyer's "Purchases" and seller's "Sold" tabs

### Real-time Chat
1. Uses Supabase Realtime subscriptions
2. Listens to `INSERT` events on `messages` table
3. Auto-scrolls to new messages
4. Shows offer acceptance buttons for sellers

### Commission System
- Trigger: `on_product_sold` (fires when `products.status` → 'sold')
- Finds accepted offer → Calculates 5% commission
- Inserts into `transactions` table
- Displayed in Profile → Sold tab

---

## 🛡️ Security

- **Row Level Security (RLS)** enabled on all tables
- Users can only:
  - View all products and profiles
  - Create/update/delete their own products
  - Access their own conversations and messages
  - Manage their own favorites and offers
- Server-side session management with secure cookies
- Middleware protects routes and enforces profile completion

---

## 📸 Database Schema Highlights

### Key Tables
- `profiles` - User profiles (extends auth.users)
- `products` - Product listings
- `conversations` - Chat conversations
- `messages` - Chat messages (with type: 'text' or 'offer')
- `offers` - Price offers (linked to conversations)
- `transactions` - Sale records with commission tracking
- `favorites` - Saved products
- `wanted_posts` - Community wanted board
- `reviews` - User reviews (future feature)

### Important Triggers
1. `handle_new_user` - Auto-creates profile on signup
2. `handle_product_sold` - Auto-creates transaction with 5% commission when product status → 'sold'
3. `update_updated_at_column` - Auto-updates timestamps

---

## 🎨 Design System

### Colors
```css
emerald: #0F6D5B       /* Primary actions, brand color */
cream: #F7F5F2         /* Background */
muted-orange: #F4A261  /* CTA buttons */
dusty-gold: #E9C46A    /* Highlights, badges */
```

### Typography
- **Headings**: Poppins (600-700)
- **Body**: Inter (400-500)

### Components
- Buttons: rounded-full or rounded-lg
- Cards: rounded-xl with shadow-sm
- Inputs: h-12 (48px) for better mobile UX

---

## 🚧 Future Enhancements

- [ ] Reviews system (UI ready, needs implementation)
- [ ] Push notifications for new messages
- [ ] Image compression before upload
- [ ] Advanced search (location radius, date filters)
- [ ] In-app reporting system
- [ ] Admin dashboard
- [ ] PWA support

---

## 📝 Notes

- **Phone validation**: Exactly 7 digits, first digit must be 7 (e.g., 71234567)
- **No email restriction**: Any email allowed (not limited to @ub.ac.bw)
- **Image limits**: Max 5 images per product
- **Commission**: Fixed at 5% (hardcoded in trigger)
- **Realtime**: Requires table replication enabled in Supabase

---

## 🙏 Credits

Built with:
- [Next.js](https://nextjs.org/)
- [Supabase](https://supabase.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Lucide Icons](https://lucide.dev/)
- [date-fns](https://date-fns.org/)

---

## 📄 License

This project is for educational purposes.

---

**Built for University of Botswana students. Buy. Sell. Connect on Campus.**
