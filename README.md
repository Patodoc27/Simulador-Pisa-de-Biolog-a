# Simulador PISA de Biología — versión 3

## Publicación en Render
1. Sube **el contenido completo de esta carpeta** a GitHub. Deben verse `package.json`, `server.js`, `render.yaml` y la carpeta `public`.
2. En Render selecciona **New > Blueprint** y conecta el repositorio.
3. Render detectará `render.yaml`.
4. Cuando solicite `OPENAI_API_KEY`, pega la clave de la docente. Los estudiantes nunca la verán ni deberán configurarla.
5. Finaliza el despliegue y comparte la URL pública.

## Archivos imprescindibles
- `public/index.html`
- `public/styles.css`
- `public/app.js`
- `server.js`
- `package.json`
- `render.yaml`

## Funcionamiento sin IA
Si la API no está disponible, el simulador aplica una corrección local claramente identificada. Las preguntas de opción múltiple siempre se corrigen localmente.
