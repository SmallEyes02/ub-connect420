'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { ArrowLeft, Settings, LogOut } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import BottomNav from '@/components/BottomNav'
import ProductCard from '@/components/ProductCard'
import MyAdsTab from '@/components/MyAdsTab'

export default function ProfilePage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [profile, setProfile] = useState(null)
  const [myListings, setMyListings] = useState([])
  const [purchases, setPurchases] = useState([])
  const [sales, setSales] = useState([])
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadProfileData()
  }, [])

  const loadProfileData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        router.push('/login')
        return
      }

      // Get profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()

      setProfile(profileData)

      // Get my listings
      const { data: listingsData } = await supabase
        .from('products')
        .select('*')
        .eq('seller_id', session.user.id)
        .order('created_at', { ascending: false })

      setMyListings(listingsData || [])

      // Get purchases (from transactions)
      const { data: purchasesData } = await supabase
        .from('transactions')
        .select(`
          *,
          product:products(id, title, images),
          seller:profiles!transactions_seller_id_fkey(full_name)
        `)
        .eq('buyer_id', session.user.id)
        .order('created_at', { ascending: false })

      setPurchases(purchasesData || [])

      // Get sales (from transactions)
      const { data: salesData } = await supabase
        .from('transactions')
        .select(`
          *,
          product:products(id, title, images),
          buyer:profiles!transactions_buyer_id_fkey(full_name)
        `)
        .eq('seller_id', session.user.id)
        .order('created_at', { ascending: false })

      setSales(salesData || [])

      // Get favorites
      const { data: favoritesData } = await supabase
        .from('favorites')
        .select(`
          *,
          product:products(*)
        `)
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })

      setFavorites(favoritesData || [])

    } catch (error) {
      toast.error('Failed to load profile data')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      toast.success('Logged out successfully')
      // Redirect to login page
      window.location.href = '/login'
    } catch (error) {
      toast.error('Failed to logout')
    }
  }

  const handleMarkAsSold = async (productId) => {
    if (!confirm('Mark this item as sold?')) return

    try {
      const { error } = await supabase
        .from('products')
        .update({ status: 'sold' })
        .eq('id', productId)

      if (error) throw error

      toast.success('Item marked as sold!')
      loadProfileData()
    } catch (error) {
      toast.error('Failed to update status')
    }
  }

  if (loading) {
    return <div className="min-h-screen bg-white flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-white pb-20">
      {/* Header */}
      <header className="bg-white border-b border-border-gray">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/home">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="text-xl font-bold text-text-primary">Profile</h1>
            <div className="w-10" />
          </div>
        </div>
      </header>

      {/* Profile Header */}
      <div className="bg-white border-b border-border-gray py-8 px-4">
        <div className="container mx-auto text-center space-y-4">
          <Avatar className="w-24 h-24 mx-auto border-2 border-border-gray shadow-sm">
            <AvatarImage src={profile?.avatar_url} />
            <AvatarFallback className="bg-badge-bg text-text-primary text-2xl font-bold">
              {profile?.full_name?.[0] || 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="text-text-primary">
            <h2 className="text-2xl font-bold">{profile?.full_name}</h2>
            <p className="text-sm text-text-secondary">{profile?.course} • Year {profile?.year_of_study}</p>
            <p className="text-sm text-text-secondary">{profile?.phone}</p>
          </div>
          <div className="flex gap-3 justify-center">
            <Link href="/complete-profile">
              <Button variant="outline" size="sm" className="border-border-gray text-text-primary hover:bg-gray-50 rounded bg-white">
                <Settings className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </Link>
            <Button 
              variant="outline" 
              size="sm" 
              className="border-border-gray text-text-secondary hover:bg-gray-50 rounded bg-white"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="listings" className="w-full">
          <TabsList className="w-full grid grid-cols-5 h-auto bg-white border border-border-gray rounded p-1">
            <TabsTrigger value="listings" className="text-xs data-[state=active]:bg-amazon-orange data-[state=active]:text-text-primary rounded">Listings</TabsTrigger>
            <TabsTrigger value="purchases" className="text-xs data-[state=active]:bg-amazon-orange data-[state=active]:text-text-primary rounded">Purchases</TabsTrigger>
            <TabsTrigger value="sold" className="text-xs data-[state=active]:bg-amazon-orange data-[state=active]:text-text-primary rounded">Sold</TabsTrigger>
            <TabsTrigger value="favorites" className="text-xs data-[state=active]:bg-amazon-orange data-[state=active]:text-text-primary rounded">Favorites</TabsTrigger>
            <TabsTrigger value="ads" className="text-xs data-[state=active]:bg-amazon-orange data-[state=active]:text-text-primary rounded">My Ads</TabsTrigger>
          </TabsList>

          {/* My Listings */}
          <TabsContent value="listings" className="mt-6">
            {myListings.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {myListings.map((product) => (
                  <div key={product.id}>
                    <ProductCard product={product} userId={profile?.id} />
                    {product.status === 'available' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full mt-2 rounded border-border-gray bg-white"
                        onClick={() => handleMarkAsSold(product.id)}
                      >
                        Mark as Sold
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <Card className="p-8 text-center bg-white border border-border-gray shadow-sm">
                <p className="text-text-secondary mb-4">You haven't listed any items yet</p>
                <Link href="/sell">
                  <Button className="bg-amazon-orange hover:bg-amazon-orange-hover text-text-primary rounded font-bold">
                    List Your First Item
                  </Button>
                </Link>
              </Card>
            )}
          </TabsContent>

          {/* Purchases */}
          <TabsContent value="purchases" className="mt-6">
            {purchases.length > 0 ? (
              <div className="space-y-3">
                {purchases.map((transaction) => (
                  <Card key={transaction.id} className="p-5 bg-white border border-border-gray shadow-sm">
                    <div className="flex gap-4">
                      <div className="w-20 h-20 bg-gray-50 rounded border border-border-gray overflow-hidden flex-shrink-0">
                        {transaction.product?.images?.[0] && (
                          <img
                            src={transaction.product.images[0]}
                            alt={transaction.product.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-text-primary">{transaction.product?.title}</h3>
                        <p className="text-sm text-text-secondary">Seller: {transaction.seller?.full_name}</p>
                        <p className="text-lg font-bold text-text-primary mt-1">P{transaction.sale_price}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-8 text-center bg-white border border-border-gray shadow-sm">
                <p className="text-text-secondary">No purchases yet</p>
              </Card>
            )}
          </TabsContent>

          {/* Sold */}
          <TabsContent value="sold" className="mt-6">
            {sales.length > 0 ? (
              <div className="space-y-3">
                {sales.map((transaction) => (
                  <Card key={transaction.id} className="p-5 bg-white border border-border-gray shadow-sm">
                    <div className="flex gap-4">
                      <div className="w-20 h-20 bg-gray-50 rounded border border-border-gray overflow-hidden flex-shrink-0">
                        {transaction.product?.images?.[0] && (
                          <img
                            src={transaction.product.images[0]}
                            alt={transaction.product.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-text-primary">{transaction.product?.title}</h3>
                        <p className="text-sm text-text-secondary">Buyer: {transaction.buyer?.full_name}</p>
                        <div className="mt-2 space-y-1">
                          <p className="text-sm">
                            <span className="text-text-secondary">Sale Price:</span>{' '}
                            <span className="font-bold text-text-primary">P{transaction.sale_price}</span>
                          </p>
                          <p className="text-sm">
                            <span className="text-text-secondary">Commission (5%):</span>{' '}
                            <span className="text-red-600 font-bold">-P{transaction.commission}</span>
                          </p>
                          <p className="text-sm">
                            <span className="text-text-secondary">You Received:</span>{' '}
                            <span className="font-bold text-green-600">P{transaction.seller_payout}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-8 text-center bg-white border border-border-gray shadow-sm">
                <p className="text-text-secondary">No sales yet</p>
              </Card>
            )}
          </TabsContent>

          {/* Favorites */}
          <TabsContent value="favorites" className="mt-6">
            {favorites.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {favorites.map((fav) => (
                  fav.product && <ProductCard key={fav.id} product={fav.product} userId={profile?.id} onFavoriteChange={loadProfileData} />
                ))}
              </div>
            ) : (
              <Card className="p-8 text-center bg-white border border-border-gray shadow-sm">
                <p className="text-text-secondary">No favorites yet</p>
              </Card>
            )}
          </TabsContent>

          {/* My Ads */}
          <TabsContent value="ads" className="mt-6">
            <MyAdsTab userId={profile?.id} />
          </TabsContent>
        </Tabs>
      </div>

      <BottomNav />
    </div>
  )
}
