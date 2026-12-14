# Estudio de embeds

Ejecuta Abrir.cmd con Node.js 22 y Windows. Deja abierta la consola mientras editas. Cierra la consola para detener el servidor local. No necesitas encender el bot, abrir puertos ni instalar paquetes.

- Guardar o Ctrl+S escribe el borrador en anuncio.json. Guarda una plantilla antes de reemplazar una versión que quieras conservar.
- El menú JSON permite copiar, descargar o importar un mensaje clásico de Discord. Las imágenes se cargan desde enlaces HTTPS públicos. El aspecto y los emojis pueden variar según el cliente y los permisos de Discord.
- En Conectar webhook, pega la URL del canal y verifica el destino. El editor recuerda un canal a la vez. La URL se protege con DPAPI para tu cuenta de Windows. Nunca la pegues en el anuncio.
- Enviar a Discord pide confirmación. Deja en blanco el ID para publicar. Para actualizar una publicación del mismo webhook, usa Historial para copiar su ID e introdúcelo antes de confirmar. La edición reemplaza el contenido, embeds y botones.
- El historial y las plantillas se guardan en %LOCALAPPDATA%\SuggestionsPublicador. El historial guarda una copia del mensaje y su enlace. Los avisos de posible duplicado requieren comprobar el canal antes de repetir.
- Para una publicación asistida, primero revisa el borrador con node publicador.cjs --check. El comando node publicador.cjs --send VERSION CANAL solo publica la versión revisada en el canal configurado. El editor nunca publica automáticamente.
- Pruebas locales sin publicaciones reales con node pruebas.cjs. Original\anuncio.json conserva el anuncio inicial. El borrador actual está en F:\EditorEmbeds\anuncio.json. Para abrir los datos pulsa Win+R, escribe %LOCALAPPDATA%\SuggestionsPublicador y pulsa Enter.




## Components V2

Abre Abrir.cmd. Selecciona Components V2 y pulsa Convertir a V2 o Desde cero. Para ver el ejemplo completo usa Plantillas > Suggestions Bot · V2. Cargarlo no publica nada.

Añade texto, contenedores de color, secciones con miniatura o enlace lateral, separadores, galerías y filas de botones. Arrastra el asa de un bloque dentro de su lista o usa las flechas. Discord admite hasta 40 componentes contando los internos y 4000 caracteres entre los bloques de texto. Usa imágenes HTTPS. Los enlaces se envían sin activar menciones.

Guardar reemplaza anuncio.json. Guarda una plantilla antes de cambiar de formato si quieres conservar ambas versiones. El botón Recuperar clásico funciona durante la sesión de conversión. Los iconos pequeños de autor y pie y la disposición en línea de campos no tienen conversión exacta.

Para actualizar un mensaje usa el mismo formato y el mismo webhook. Si quieres cambiar de clásico a V2, envía un mensaje nuevo dejando el ID vacío. Un mensaje V2 ya publicado no puede volver a clásico. No se admiten adjuntos locales, botones de roles ni programación. Las pruebas simuladas se ejecutan con node prueba-v2.cjs.
