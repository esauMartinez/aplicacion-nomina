// En el teléfono "localhost" es el propio teléfono: usa la IP de tu PC (ver .env.example)
const API_URL = process.env.EXPO_PUBLIC_API_URL;

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  {
    token,
    body,
    method,
  }: { token?: string | null; body?: unknown; method?: 'POST' | 'PUT' | 'DELETE' } = {},
): Promise<T> {
  const multipart = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: method ?? (body ? 'POST' : 'GET'),
      headers: {
        // Con FormData (selfie) el Content-Type multipart lo pone fetch
        ...(!multipart && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: multipart ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    // El detalle (red, cuerpo inválido…) solo se ve en la consola de desarrollo
    console.warn(`fetch ${path} falló`, e);
    throw new ApiError('No se pudo conectar con el servidor');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // NestJS responde { message: string | string[] }
    const message = data?.message;
    throw new ApiError(
      Array.isArray(message) ? message.join(', ') : message || 'Ocurrió un error inesperado',
      res.status,
    );
  }
  return data as T;
}
