import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import ProductCard from '@/components/ProductCard'
import ProductFeedWithAds from '@/components/ProductFeedWithAds'
import { Button } from '@/components/ui/button'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import Link from 'next/link'
import { Search, Package, Laptop, Home as HomeIcon, Briefcase, Building, Coffee } from 'lucide-react'

export default async function HomePage() {
  const supabase = await createClient()
  
  const { data: { session } } = await supabase.auth.getSession()
  
  if (!session) {
    redirect('/login')
  }

  // Get user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single()

  // Get recently posted products
  const { data: recentProducts } = await supabase
    .from('products')
    .select(`
      *,
      seller:profiles!products_seller_id_fkey(full_name, avatar_url)
    `)
    .eq('status', 'available')
    .order('created_at', { ascending: false })
    .limit(20)

  // Get active ads for homepage
  const { data: activeAds } = await supabase
    .from('ads')
    .select('*')
    .eq('status', 'active')
    .or('end_date.is.null,end_date.gt.' + new Date().toISOString())
    .limit(5)

  // Get products near user (same location)
  const { data: nearbyProducts } = await supabase
    .from('products')
    .select(`
      *,
      seller:profiles!products_seller_id_fkey(full_name, avatar_url)
    `)
    .eq('status', 'available')
    .eq('location', profile?.location || 'Main Campus')
    .order('created_at', { ascending: false })
    .limit(10)

  const categories = [
    { name: 'Textbooks', icon: Package, color: 'bg-blue-50 text-blue-600', href: '/search?category=Textbooks' },
    { name: 'Electronics', icon: Laptop, color: 'bg-purple-50 text-purple-600', href: '/search?category=Electronics' },
    { name: 'Furniture', icon: HomeIcon, color: 'bg-green-50 text-green-600', href: '/search?category=Furniture' },
    { name: 'Services', icon: Briefcase, color: 'bg-orange-50 text-orange-600', href: '/search?category=Services' },
    { name: 'Housing', icon: Building, color: 'bg-red-50 text-red-600', href: '/search?category=Housing' },
    { name: 'Snacks', icon: Coffee, color: 'bg-yellow-50 text-yellow-700', href: '/search?category=Snacks' },
  ]

  return (
    <div className="min-h-screen bg-white pb-20">
      {/* Header */}
      <header className="bg-white border-b border-border-gray sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-text-primary">UB CampusConnect</h1>
              <p className="text-xs text-text-secondary">Hello, {profile?.full_name || 'Student'}</p>
            </div>
            <Link href="/search">
              <Button variant="ghost" size="icon" className="text-text-secondary hover:text-amazon-orange">
                <Search className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white border-b border-border-gray py-8 px-4">
        <div className="container mx-auto text-center space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold text-text-primary">
            Find what you need on campus — fast
          </h2>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/search">
              <Button size="lg" className="bg-amazon-orange hover:bg-amazon-orange-hover text-text-primary w-full sm:w-auto rounded font-bold shadow-sm">
                Browse Items
              </Button>
            </Link>
            <Link href="/sell">
              <Button size="lg" variant="outline" className="border-border-gray text-text-primary hover:bg-gray-50 w-full sm:w-auto rounded font-bold bg-white">
                Sell Something
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-6 px-4 bg-gray-50">
        <div className="container mx-auto">
          <h3 className="text-lg font-bold text-text-primary mb-4">Browse Categories</h3>
          <ScrollArea className="w-full">
            <div className="flex gap-3 pb-2">
              {categories.map((category) => {
                const Icon = category.icon
                return (
                  <Link key={category.name} href={category.href}>
                    <div className="flex flex-col items-center gap-2 min-w-[80px] hover:scale-105 transition-transform">
                      <div className={`w-16 h-16 rounded ${category.color} flex items-center justify-center shadow-sm border border-border-gray`}>
                        <Icon className="w-7 h-7" />
                      </div>
                      <span className="text-xs font-bold text-text-primary text-center">{category.name}</span>
                    </div>
                  </Link>
                )
              })}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </section>

      {/* Near You Section */}
      {nearbyProducts && nearbyProducts.length > 0 && (
        <section className="py-6 px-4 bg-white border-y border-border-gray">
          <div className="container mx-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-text-primary">Near You</h3>
              <Link href="/search" className="text-sm text-amazon-orange hover:underline font-bold">
                See all
              </Link>
            </div>
            <ScrollArea className="w-full">
              <div className="flex gap-4 pb-2">
                {nearbyProducts.map((product) => (
                  <div key={product.id} className="min-w-[200px]">
                    <ProductCard product={product} userId={session.user.id} />
                  </div>
                ))}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>
        </section>
      )}

      {/* Recently Posted */}
      <section className="py-6 px-4">
        <div className="container mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-text-primary">Recently Posted</h3>
          </div>
          
          {recentProducts && recentProducts.length > 0 ? (
            <ProductFeedWithAds 
              products={recentProducts} 
              ads={activeAds || []} 
              userId={session.user.id} 
            />
          ) : (
            <div className="text-center py-12 bg-white rounded border border-border-gray shadow-sm">
              <p className="text-text-secondary mb-4">No products yet</p>
              <Link href="/sell">
                <Button className="bg-amazon-orange hover:bg-amazon-orange-hover text-text-primary rounded font-bold">
                  Be the first to sell!
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      <BottomNav />
    </div>
  )
}
