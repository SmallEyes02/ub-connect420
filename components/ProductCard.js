'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Heart, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function ProductCard({ product, userId, onFavoriteChange }) {
  const [isFavorited, setIsFavorited] = useState(false)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const isHotNearYou = () => {
    const created = new Date(product.created_at)
    const now = new Date()
    const hoursDiff = (now - created) / (1000 * 60 * 60)
    return hoursDiff < 24
  }

  const isMeetAtLibrary = () => {
    return product.location?.toLowerCase().includes('library')
  }

  const handleFavorite = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!userId) {
      toast.error('Please login to favorite items')
      return
    }

    setLoading(true)
    try {
      if (isFavorited) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', userId)
          .eq('product_id', product.id)

        if (error) throw error
        setIsFavorited(false)
        toast.success('Removed from favorites')
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert({ user_id: userId, product_id: product.id })

        if (error) throw error
        setIsFavorited(true)
        toast.success('Added to favorites')
      }
      
      if (onFavoriteChange) onFavoriteChange()
    } catch (error) {
      toast.error('Failed to update favorite')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Link href={`/product/${product.id}`}>
      <div className="bg-white rounded border border-border-gray overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 group">
        <div className="relative aspect-square bg-gray-50">
          {product.images && product.images.length > 0 ? (
            <Image
              src={product.images[0]}
              alt={product.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-300">
              <span className="text-4xl">📦</span>
            </div>
          )}
          
          {/* Hot Badge */}
          {isHotNearYou() && (
            <div className="absolute top-2 left-2">
              <span className="inline-flex items-center gap-1 bg-amazon-orange text-text-primary text-xs font-bold px-2 py-1 rounded">
                <span className="w-2 h-2 bg-red-600 rounded-full"></span>
                Hot
              </span>
            </div>
          )}

          {/* Condition Badge - Top Right */}
          <div className="absolute top-2 right-2">
            <Badge className="bg-badge-bg text-text-primary border-none text-xs px-2 py-0.5 rounded">
              {product.condition}
            </Badge>
          </div>

          {/* Favorite Button */}
          <button
            onClick={handleFavorite}
            disabled={loading}
            className="absolute bottom-2 right-2 bg-white p-2 rounded-sm hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100 shadow-sm border border-border-gray"
          >
            <Heart 
              className={cn(
                'w-4 h-4 transition-colors',
                isFavorited ? 'fill-red-600 text-red-600' : 'text-text-secondary'
              )} 
            />
          </button>
        </div>

        <div className="p-3 space-y-2">
          <h3 className="font-bold text-base text-text-primary line-clamp-2 leading-tight">{product.title}</h3>
          
          <p className="text-text-primary font-bold text-xl">P{product.price}</p>

          <div className="flex items-center gap-1 text-xs text-text-secondary">
            <MapPin className="w-3.5 h-3.5" />
            <span className="truncate">{product.location}</span>
          </div>

          {isMeetAtLibrary() && (
            <Badge variant="outline" className="text-xs border-amazon-orange text-amazon-orange bg-orange-50">
              📍 Meet at: Library
            </Badge>
          )}

          {product.allow_offers && (
            <Button 
              size="sm" 
              variant="outline"
              className="w-full border-border-gray text-text-primary hover:bg-gray-50 transition-colors text-xs h-8 rounded bg-white font-bold"
              onClick={(e) => {
                e.preventDefault()
              }}
            >
              Make Offer
            </Button>
          )}
        </div>
      </div>
    </Link>
  )
}
