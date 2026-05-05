'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Card } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { PlusCircle, Edit, Trash2, Pause, Play, ExternalLink, TrendingUp, Eye, MousePointerClick } from 'lucide-react'
import Image from 'next/image'
import { X, Upload } from 'lucide-react'
import { format } from 'date-fns'

export default function MyAdsTab({ userId }) {
  const router = useRouter()
  const supabase = createClient()
  const [ads, setAds] = useState([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingAd, setEditingAd] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [formData, setFormData] = useState({
    title: '',
    target_url: '',
    end_date: ''
  })

  useEffect(() => {
    if (userId) {
      loadAds()
    }
  }, [userId])

  const loadAds = async () => {
    try {
      const { data, error } = await supabase
        .from('ads')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error
      setAds(data || [])
    } catch (error) {
      toast.error('Failed to load ads')
    }
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
    if (!validTypes.includes(file.type)) {
      toast.error('Please upload a valid image file (JPEG, PNG, GIF, WebP, SVG)')
      return
    }

    setUploading(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `ad-${userId}-${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      const { data, error } = await supabase.storage
        .from('ads')
        .upload(filePath, file)

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from('ads')
        .getPublicUrl(filePath)

      setImageUrl(publicUrl)
      toast.success('Image uploaded!')
    } catch (error) {
      toast.error('Failed to upload image: ' + error.message)
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.title.trim()) {
      toast.error('Please enter a title')
      return
    }

    if (!imageUrl && !editingAd) {
      toast.error('Please upload an image')
      return
    }

    setLoading(true)
    try {
      if (editingAd) {
        // Update existing ad
        const updateData = {
          title: formData.title,
          target_url: formData.target_url,
          end_date: formData.end_date || null
        }
        
        if (imageUrl && imageUrl !== editingAd.image_url) {
          updateData.image_url = imageUrl
        }

        const { error } = await supabase
          .from('ads')
          .update(updateData)
          .eq('id', editingAd.id)

        if (error) throw error
        toast.success('Ad updated!')
      } else {
        // Create new ad
        const { error } = await supabase
          .from('ads')
          .insert({
            user_id: userId,
            title: formData.title,
            image_url: imageUrl,
            target_url: formData.target_url,
            end_date: formData.end_date || null,
            status: 'active'
          })

        if (error) throw error
        toast.success('Ad created! It will appear on the homepage.')
      }

      setFormData({ title: '', target_url: '', end_date: '' })
      setImageUrl('')
      setEditingAd(null)
      setDialogOpen(false)
      loadAds()
    } catch (error) {
      toast.error('Failed to save ad')
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (ad) => {
    setEditingAd(ad)
    setFormData({
      title: ad.title,
      target_url: ad.target_url || '',
      end_date: ad.end_date ? format(new Date(ad.end_date), 'yyyy-MM-dd') : ''
    })
    setImageUrl(ad.image_url)
    setDialogOpen(true)
  }

  const handleToggleStatus = async (ad) => {
    try {
      const newStatus = ad.status === 'active' ? 'paused' : 'active'
      const { error } = await supabase
        .from('ads')
        .update({ status: newStatus })
        .eq('id', ad.id)

      if (error) throw error
      toast.success(`Ad ${newStatus === 'active' ? 'activated' : 'paused'}!`)
      loadAds()
    } catch (error) {
      toast.error('Failed to update ad status')
    }
  }

  const handleDelete = async (adId) => {
    if (!confirm('Delete this ad permanently?')) return

    try {
      const { error } = await supabase
        .from('ads')
        .delete()
        .eq('id', adId)

      if (error) throw error
      toast.success('Ad deleted')
      loadAds()
    } catch (error) {
      toast.error('Failed to delete ad')
    }
  }

  const getCTR = (ad) => {
    if (ad.impressions === 0) return '0%'
    return ((ad.clicks / ad.impressions) * 100).toFixed(2) + '%'
  }

  return (
    <div className="space-y-6">
      {/* Create Ad Button */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-bold text-text-primary">My Advertisements</h3>
          <p className="text-sm text-text-secondary">Create banner ads to promote your products or services</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) {
            setEditingAd(null)
            setFormData({ title: '', target_url: '', end_date: '' })
            setImageUrl('')
          }
        }}>
          <DialogTrigger asChild>
            <Button className="bg-amazon-orange hover:bg-amazon-orange-hover text-text-primary rounded font-bold">
              <PlusCircle className="w-4 h-4 mr-2" />
              Create Ad
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingAd ? 'Edit' : 'Create'} Advertisement</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              {/* Image Upload */}
              <div className="space-y-2">
                <Label className="font-bold">Ad Image * (JPEG, PNG, GIF, WebP, SVG)</Label>
                {imageUrl ? (
                  <div className="relative w-full aspect-[3/1] rounded border border-border-gray overflow-hidden bg-gray-50">
                    <Image src={imageUrl} alt="Ad preview" fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded hover:bg-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="w-full aspect-[3/1] rounded border-2 border-dashed border-border-gray hover:border-amazon-orange flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-50">
                    <Upload className="w-8 h-8 text-gray-400" />
                    <span className="text-sm text-gray-500 mt-2">Upload Ad Image</span>
                    <span className="text-xs text-text-secondary mt-1">Recommended: 1200x400px</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={handleImageUpload}
                      disabled={uploading}
                    />
                  </label>
                )}
                {uploading && <p className="text-sm text-text-secondary">Uploading...</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="title" className="font-bold">Ad Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Premium Tutoring Services"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  required
                  className="h-10 border-border-gray"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="target_url" className="font-bold">Target URL (Optional)</Label>
                <Input
                  id="target_url"
                  type="url"
                  placeholder="https://example.com or /product/123"
                  value={formData.target_url}
                  onChange={(e) => setFormData(prev => ({ ...prev, target_url: e.target.value }))}
                  className="h-10 border-border-gray"
                />
                <p className="text-xs text-text-secondary">Where users go when they click your ad</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="end_date" className="font-bold">End Date (Optional)</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                  className="h-10 border-border-gray"
                  min={new Date().toISOString().split('T')[0]}
                />
                <p className="text-xs text-text-secondary">Ad will automatically expire after this date</p>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                <p className="text-sm text-text-primary">
                  📢 <strong>Note:</strong> Your ad will appear between product listings on the homepage and be reviewed within 24 hours.
                </p>
              </div>

              <Button
                type="submit"
                className="w-full bg-amazon-orange hover:bg-amazon-orange-hover h-11 text-text-primary rounded font-bold"
                disabled={loading || uploading}
              >
                {loading ? (editingAd ? 'Updating...' : 'Creating...') : (editingAd ? 'Update Ad' : 'Create Ad')}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Ads List */}
      {ads.length > 0 ? (
        <div className="grid gap-4">
          {ads.map((ad) => (
            <Card key={ad.id} className="p-4 border border-border-gray shadow-sm">
              <div className="flex gap-4">
                {/* Thumbnail */}
                <div className="w-32 h-24 flex-shrink-0 relative rounded border border-border-gray overflow-hidden bg-gray-50">
                  <Image src={ad.image_url} alt={ad.title} fill className="object-cover" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-text-primary truncate">{ad.title}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
                          ad.status === 'active' ? 'bg-green-100 text-green-700' :
                          ad.status === 'paused' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {ad.status.toUpperCase()}
                        </span>
                        <span className="text-xs text-text-secondary">
                          Created {format(new Date(ad.created_at), 'MMM d, yyyy')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-sm text-text-secondary mb-3">
                    <div className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      <span className="font-bold">{ad.impressions}</span> views
                    </div>
                    <div className="flex items-center gap-1">
                      <MousePointerClick className="w-4 h-4" />
                      <span className="font-bold">{ad.clicks}</span> clicks
                    </div>
                    <div className="flex items-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      <span className="font-bold">{getCTR(ad)}</span> CTR
                    </div>
                  </div>

                  {ad.target_url && (
                    <a 
                      href={ad.target_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-amazon-orange hover:underline mb-3"
                    >
                      <ExternalLink className="w-3 h-3" />
                      {ad.target_url}
                    </a>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-border-gray text-text-primary hover:bg-gray-50 rounded"
                      onClick={() => handleEdit(ad)}
                    >
                      <Edit className="w-3 h-3 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-border-gray text-text-primary hover:bg-gray-50 rounded"
                      onClick={() => handleToggleStatus(ad)}
                    >
                      {ad.status === 'active' ? (
                        <><Pause className="w-3 h-3 mr-1" />Pause</>
                      ) : (
                        <><Play className="w-3 h-3 mr-1" />Activate</>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-300 text-red-600 hover:bg-red-50 rounded"
                      onClick={() => handleDelete(ad.id)}
                    >
                      <Trash2 className="w-3 h-3 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-8 text-center border border-border-gray shadow-sm">
          <p className="text-text-secondary mb-4">You haven't created any ads yet</p>
          <Button 
            className="bg-amazon-orange hover:bg-amazon-orange-hover text-text-primary rounded font-bold"
            onClick={() => setDialogOpen(true)}
          >
            Create Your First Ad
          </Button>
        </Card>
      )}
    </div>
  )
}
