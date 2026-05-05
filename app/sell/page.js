'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { X, Upload, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

export default function SellPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [userId, setUserId] = useState(null)
  const [images, setImages] = useState([])
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    condition: '',
    price: '',
    location: '',
    description: '',
    allow_offers: true
  })

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
      } else {
        setUserId(session.user.id)
      }
    }
    checkUser()
  }, [])

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    if (images.length + files.length > 5) {
      toast.error('Maximum 5 images allowed')
      return
    }

    setUploading(true)
    const uploadedUrls = []

    try {
      for (const file of files) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${userId}-${Date.now()}-${Math.random()}.${fileExt}`
        const filePath = `${fileName}`

        const { data, error } = await supabase.storage
          .from('product-images')
          .upload(filePath, file)

        if (error) throw error

        const { data: { publicUrl } } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath)

        uploadedUrls.push(publicUrl)
      }

      setImages([...images, ...uploadedUrls])
      toast.success(`${uploadedUrls.length} image(s) uploaded!`)
    } catch (error) {
      toast.error('Failed to upload images: ' + error.message)
    } finally {
      setUploading(false)
    }
  }

  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.title || !formData.category || !formData.condition || !formData.price || !formData.location) {
      toast.error('Please fill all required fields')
      return
    }

    if (images.length === 0) {
      toast.error('Please upload at least one image')
      return
    }

    setLoading(true)

    try {
      const { data, error } = await supabase
        .from('products')
        .insert({
          seller_id: userId,
          title: formData.title,
          description: formData.description,
          category: formData.category,
          price: parseFloat(formData.price),
          condition: formData.condition,
          location: formData.location,
          allow_offers: formData.allow_offers,
          images: images,
          status: 'available'
        })
        .select()
        .single()

      if (error) throw error

      toast.success('Product listed successfully!')
      router.push(`/product/${data.id}`)
    } catch (error) {
      toast.error(error.message || 'Failed to create listing')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white pb-20">
      {/* Header */}
      <header className="bg-white border-b border-border-gray sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Link href="/home">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="text-xl font-bold text-text-primary">List Item for Sale</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Images Upload */}
          <div className="bg-white rounded border border-border-gray p-6 shadow-sm space-y-4">
            <Label>Product Images * (Max 5)</Label>
            <div className="grid grid-cols-3 gap-3">
              {images.map((url, index) => (
                <div key={index} className="relative aspect-square rounded border border-border-gray overflow-hidden bg-gray-50">
                  <Image src={url} alt={`Product ${index + 1}`} fill className="object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded hover:bg-red-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {images.length < 5 && (
                <label className="aspect-square rounded border-2 border-dashed border-border-gray hover:border-amazon-orange flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-50">
                  <Upload className="w-8 h-8 text-gray-400" />
                  <span className="text-xs text-gray-500 mt-2">Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleImageUpload}
                    disabled={uploading}
                  />
                </label>
              )}
            </div>
            {uploading && <p className="text-sm text-text-secondary">Uploading...</p>}
            <p className="text-xs text-text-secondary">Accepts: PNG, JPEG, JPG, GIF, WebP, and all other image formats</p>
          </div>

          {/* Basic Details */}
          <div className="bg-white rounded border border-border-gray p-6 shadow-sm space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title" className="font-bold">Title *</Label>
              <Input
                id="title"
                placeholder="e.g., Calculus Textbook 3rd Edition"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                required
                className="h-10 border-border-gray"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category" className="font-bold">Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger className="h-10 border-border-gray">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Textbooks">Textbooks</SelectItem>
                    <SelectItem value="Electronics">Electronics</SelectItem>
                    <SelectItem value="Furniture">Furniture</SelectItem>
                    <SelectItem value="Services">Services</SelectItem>
                    <SelectItem value="Housing">Housing</SelectItem>
                    <SelectItem value="Snacks">Snacks</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="condition" className="font-bold">Condition *</Label>
                <Select
                  value={formData.condition}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, condition: value }))}
                >
                  <SelectTrigger className="h-10 border-border-gray">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NEW">New</SelectItem>
                    <SelectItem value="GOOD">Good</SelectItem>
                    <SelectItem value="FAIR">Fair</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price" className="font-bold">Price (BWP) *</Label>
                <Input
                  id="price"
                  type="number"
                  placeholder="0.00"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                  required
                  className="h-10 border-border-gray"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location" className="font-bold">Location *</Label>
                <Select
                  value={formData.location}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, location: value }))}
                >
                  <SelectTrigger className="h-10 border-border-gray">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Main Campus">Main Campus</SelectItem>
                    <SelectItem value="Library">Library</SelectItem>
                    <SelectItem value="Sports Complex">Sports Complex</SelectItem>
                    <SelectItem value="Student Centre">Student Centre</SelectItem>
                    <SelectItem value="Main Gate">Main Gate</SelectItem>
                    <SelectItem value="Residence">Residence</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="font-bold">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe your item..."
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={4}
                className="border-border-gray"
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded border border-border-gray">
              <div>
                <Label htmlFor="allow_offers" className="font-bold">Allow Offers</Label>
                <p className="text-xs text-text-secondary">Let buyers make price offers</p>
              </div>
              <Switch
                id="allow_offers"
                checked={formData.allow_offers}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, allow_offers: checked }))}
              />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full bg-amazon-orange hover:bg-amazon-orange-hover h-11 text-text-primary rounded font-bold"
            disabled={loading || uploading}
          >
            {loading ? 'Listing...' : 'List Item'}
          </Button>
        </form>
      </div>
    </div>
  )
}
