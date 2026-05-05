'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowLeft, MapPin, Heart, Share2 } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function ProductDetailClient({ product, userId, isSeller, initialFavorited }) {
  const router = useRouter()
  const supabase = createClient()
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isFavorited, setIsFavorited] = useState(initialFavorited)
  const [offerAmount, setOfferAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [offerDialogOpen, setOfferDialogOpen] = useState(false)

  const conditionColors = {
    NEW: 'bg-emerald text-white',
    GOOD: 'bg-blue-500 text-white',
    FAIR: 'bg-yellow-500 text-white'
  }

  const handleFavorite = async () => {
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
    } catch (error) {
      toast.error('Failed to update favorite')
    } finally {
      setLoading(false)
    }
  }

  const handleMessageSeller = async () => {
    setLoading(true)
    try {
      // Check if conversation already exists
      const { data: existingConvo } = await supabase
        .from('conversations')
        .select('id')
        .eq('product_id', product.id)
        .eq('buyer_id', userId)
        .eq('seller_id', product.seller_id)
        .single()

      if (existingConvo) {
        router.push(`/messages?conversation=${existingConvo.id}`)
        return
      }

      // Create new conversation
      const { data: newConvo, error } = await supabase
        .from('conversations')
        .insert({
          product_id: product.id,
          buyer_id: userId,
          seller_id: product.seller_id
        })
        .select()
        .single()

      if (error) throw error

      router.push(`/messages?conversation=${newConvo.id}`)
    } catch (error) {
      toast.error('Failed to start conversation')
    } finally {
      setLoading(false)
    }
  }

  const handleMakeOffer = async () => {
    if (!offerAmount || parseFloat(offerAmount) <= 0) {
      toast.error('Please enter a valid offer amount')
      return
    }

    if (parseFloat(offerAmount) >= product.price) {
      toast.error('Offer must be less than asking price')
      return
    }

    setLoading(true)
    try {
      // Check/create conversation
      let conversationId
      const { data: existingConvo } = await supabase
        .from('conversations')
        .select('id')
        .eq('product_id', product.id)
        .eq('buyer_id', userId)
        .eq('seller_id', product.seller_id)
        .single()

      if (existingConvo) {
        conversationId = existingConvo.id
      } else {
        const { data: newConvo, error } = await supabase
          .from('conversations')
          .insert({
            product_id: product.id,
            buyer_id: userId,
            seller_id: product.seller_id
          })
          .select()
          .single()

        if (error) throw error
        conversationId = newConvo.id
      }

      // Create offer
      const { error: offerError } = await supabase
        .from('offers')
        .insert({
          product_id: product.id,
          buyer_id: userId,
          conversation_id: conversationId,
          offered_price: parseFloat(offerAmount)
        })

      if (offerError) throw offerError

      // Send message with offer
      await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          content: `I'd like to offer P${offerAmount} for this item.`,
          type: 'offer',
          offer_amount: parseFloat(offerAmount)
        })

      toast.success('Offer sent!')
      setOfferDialogOpen(false)
      router.push(`/messages?conversation=${conversationId}`)
    } catch (error) {
      toast.error('Failed to send offer')
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsSold = async () => {
    if (!confirm('Mark this item as sold?')) return

    setLoading(true)
    try {
      const { error } = await supabase
        .from('products')
        .update({ status: 'sold' })
        .eq('id', product.id)

      if (error) throw error

      toast.success('Item marked as sold!')
      router.refresh()
    } catch (error) {
      toast.error('Failed to update status')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/home">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex gap-2">
              <Button variant="ghost" size="icon" onClick={handleFavorite} disabled={loading}>
                <Heart className={cn('w-5 h-5', isFavorited && 'fill-red-500 text-red-500')} />
              </Button>
              <Button variant="ghost" size="icon">
                <Share2 className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Images */}
      <div className="relative aspect-square bg-gray-900">
        {product.images && product.images.length > 0 ? (
          <>
            <Image
              src={product.images[currentImageIndex]}
              alt={product.title}
              fill
              className="object-contain"
            />
            {product.images.length > 1 && (
              <>
                <div className="absolute inset-0 flex items-center justify-between px-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="bg-white/80 hover:bg-white"
                    onClick={() => setCurrentImageIndex((currentImageIndex - 1 + product.images.length) % product.images.length)}
                  >
                    ‹
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="bg-white/80 hover:bg-white"
                    onClick={() => setCurrentImageIndex((currentImageIndex + 1) % product.images.length)}
                  >
                    ›
                  </Button>
                </div>
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                  {product.images.map((_, index) => (
                    <div
                      key={index}
                      className={cn(
                        'w-2 h-2 rounded-full transition-colors',
                        index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                      )}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <span className="text-6xl">📦</span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="container mx-auto px-4 py-6 space-y-6">
        <div className="bg-white rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h1 className="font-heading text-2xl font-bold mb-2">{product.title}</h1>
              <p className="text-3xl font-bold text-emerald">P{product.price}</p>
            </div>
            <Badge className={cn('border-none', conditionColors[product.condition])}>
              {product.condition}
            </Badge>
          </div>

          <div className="flex items-center gap-2 text-gray-600">
            <MapPin className="w-4 h-4" />
            <span>{product.location}</span>
          </div>

          {product.description && (
            <div className="pt-4 border-t">
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{product.description}</p>
            </div>
          )}
        </div>

        {/* Seller Info */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="font-semibold mb-4">Seller Information</h3>
          <div className="flex items-center gap-3">
            <Avatar className="w-12 h-12">
              <AvatarImage src={product.seller?.avatar_url} />
              <AvatarFallback className="bg-emerald/10 text-emerald">
                {product.seller?.full_name?.[0] || 'U'}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{product.seller?.full_name}</p>
              <p className="text-sm text-gray-600">Phone: {product.seller?.phone}</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {!isSeller && product.status === 'available' && (
          <div className="bg-white rounded-xl p-4 shadow-sm space-y-3">
            <Button
              className="w-full bg-emerald hover:bg-emerald/90 h-12"
              onClick={handleMessageSeller}
              disabled={loading}
            >
              Message Seller
            </Button>
            {product.allow_offers && (
              <Dialog open={offerDialogOpen} onOpenChange={setOfferDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full border-2 border-emerald text-emerald hover:bg-emerald/10 h-12"
                  >
                    Make an Offer
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Make an Offer</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label>Asking Price: P{product.price}</Label>
                      <Label htmlFor="offer">Your Offer (BWP)</Label>
                      <Input
                        id="offer"
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        value={offerAmount}
                        onChange={(e) => setOfferAmount(e.target.value)}
                        className="h-12"
                      />
                    </div>
                    <Button
                      onClick={handleMakeOffer}
                      disabled={loading}
                      className="w-full bg-emerald hover:bg-emerald/90 h-12"
                    >
                      {loading ? 'Sending...' : 'Send Offer'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        )}

        {isSeller && product.status === 'available' && (
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <Button
              variant="outline"
              className="w-full h-12"
              onClick={handleMarkAsSold}
              disabled={loading}
            >
              Mark as Sold
            </Button>
          </div>
        )}

        {product.status === 'sold' && (
          <div className="bg-gray-100 rounded-xl p-4 text-center">
            <p className="font-semibold text-gray-700">This item has been sold</p>
          </div>
        )}
      </div>
    </div>
  )
}
