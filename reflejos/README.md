# ⚡ Reflejos Caóticos

Juego multijugador en tiempo real para móvil. 3 jugadores, 3 rondas, 1 ganador.

## Cómo desplegarlo gratis en Railway

1. Ve a https://railway.app y crea una cuenta gratuita
2. Haz clic en "New Project" → "Deploy from GitHub repo"
   - O usa "Deploy from template" → sube esta carpeta
3. Railway detecta automáticamente Node.js y ejecuta `npm start`
4. Te da una URL pública tipo: `https://reflejos-caoticos.up.railway.app`
5. ¡Comparte esa URL con tus amigos!

## Alternativa: Render.com

1. Ve a https://render.com → New → Web Service
2. Conecta tu repositorio de GitHub con estos archivos
3. Build command: `npm install`
4. Start command: `node server.js`
5. Plan gratuito disponible

## Correrlo localmente (para probar)

```bash
npm install
node server.js
# Abre http://localhost:3000
```

## Minijuegos incluidos

- 👆 TAP RÁPIDO — toca 20 veces lo antes posible
- 🎨 ELIGE EL COLOR — selecciona el color correcto (-20 pts si fallas)
- ⌨️ ESCRIBE RÁPIDO — escribe una palabra exacta contra el reloj  
- 📳 AGITA — agita el móvil (o toca el botón si no tiene sensor)
- 🧠 MEMORIA — memoriza y repite una secuencia de emojis

Cada partida elige 3 minijuegos aleatorios de los 5.
