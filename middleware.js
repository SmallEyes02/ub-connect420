import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function middleware(request) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name) {
          return request.cookies.get(name)?.value
        },
        set(name, value, options) {
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({ name, value, ...options })
        },
        remove(name, options) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  const { data: { session } } = await supabase.auth.getSession()
  
  // Public paths that don't require auth
  const publicPaths = ['/login', '/signup', '/splash']
  const isPublicPath = publicPaths.some(path => request.nextUrl.pathname.startsWith(path))
  
  // If no session and trying to access protected route, redirect to splash/login
  if (!session && !isPublicPath && request.nextUrl.pathname !== '/') {
    return NextResponse.redirect(new URL('/splash', request.url))
  }
  
  // If has session, check if profile is complete
  if (session && !isPublicPath && request.nextUrl.pathname !== '/complete-profile') {
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, course, year_of_study, phone')
      .eq('id', session.user.id)
      .single()
    
    // If profile incomplete, redirect to complete-profile
    if (profile && (!profile.full_name || !profile.course || !profile.year_of_study || !profile.phone)) {
      return NextResponse.redirect(new URL('/complete-profile', request.url))
    }
  }
  
  // If logged in and trying to access auth pages, redirect to home
  if (session && isPublicPath) {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
