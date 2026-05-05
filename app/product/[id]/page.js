import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ArrowLeft, MapPin, Heart, Share2 } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import ProductDetailClient from '@/components/ProductDetailClient'

export default async function ProductDetailPage({ params }) {
  const supabase = await createClient()
  
  const { data: { session } } = await supabase.auth.getSession()
  
  if (!session) {
    redirect('/login')
  }

  const { data: product } = await supabase
    .from('products')
    .select(`
      *,
      seller:profiles!products_seller_id_fkey(id, full_name, avatar_url, phone)
    `)
    .eq('id', params.id)
    .single()

  if (!product) {
    notFound()
  }

  // Check if user has favorited
  const { data: favorite } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', session.user.id)
    .eq('product_id', product.id)
    .single()

  const conditionColors = {
    NEW: 'bg-emerald text-white',
    GOOD: 'bg-blue-500 text-white',
    FAIR: 'bg-yellow-500 text-white'
  }

  const isSeller = product.seller_id === session.user.id

  return (
    <>
      <ProductDetailClient 
        product={product}
        userId={session.user.id}
        isSeller={isSeller}
        initialFavorited={!!favorite}
      />
      <BottomNav />
    </>
  )
}
