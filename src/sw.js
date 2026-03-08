self.addEventListener('fetch', (fetchEvent) => {

  // Interceptar CSS
  if (fetchEvent.request.url.includes('css/styles.css')) {
    const respuesta = new Response(
      `body {
        background-color: red;
        color: pink;
      }`,
      { headers: { 'Content-Type': 'text/css' } }
    );
    fetchEvent.respondWith(respuesta);
    return;
  }

  // fetch para Interceptar la imagen main.jpg y devolver main-patas-arriba.jpg 
  if (fetchEvent.request.url.includes('img/main.jpg')) {
    
    const urlPatasArriba = fetchEvent.request.url.replace(
      'img/main.jpg',
      'img/main-patas-arriba.jpg'
    );
    fetchEvent.respondWith(
      fetch(urlPatasArriba).catch(() => {
        // Si la imagen de reemplazo falla, devolvemos la original
        return fetch(fetchEvent.request);
      })
    );
    return;
  }

  // fetch para inyectar nuevo estilo de fuente y tamaño 
  fetchEvent.respondWith(
    (async () => {
      try {
  
        const url = fetchEvent.request.url;
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
          return fetch(fetchEvent.request);
        }

        const respuesta = await fetch(fetchEvent.request);

        const contentType = respuesta.headers.get('Content-Type') || '';

        if (contentType.includes('text/html')) {
          // Leemos el HTML original
          const htmlOriginal = await respuesta.text();

          // cambiamos la fuente y tamaño de texto
          const estiloInyectado = `
<style>
  body, h1, h2, h3, p, span, a {
    font-family: 'Georgia', serif !important;
    font-size: 20px !important;
  }
  h1 { font-size: 2.2rem !important; }
  h3 { font-size: 1.5rem !important; }
</style>`;

          // Insertamos el estilo justo antes del </head>
          const htmlModificado = htmlOriginal.replace(
            '</head>',
            estiloInyectado + '\n</head>'
          );

          return new Response(htmlModificado, {
            status: respuesta.status,
            statusText: respuesta.statusText,
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
          });
        }

        return respuesta;

      } catch (error) {
        // Manejo de errores y excepciones 
        console.error('[SW] Error al interceptar fetch:', fetchEvent.request.url, error);

        // Si es una navegación (página HTML), intentamos mostrar la página de error
        if (fetchEvent.request.mode === 'navigate') {
          const paginaError = await caches.match('./pages/no-encontrado.html');
          // Si la página de error está en caché la devolvemos, si no una respuesta básica
          return paginaError || new Response(
            '<h1>Sin conexión</h1><p>No se pudo cargar la página.</p>',
            { status: 503, headers: { 'Content-Type': 'text/html' } }
          );
        }

        // Para otros recursos fallidos devolvemos una respuesta vacía controlada
        return new Response('', { status: 503, statusText: 'Servicio no disponible' });
      }
    })()
  );
});
