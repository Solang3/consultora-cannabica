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
| Precios, planes, servicios, WhatsApp, Instagram | `lib/contenido.ts` |
| Escena 3D: momentos, cámara, luces | `lib/sala.js` |
| Colores y tamaños | `app/globals.css` |
| Título y descripción para buscadores | `app/layout.tsx` |

## Publicarlo en Vercel

En Vercel, **Add New > Project**, importá este repositorio y tocá **Deploy**. No hace falta configurar nada.
Con dominio propio, cargá `NEXT_PUBLIC_SITE_URL` (ver `.env.example`).

## Antes de salir

- Completar los datos entre corchetes y `whatsapp` en `lib/contenido.ts`. Sin número, el formulario avisa que falta.
- Con "reducir movimiento" activado, o sin WebGL, el sitio muestra una versión quieta.

La tipografía es [Archivo](https://github.com/Omnibus-Type/Archivo), con licencia SIL Open Font License 1.1.
