'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Camera } from 'lucide-react'

export default function CompleteProfilePage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [formData, setFormData] = useState({
    full_name: '',
    course: '',
    year_of_study: '',
    phone: '',
    location: '',
    avatar_url: ''
  })
  const [userId, setUserId] = useState(null)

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

  const validatePhone = (phone) => {
    // Must be exactly 7 digits, starting with 7
    const phoneRegex = /^7\d{6}$/
    return phoneRegex.test(phone)
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !userId) return

    setUploading(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}-${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      const { data, error } = await supabase.storage
        .from('avatars')
        .upload(filePath, file)

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      setFormData(prev => ({ ...prev, avatar_url: publicUrl }))
      toast.success('Avatar uploaded!')
    } catch (error) {
      toast.error('Failed to upload avatar: ' + error.message)
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validatePhone(formData.phone)) {
      toast.error('Phone number must be exactly 7 digits starting with 7 (e.g., 71234567)')
      return
    }

    if (!formData.full_name || !formData.course || !formData.year_of_study || !formData.phone) {
      toast.error('Please fill all required fields')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          course: formData.course,
          year_of_study: parseInt(formData.year_of_study),
          phone: formData.phone,
          location: formData.location,
          avatar_url: formData.avatar_url
        })
        .eq('id', userId)

      if (error) throw error

      toast.success('Profile completed!')
      window.location.href = '/home'
    } catch (error) {
      toast.error(error.message || 'Failed to update profile')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-text-primary">
            Complete Your Profile
          </h1>
          <p className="text-text-secondary">Tell us a bit about yourself</p>
        </div>

        <div className="bg-white rounded border border-border-gray p-6 shadow-sm space-y-6">
          {/* Avatar Upload */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <Avatar className="w-24 h-24 border-2 border-border-gray">
                <AvatarImage src={formData.avatar_url} />
                <AvatarFallback className="bg-badge-bg text-text-primary text-2xl">
                  {formData.full_name?.[0] || 'U'}
                </AvatarFallback>
              </Avatar>
              <label 
                htmlFor="avatar-upload" 
                className="absolute bottom-0 right-0 bg-amazon-orange text-text-primary p-2 rounded-full cursor-pointer hover:bg-amazon-orange-hover transition-colors shadow-md"
              >
                <Camera className="w-4 h-4" />
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                  disabled={uploading}
                />
              </label>
            </div>
            {uploading && <p className="text-sm text-text-secondary">Uploading...</p>}
            <p className="text-xs text-text-secondary text-center">All image formats supported</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="full_name" className="font-bold">Full Name *</Label>
              <Input
                id="full_name"
                type="text"
                placeholder="John Doe"
                value={formData.full_name}
                onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                required
                className="h-10 border-border-gray"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="course" className="font-bold">Course *</Label>
              <Input
                id="course"
                type="text"
                placeholder="Computer Science"
                value={formData.course}
                onChange={(e) => setFormData(prev => ({ ...prev, course: e.target.value }))}
                required
                className="h-10 border-border-gray"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="year_of_study" className="font-bold">Year of Study *</Label>
              <Select 
                value={formData.year_of_study} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, year_of_study: value }))}
              >
                <SelectTrigger className="h-10 border-border-gray">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Year 1</SelectItem>
                  <SelectItem value="2">Year 2</SelectItem>
                  <SelectItem value="3">Year 3</SelectItem>
                  <SelectItem value="4">Year 4</SelectItem>
                  <SelectItem value="5">Year 5+</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="font-bold">Phone Number *</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="71234567"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                required
                className="h-10 border-border-gray"
                maxLength={7}
              />
              <p className="text-xs text-text-secondary">7 digits starting with 7</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location" className="font-bold">Campus Location (Optional)</Label>
              <Select 
                value={formData.location} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, location: value }))}
              >
                <SelectTrigger className="h-10 border-border-gray">
                  <SelectValue placeholder="Select location" />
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

            <Button 
              type="submit" 
              className="w-full bg-amazon-orange hover:bg-amazon-orange-hover h-11 text-text-primary rounded font-bold"
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Complete Profile'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
