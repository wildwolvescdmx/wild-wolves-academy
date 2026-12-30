import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderCallbackErrorResponse(title: string, detail: string, status = 400): NextResponse {
  const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Error de autenticación — Wild Wolves</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: #0B0F19;
        color: #FFFFFF;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .card {
        width: 100%;
        max-width: 460px;
        background: #111827;
        border: 1px solid rgba(230, 0, 126, 0.55);
        border-radius: 20px;
        padding: 28px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
      }
      .badge {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(230, 0, 126, 0.2);
        border: 1px solid rgba(230, 0, 126, 0.5);
        color: #f9a8d4;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      h1 {
        margin: 14px 0 8px;
        font-size: 20px;
        font-weight: 900;
      }
      p {
        margin: 0 0 16px;
        font-size: 14px;
        line-height: 1.5;
        color: #cbd5e1;
      }
      pre {
        margin: 0 0 20px;
        padding: 12px;
        border-radius: 12px;
        background: #0B0F19;
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #fda4af;
        font-size: 12px;
        white-space: pre-wrap;
        word-break: break-word;
      }
      a.btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        box-sizing: border-box;
        padding: 12px 18px;
        border-radius: 12px;
        background: #00D8FF;
        color: #0B0F19;
        font-size: 14px;
        font-weight: 900;
        text-decoration: none;
      }
    </style>
  </head>
  <body>
    <main class="card">
      <span class="badge">Wild Wolves · OAuth Callback</span>
      <h1>${escapeHtml(title)}</h1>
      <p>No se pudo completar el intercambio de sesión con Google / Supabase Auth.</p>
      <pre>${escapeHtml(detail)}</pre>
      <a class="btn" href="/gestion">Volver al inicio de sesión</a>
    </main>
  </body>
</html>`;

  return new NextResponse(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const oauthError = requestUrl.searchParams.get('error');
  const oauthErrorDesc = requestUrl.searchParams.get('error_description');
  const nextParam = requestUrl.searchParams.get('next');
  const safeNext =
    nextParam && nextParam.startsWith('/gestion') && !nextParam.startsWith('//')
      ? nextParam
      : '/gestion';

  if (oauthError || oauthErrorDesc) {
    return renderCallbackErrorResponse(
      'Google / Supabase devolvió un error de acceso',
      oauthErrorDesc || oauthError || 'Error OAuth desconocido',
      400
    );
  }

  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const supabaseKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  if (!supabaseUrl || !supabaseKey) {
    return renderCallbackErrorResponse(
      'Falta configuración de Supabase en el servidor',
      'Verifica NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local o Vercel.',
      500
    );
  }

  if (!code) {
    return renderCallbackErrorResponse(
      'Código de autorización faltante',
      'La URL de retorno /gestion/auth/callback no recibió el parámetro ?code= de Google/Supabase. Verifica que la URL de redirección autorizada en Supabase sea exactamente <origen>/gestion/auth/callback.',
      400
    );
  }

  const cookieStore = cookies();
  const cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }> = [];

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(items: Array<{ name: string; value: string; options: CookieOptions }>) {
        items.forEach(({ name, value, options }) => {
          cookiesToSet.push({ name, value, options });
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Next.js Route Handlers copy cookies onto NextResponse.redirect explicitly below
          }
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return renderCallbackErrorResponse(
      'Error al intercambiar el código de sesión (PKCE)',
      `${error.message}${error.status ? ` (HTTP ${error.status})` : ''}`,
      400
    );
  }

  const forwardedHost = request.headers.get('x-forwarded-host');
  const isLocalEnv = process.env.NODE_ENV === 'development';
  const baseUrl =
    !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : requestUrl.origin;

  const response = NextResponse.redirect(new URL(safeNext, baseUrl));
  cookiesToSet.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, {
      ...options,
      path: options.path ?? '/',
      sameSite: options.sameSite ?? 'lax',
    });
  });

  return response;
}
