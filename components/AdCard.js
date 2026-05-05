'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { ExternalLink } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function AdCard({ ad }) {
  const supabase = createClient()

  useEffect(() => {
    // Track impression when ad is displayed
    trackImpression()
  }, [])

  const trackImpression = async () => {
    try {
      const { error } = await supabase.rpc('increment_ad_impressions', {
        ad_id: ad.id
      })
      if (error) console.error('Failed to track impression:', error)
    } catch (error) {
      console.error('Failed to track impression:', error)
    }
  }

  const handleClick = async (e) => {
    try {
      const { error } = await supabase.rpc('increment_ad_clicks', {
        ad_id: ad.id
      })
      if (error) console.error('Failed to track click:', error)
    } catch (error) {
      console.error('Failed to track click:', error)
    }

    if (!ad.target_url) {
      e.preventDefault()
    }
  }

  const AdContent = () => (
    <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded border-2 border-dashed border-amazon-orange overflow-hidden shadow-sm hover:shadow-md transition-all group">
      {/* Sponsored label */}
      <div className="bg-amazon-orange px-3 py-1">
        <span className="text-xs font-bold text-text-primary">SPONSORED</span>
      </div>

      {/* Ad Image */}
      <div className="relative aspect-[3/1] bg-white">
        <Image
          src={ad.image_url}
          alt={ad.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      {/* Ad Title */}
      <div className="p-3 bg-white border-t border-border-gray">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-text-primary text-sm line-clamp-1 flex-1">{ad.title}</h3>
          {ad.target_url && (
            <Badge variant="outline" className="border-amazon-orange text-amazon-orange text-xs flex-shrink-0">
              <ExternalLink className="w-3 h-3 mr-1" />
              View
            </Badge>
          )}
        </div>
      </div>
    </div>
  )

  if (ad.target_url) {
    return (
      <Link 
        href={ad.target_url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className="block"
      >
        <AdContent />
      </Link>
    )
  }

  return (
    <div onClick={handleClick} className="cursor-default">
      <AdContent />
    </div>
  )
}
