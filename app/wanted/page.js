'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ArrowLeft, PlusCircle, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import BottomNav from '@/components/BottomNav'
import { formatDistanceToNow } from 'date-fns'
import { cn } from '@/lib/utils'

export default function WantedBoardPage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [userId, setUserId] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: ''
  })

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
      } else {
        setUserId(session.user.id)
        loadPosts()
      }
    }
    checkUser()
  }, [])

  const loadPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('wanted_posts')
        .select(`
          *,
          user:profiles!wanted_posts_user_id_fkey(id, full_name, avatar_url)
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      setPosts(data || [])
    } catch (error) {
      toast.error('Failed to load posts')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.title.trim()) {
      toast.error('Please enter a title')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase
        .from('wanted_posts')
        .insert({
          user_id: userId,
          title: formData.title,
          description: formData.description
        })

      if (error) throw error

      toast.success('Post created!')
      setFormData({ title: '', description: '' })
      setDialogOpen(false)
      loadPosts()
    } catch (error) {
      toast.error('Failed to create post')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (postId) => {
    if (!confirm('Delete this post?')) return

    try {
      const { error } = await supabase
        .from('wanted_posts')
        .delete()
        .eq('id', postId)

      if (error) throw error

      toast.success('Post deleted')
      loadPosts()
    } catch (error) {
      toast.error('Failed to delete post')
    }
  }

  const rotations = ['-rotate-1', 'rotate-1', '-rotate-2', 'rotate-2', 'rotate-0']

  return (
    <div className="min-h-screen bg-cream pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/home">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <h1 className="font-heading text-xl font-bold text-emerald">Wanted Board</h1>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="bg-muted-orange hover:bg-muted-orange/90">
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Post
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Post a Wanted Item</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">What are you looking for? *</Label>
                    <Input
                      id="title"
                      placeholder="e.g., Microeconomics Textbook"
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                      required
                      className="h-12"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Textarea
                      id="description"
                      placeholder="Add more details..."
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      rows={3}
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-emerald hover:bg-emerald/90 h-12"
                    disabled={loading}
                  >
                    {loading ? 'Posting...' : 'Post to Board'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* Info Banner */}
      <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-3">
        <p className="text-sm text-gray-700 text-center">
          📌 Post items you're looking for. Other students can reach out to you!
        </p>
      </div>

      {/* Posts Grid */}
      <div className="container mx-auto px-4 py-6">
        {posts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {posts.map((post, index) => (
              <div
                key={post.id}
                className={cn(
                  'bg-yellow-100 rounded-lg p-4 shadow-md hover:shadow-lg transition-all relative',
                  'border-2 border-yellow-300',
                  rotations[index % rotations.length]
                )}
                style={{
                  transform: `rotate(${(index % 5 - 2) * 1}deg)`,
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-heading font-bold text-lg text-gray-900 leading-tight">
                      {post.title}
                    </h3>
                    {post.user_id === userId && (
                      <button
                        onClick={() => handleDelete(post.id)}
                        className="flex-shrink-0 text-red-500 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  
                  {post.description && (
                    <p className="text-sm text-gray-700 line-clamp-3">
                      {post.description}
                    </p>
                  )}

                  <div className="pt-2 border-t border-yellow-400/50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={post.user?.avatar_url} />
                        <AvatarFallback className="bg-yellow-200 text-yellow-800 text-xs">
                          {post.user?.full_name?.[0] || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs font-medium text-gray-700">
                        {post.user?.full_name}
                      </span>
                    </div>
                    <span className="text-xs text-gray-600">
                      {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>

                {/* Pin Icon */}
                <div className="absolute -top-2 -right-2 bg-red-500 w-6 h-6 rounded-full flex items-center justify-center shadow-md">
                  <span className="text-white text-xs">📌</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-xl">
            <p className="text-gray-500 mb-4">No posts yet</p>
            <p className="text-sm text-gray-400 mb-4">Be the first to post what you're looking for!</p>
            <Button 
              className="bg-muted-orange hover:bg-muted-orange/90"
              onClick={() => setDialogOpen(true)}
            >
              Create First Post
            </Button>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  )
}
