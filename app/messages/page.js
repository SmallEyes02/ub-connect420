'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ArrowLeft, Send } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import BottomNav from '@/components/BottomNav'
import { formatDistanceToNow } from 'date-fns'

export default function MessagesPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const conversationId = searchParams.get('conversation')
  const supabase = createClient()
  
  const [userId, setUserId] = useState(null)
  const [conversations, setConversations] = useState([])
  const [selectedConvo, setSelectedConvo] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
      } else {
        setUserId(session.user.id)
        loadConversations(session.user.id)
      }
    }
    checkUser()
  }, [])

  useEffect(() => {
    if (conversationId && userId) {
      loadConversation(conversationId)
    }
  }, [conversationId, userId])

  useEffect(() => {
    if (selectedConvo) {
      loadMessages(selectedConvo.id)
      subscribeToMessages(selectedConvo.id)
    }
  }, [selectedConvo])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const loadConversations = async (uid) => {
    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        product:products(id, title, images, price),
        buyer:profiles!conversations_buyer_id_fkey(id, full_name, avatar_url),
        seller:profiles!conversations_seller_id_fkey(id, full_name, avatar_url)
      `)
      .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
      .order('last_message_at', { ascending: false })

    if (!error && data) {
      setConversations(data)
    }
  }

  const loadConversation = async (convoId) => {
    const { data } = await supabase
      .from('conversations')
      .select(`
        *,
        product:products(id, title, images, price, seller_id),
        buyer:profiles!conversations_buyer_id_fkey(id, full_name, avatar_url),
        seller:profiles!conversations_seller_id_fkey(id, full_name, avatar_url)
      `)
      .eq('id', convoId)
      .single()

    if (data) {
      setSelectedConvo(data)
    }
  }

  const loadMessages = async (convoId) => {
    const { data } = await supabase
      .from('messages')
      .select(`
        *,
        sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url)
      `)
      .eq('conversation_id', convoId)
      .order('created_at', { ascending: true })

    if (data) {
      setMessages(data)
    }
  }

  const subscribeToMessages = (convoId) => {
    const channel = supabase
      .channel(`messages:${convoId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${convoId}`
        },
        async (payload) => {
          // Fetch full message with sender info
          const { data } = await supabase
            .from('messages')
            .select(`
              *,
              sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url)
            `)
            .eq('id', payload.new.id)
            .single()

          if (data) {
            setMessages(prev => [...prev, data])
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || !selectedConvo) return

    setLoading(true)
    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: selectedConvo.id,
          sender_id: userId,
          content: newMessage,
          type: 'text'
        })

      if (error) throw error

      // Update conversation last_message_at
      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', selectedConvo.id)

      setNewMessage('')
    } catch (error) {
      toast.error('Failed to send message')
    } finally {
      setLoading(false)
    }
  }

  const handleAcceptOffer = async (offerId, offeredPrice) => {
    if (!confirm(`Accept offer of P${offeredPrice}?`)) return

    setLoading(true)
    try {
      // Update offer status
      await supabase
        .from('offers')
        .update({ status: 'accepted' })
        .eq('id', offerId)

      // Mark product as sold
      await supabase
        .from('products')
        .update({ status: 'sold', price: offeredPrice })
        .eq('id', selectedConvo.product.id)

      toast.success('Offer accepted! Item marked as sold.')
      router.refresh()
    } catch (error) {
      toast.error('Failed to accept offer')
    } finally {
      setLoading(false)
    }
  }

  const otherUser = selectedConvo
    ? userId === selectedConvo.buyer_id
      ? selectedConvo.seller
      : selectedConvo.buyer
    : null

  if (!userId) {
    return <div className="min-h-screen bg-cream flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-cream pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            {selectedConvo ? (
              <>
                <Button variant="ghost" size="icon" onClick={() => setSelectedConvo(null)}>
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <Avatar className="w-8 h-8">
                  <AvatarImage src={otherUser?.avatar_url} />
                  <AvatarFallback>{otherUser?.full_name?.[0] || 'U'}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium text-sm">{otherUser?.full_name}</p>
                  <p className="text-xs text-gray-600">{selectedConvo.product?.title}</p>
                </div>
              </>
            ) : (
              <>
                <Link href="/home">
                  <Button variant="ghost" size="icon">
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                </Link>
                <h1 className="font-heading text-xl font-bold text-emerald">Messages</h1>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto">
        {!selectedConvo ? (
          // Conversations List
          <div className="py-2">
            {conversations.length > 0 ? (
              conversations.map((convo) => {
                const other = userId === convo.buyer_id ? convo.seller : convo.buyer
                return (
                  <div
                    key={convo.id}
                    onClick={() => {
                      setSelectedConvo(convo)
                      router.push(`/messages?conversation=${convo.id}`)
                    }}
                    className="bg-white border-b border-gray-100 p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="flex gap-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={other?.avatar_url} />
                        <AvatarFallback>{other?.full_name?.[0] || 'U'}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium text-sm truncate">{other?.full_name}</p>
                          <span className="text-xs text-gray-500 flex-shrink-0">
                            {formatDistanceToNow(new Date(convo.last_message_at), { addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 truncate">{convo.product?.title}</p>
                        <p className="text-sm text-gray-500 truncate mt-1">P{convo.product?.price}</p>
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-12 bg-white rounded-xl mt-4 mx-4">
                <p className="text-gray-500">No messages yet</p>
              </div>
            )}
          </div>
        ) : (
          // Chat View
          <div className="h-[calc(100vh-140px)] flex flex-col">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {messages.map((msg) => {
                const isMe = msg.sender_id === userId
                const isSeller = userId === selectedConvo.product.seller_id
                
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] ${isMe ? 'order-2' : 'order-1'}`}>
                      {msg.type === 'offer' ? (
                        <div className="bg-dusty-gold/20 border border-dusty-gold rounded-xl p-3 space-y-2">
                          <p className="text-sm font-medium">Offer: P{msg.offer_amount}</p>
                          <p className="text-sm">{msg.content}</p>
                          {isSeller && !isMe && (
                            <Button
                              size="sm"
                              className="w-full bg-emerald hover:bg-emerald/90"
                              onClick={async () => {
                                // Find the offer
                                const { data: offer } = await supabase
                                  .from('offers')
                                  .select('id')
                                  .eq('conversation_id', selectedConvo.id)
                                  .eq('offered_price', msg.offer_amount)
                                  .eq('status', 'pending')
                                  .single()
                                
                                if (offer) {
                                  handleAcceptOffer(offer.id, msg.offer_amount)
                                }
                              }}
                              disabled={loading}
                            >
                              Accept Offer
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div
                          className={`rounded-2xl px-4 py-2 ${
                            isMe
                              ? 'bg-emerald text-white'
                              : 'bg-white border border-gray-200'
                          }`}
                        >
                          <p className="text-sm">{msg.content}</p>
                        </div>
                      )}
                      <p className="text-xs text-gray-500 mt-1 px-2">
                        {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={sendMessage} className="bg-white border-t border-gray-200 p-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="flex-1 h-10"
                />
                <Button
                  type="submit"
                  size="icon"
                  className="bg-emerald hover:bg-emerald/90 flex-shrink-0"
                  disabled={loading || !newMessage.trim()}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  )
}
