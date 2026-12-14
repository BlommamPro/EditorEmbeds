# Estudio de Embeds

Editor visual para crear, previsualizar y publicar mensajes de Discord desde tu PC. Funciona en el navegador y se conecta al canal mediante un **webhook**. Puedes preparar anuncios sin escribir JSON, sin contratar hosting y sin tener un bot encendido.

**Para probarlo sin publicar nada**, abre el editor y selecciona **Plantillas → Suggestions Bot · V2**. Cambia el título, mueve un bloque y comprueba el resultado en la vista móvil.

## Cómo abrirlo

Necesitas Windows, [Node.js 22](https://nodejs.org/) y un navegador. No hace falta ejecutar `npm install`.

1. Si aún no tienes el proyecto, descarga el ZIP desde **Code → Download ZIP** en GitHub y extráelo.
2. Abre la carpeta y haz doble clic en **[Abrir.cmd](Abrir.cmd)**. El editor se abrirá en tu navegador.
3. Deja abierta la ventana de la consola mientras trabajas. Al terminar, guarda con **Ctrl + S** y cierra la consola para detener el servidor local. Cerrar solo la pestaña lo deja encendido.

También puedes iniciarlo desde una terminal abierta en la carpeta del proyecto con `node publicador.cjs`.

## Elige un formato

| Formato | Cuándo usarlo | Qué puedes editar |
| --- | --- | --- |
| **Embed clásico** | Avisos, fichas o reglas con una estructura sencilla | Autor, título, descripción, campos en línea, color, miniatura, imagen, pie y fecha |
| **Components V2** | Anuncios que combinan texto, imágenes y botones en distintas posiciones | Contenedores de color, texto, secciones, separadores, galerías y filas de botones |

### Crear un mensaje clásico

1. Pulsa **Nuevo** y elige **Embed clásico**.
2. En **Identidad del webhook**, personaliza el nombre y el avatar que aparecerán al publicar.
3. Escribe el título y la descripción. Usa **＋ Campo** para añadir secciones cortas o **＋ Embed** para incluir otra tarjeta en el mismo mensaje.
4. Revisa la vista previa. Para las imágenes, usa enlaces HTTPS públicos y directos.

### Diseñar un anuncio V2

1. Pulsa **Components V2** y elige **Desde cero** o **Convertir a V2**.
2. Añade un **Contenedor** y elige su color. Usa los controles internos para colocar texto, separadores e imágenes dentro de ese recuadro.
3. Añade una **Sección** si quieres una miniatura o un botón junto al texto. Para mostrar varias imágenes juntas, usa **Galería**.
4. Arrastra el asa **⠿** para ordenar los bloques dentro de una lista o utiliza las flechas.

**Para colocar botones uno al lado del otro**, pulsa **＋ Fila de botones**, escribe la etiqueta y el enlace del primero y pulsa **＋ Al lado**. Puedes añadir hasta cinco por fila. Selecciona un botón para moverlo con **←** y **→** o usa **Mover botón a…** para cambiarlo de fila.

Al convertir un mensaje clásico, los campos en línea pasan a texto y se omiten los iconos de autor y pie. Guarda una plantilla antes de convertir si quieres conservar ambas versiones.

## Publicar en Discord

Un webhook es una URL privada que permite enviar mensajes a un canal. Necesitas permiso para gestionar webhooks si vas a crear uno.

1. En Discord, abre **Editar canal → Integraciones → Webhooks**. Crea o selecciona un webhook del canal y copia su URL.
2. En el editor, pulsa **Conectar webhook de Discord**, pega la URL y elige **Verificar y guardar**. Comprueba el nombre y el ID del canal. El editor recuerda un destino a la vez.
3. Pulsa **Enviar a Discord**. Para una publicación nueva, deja vacío el **ID de mensaje**.
4. Pulsa **Confirmar envío** y abre **Ver publicación en Discord** para comprobar el resultado.

**Guardar** solo actualiza el borrador local. Si aparece un aviso de posible duplicado o Discord no confirma el envío, revisa el canal antes de volver a intentarlo.

### Editar un mensaje publicado

En **Historial**, localiza el anuncio y pulsa **Copiar ID**. Usa **Cargar copia** para recuperar el contenido, haz los cambios y pulsa **Enviar a Discord**. Pega el ID y selecciona **Confirmar edición**.

La edición reemplaza el contenido, los embeds y los botones. Debes usar el mismo webhook y formato del mensaje original. Para pasar de clásico a V2, publica una copia nueva con el ID vacío.

## Guardar y reutilizar diseños

| Opción | Qué hace |
| --- | --- |
| **Guardar** o **Ctrl + S** | Reemplaza el borrador actual en `anuncio.json`, junto a `Abrir.cmd`. |
| **Plantillas** | Guarda diseños con nombre para reutilizarlos sin depender del borrador actual. |
| **JSON** | Permite importar, copiar o descargar un mensaje. Para importarlo, selecciona el archivo y pulsa **Aplicar al editor**. |
| **Historial** | Muestra las publicaciones recientes, sus enlaces y las copias disponibles. |

Para abrir los datos locales, pulsa **Win + R**, pega `%LOCALAPPDATA%\SuggestionsPublicador` y pulsa **Enter**.

- `destino.dpapi` guarda la URL cifrada para tu usuario de Windows. **No compartas la URL ni la incluyas en el JSON del anuncio.**
- `plantillas.json` e `historial.jsonl` guardan tus diseños y publicaciones en este equipo.
- Los archivos `.lock` ayudan a evitar envíos duplicados.

Estos datos y el borrador personal quedan fuera de GitHub. Para llevar un diseño a otro PC, expórtalo desde **JSON → Descargar**.

## Límites y solución de problemas

- **Enviar aparece deshabilitado.** Revisa el aviso inferior. Busca campos vacíos, botones sin enlace o límites de caracteres superados.
- **La imagen no aparece.** Comprueba que su URL se abra sin iniciar sesión. La vista previa es aproximada y algunos emojis pueden verse distintos en Discord.
- **El editor no abre.** Ejecuta `node -v` en una terminal para comprobar que Node.js esté instalado. Inicia el editor desde `Abrir.cmd` en lugar de abrir `editor.html` directamente.

El editor admite mensajes clásicos y V2 con botones de enlace. No incluye adjuntos locales, botones que asignan roles ni programación de envíos.
