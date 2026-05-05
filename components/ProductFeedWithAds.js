'use client'

import ProductCard from '@/components/ProductCard'
import AdCard from '@/components/AdCard'

export default function ProductFeedWithAds({ products, ads, userId }) {
  // Interleave ads between products (every 6 products, show 1 ad)
  const feedItems = []
  let adIndex = 0
  
  for (let i = 0; i < products.length; i++) {
    feedItems.push({ type: 'product', data: products[i], key: `product-${products[i].id}` })
    
    // Insert ad after every 6 products
    if ((i + 1) % 6 === 0 && adIndex < ads.length) {
      feedItems.push({ type: 'ad', data: ads[adIndex], key: `ad-${ads[adIndex].id}` })
      adIndex++
    }
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {feedItems.map((item) => {
        if (item.type === 'product') {
          return <ProductCard key={item.key} product={item.data} userId={userId} />
        } else {
          // Ad spans 2 columns on mobile, full width on larger screens
          return (
            <div key={item.key} className="col-span-2 md:col-span-3 lg:col-span-4">
              <AdCard ad={item.data} />
            </div>
          )
        }
      })}
    </div>
  )
}
