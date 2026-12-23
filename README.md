# 12/12

Sitio de 12/12 (Doce Doce): armado de salas y planificación de cultivo. Next.js, TypeScript y Three.js.

Al bajar por la página, la sala se dibuja como plano, se arma, crecen las plantas, pasa el escáner del laboratorio y se apaga la luz.

## Correrlo

```bash
npm install
npm run dev
```

## Qué tocar

| Qué | Dónde |
| --- | --- |
| Precios, planes, servicios, mail de contacto, Instagram | `lib/contenido.ts` |
| Escena 3D: momentos, cámara, luces | `lib/sala.js` |
| Colores y tamaños | `app/globals.css` |
| Título y descripción para buscadores | `app/layout.tsx` |

## Publicarlo en Vercel

En Vercel, **Add New > Project**, importá este repositorio y tocá **Deploy**. No hace falta configurar nada.
Con dominio propio, cargá `NEXT_PUBLIC_SITE_URL` (ver `.env.example`).

## Antes de salir

- El formulario de contacto abre el correo hacia `contacto.email` de `lib/contenido.ts`. Sin mail, no se muestra.
- Con "reducir movimiento" activado, o sin WebGL, el sitio muestra una versión quieta.

La tipografía es [Archivo](https://github.com/Omnibus-Type/Archivo), con licencia SIL Open Font License 1.1.

## La Red (pool de profesionales)

Páginas en `/red`: directorio de profesionales, perfiles con reputación, proyectos publicados por clientes, postulaciones y reseñas. Usa Supabase (proyecto `doce-doce-red`) para cuentas y datos.

- Variables: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (ver `.env.example`). Sin ellas, la red avisa que no está conectada y el resto del sitio anda igual.
- Base de datos y reglas: `supabase/migrations/`. Las reglas (quién ve y edita qué, reseñas a ciegas, solo reseña quien contrató) viven en la base, no en el código.
- Para verificar un perfil: en Supabase, tabla `perfiles`, poner `verificado` en `true`.
- Para sumar un admin: agregar su id de usuario a la tabla `admins`.
