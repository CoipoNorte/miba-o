# Mi baño — Guía de uso

**Mi baño** es una aplicación web personal para llevar el control de tu tratamiento capilar de **8 semanas (56 días)** mediante un calendario visual con recordatorios.

- **Sitio web publicado:** https://coiponorte.github.io/miba-o/
- **Repositorio en GitHub:** https://github.com/CoipoNorte/miba-o

No necesita registro, contraseñas ni conexión permanente a servidores externos: tu avance se guarda directamente en tu navegador.

---

## Plan de tratamiento incluido

A partir de la fecha en que presiones **Iniciar tratamiento**, el calendario organiza automáticamente **8 semanas consecutivas (56 días)** siguiendo esta pauta:

| Shampoo | Días de uso | Frecuencia |
| :--- | :--- | :--- |
| **Xinder** | Martes, Jueves, Sábado y Domingo | 4 días por semana |
| **Micopirox** | Lunes, Miércoles y Viernes | 3 días por semana |

> **Nota:** Antes de iniciar el tratamiento, el calendario muestra una **vista previa** tomando el día de hoy como referencia para que veas cómo quedará tu rutina.

---

## Cómo usar la aplicación

### 1. Iniciar tu tratamiento
1. Abre la página web desde tu computadora, tablet o teléfono.
2. Haz clic en **Iniciar tratamiento**.
3. Selecciona tu **fecha de inicio** (puede ser **hoy** o una **fecha anterior** si ya comenzaste hace algunos días).
4. Presiona **Empezar mis 8 semanas**.

### 2. Consultar qué shampoo toca hoy
- El día actual aparece resaltado en el calendario con un círculo verde oscuro.
- Haz clic en cualquier día del calendario para ver su detalle en el panel **Día seleccionado**.
- Usa las flechas `<` `>` para cambiar de mes y el botón **Hoy** para volver rápidamente a la fecha actual.

### 3. Marcar tus cuidados realizados
1. Selecciona el día de hoy (o un día anterior dentro de tu tratamiento).
2. Presiona **Marcar como realizado**.
3. El botón cambiará a **Cuidado completado**, el día mostrará una marca de verificación (`✓`) y se actualizará tu **porcentaje de progreso** en la parte superior.
4. Si te equivocaste, vuelve a hacer clic en **Cuidado completado** para desmarcarlo.

> Los días futuros se pueden consultar, pero solo podrás marcarlos cuando llegue la fecha correspondiente.

### 4. Reiniciar el tratamiento
Si deseas comenzar un ciclo nuevo de 8 semanas:
1. Abre **Recordatorios** (menú lateral) o **Configuración** (esquina superior derecha).
2. Haz clic en **Reiniciar tratamiento** al final de la ventana.
3. Confirma presionando **Sí, reiniciar**.

> Esta acción borra la fecha de inicio y los días marcados en este navegador y **no se puede deshacer**.

---

## Recordatorios y avisos

Tienes **dos formas** de recibir recordatorios diarios. Puedes acceder desde **Recordatorios** o **Configuración**:

### Opción A: Notificaciones del navegador
1. Elige la **Hora del recordatorio** que prefieras (por defecto `09:00`).
2. Activa el interruptor **Notificaciones del navegador**.
3. Cuando el navegador te pregunte, haz clic en **Permitir**.

> **Importante:** Por funcionamiento propio de los navegadores web y de GitHub Pages, este aviso aparece **únicamente si la página está abierta** en ese momento.

### Opción B: Exportar a tu calendario (recomendado)
Si quieres recibir alertas **aunque el navegador o la página estén cerrados**:
1. Inicia tu tratamiento y define tu hora preferida en **Recordatorios**.
2. Presiona **Exportar calendario** (o **Exportar calendario (.ics)**).
3. Se descargará el archivo `mi-bano-tratamiento.ics` con los **56 días** y su alarma incluida.
4. Importa ese archivo en tu aplicación de calendario favorita:
   - **Android / Web:** Google Calendar (*Configuración → Importar y exportar*).
   - **iPhone / Mac:** Apple Calendar (abrir el archivo `.ics`).
   - **Debian / Linux XFCE:** Thunderbird, GNOME Calendar o Orage.
   - **Windows:** Outlook o Calendario de Windows.

---

## Privacidad y guardado de datos

- Tus datos (fecha de inicio, días completados y hora de recordatorio) se almacenan de forma local en tu dispositivo usando **IndexedDB**.
- **Nadie más tiene acceso** a tu progreso; la aplicación no envía información personal a internet.
- **Ten en cuenta lo siguiente:**
  - Los datos **no se sincronizan** automáticamente entre distintos dispositivos o navegadores (por ejemplo, si marcas un día en tu PC, no aparecerá marcado en tu celular).
  - Evita usar la aplicación en **modo incógnito / navegación privada**, ya que al cerrar la ventana se borrará tu progreso.
  - Si borras los *datos de sitios / almacenamiento local* en la configuración de tu navegador, el historial del tratamiento se eliminará.

---

## Publicar o actualizar desde Debian 13 XFCE

Si deseas publicar tu copia en GitHub Pages o subir cambios usando el archivo ejecutable incluido:

### Preparación (solo la primera vez)
1. **Instalar herramientas necesarias** en Debian 13 (abre una terminal):
   ```bash
   sudo apt update
   sudo apt install -y git curl
   ```
   Asegúrate de tener **Node.js 22 o superior** y `npm` instalados. Puedes comprobarlo con:
   ```bash
   node -v
   npm -v
   ```
2. **Identificarte en Git** (si aún no lo hiciste en este equipo):
   ```bash
   git config --global user.name "Tu Nombre"
   git config --global user.email "tu@correo.com"
   ```
3. **Acceso a tu cuenta de GitHub:**
   - Ten listo tu método de acceso con permiso de escritura al repositorio `CoipoNorte/miba-o` (Token de acceso personal / Git Credential Manager o clave SSH).
   - *Si prefieres usar SSH*, abre el archivo `desplegar.sh` con un editor de texto (como Mousepad) y cambia la línea `REPO` por:
     ```bash
     REPO="git@github.com:CoipoNorte/miba-o.git"
     ```
4. **Activar GitHub Pages en tu repositorio:**
   - Entra en https://github.com/CoipoNorte/miba-o/settings/pages
   - En **Build and deployment → Source**, elige **GitHub Actions**.

### Publicar con el ejecutable (`desplegar.sh`)
1. Abre la carpeta del proyecto en tu terminal (en Thunar/XFCE: clic derecho dentro de la carpeta → *Abrir un terminal aquí*).
2. Dale permiso de ejecución (solo la primera vez):
   ```bash
   chmod +x desplegar.sh
   ```
3. Ejecuta el script:
   ```bash
   ./desplegar.sh
   ```
   El programa comprobará que todo compile correctamente, subirá los archivos a la rama `main` respetando el historial existente y activará la publicación automática.
4. Espera 1 a 2 minutos a que termine el proceso **Publicar en GitHub Pages** en la pestaña **Actions** de GitHub.
5. Abre tu sitio en: **https://coiponorte.github.io/miba-o/**

### Probar en tu computadora sin publicar (opcional)
Si solo quieres ver la aplicación en local antes de subirla:
```bash
npm ci
npm run dev
```
Luego abre en tu navegador la dirección local que aparezca en pantalla (normalmente `http://localhost:5173`).

---

## Preguntas frecuentes

**¿Puedo registrar un tratamiento que ya empecé hace varios días?**  
Sí. Al hacer clic en **Iniciar tratamiento**, elige la fecha real en que empezaste y luego marca manualmente los días anteriores que ya realizaste.

**¿Por qué no me llegó la notificación a la hora configurada?**  
Revisa tres cosas: que la página estuviera abierta a esa hora, que el interruptor de notificaciones esté activado y que tu navegador (y XFCE) tengan permisos de notificación habilitados. Para avisos confiables con el navegador cerrado, usa **Exportar calendario (.ics)**.

**Al abrir la página hoy no veo mis días marcados, ¿qué pasó?**  
Comprueba que estés usando el **mismo navegador**, el **mismo dispositivo** y que no hayas abierto la página en modo incógnito ni limpiado los datos del sitio recientemente.

**No puedo ejecutar `desplegar.sh` con doble clic en XFCE**  
Ejecútalo desde la terminal (`./desplegar.sh`) para poder ver los mensajes de avance o ingresar tus credenciales de GitHub si las solicita.

**El script muestra error de autenticación al subir a GitHub**  
GitHub ya no acepta la contraseña normal de la cuenta en la terminal. Usa un **Personal Access Token (PAT)** en lugar de la contraseña, o configura una **clave SSH**.

---

## Guía rápida de archivos del proyecto

| Archivo / Carpeta | ¿Para qué sirve? |
| :--- | :--- |
| `desplegar.sh` | Archivo ejecutable para compilar y publicar en GitHub Pages desde Debian. |
| `README.md` | Esta guía de usuario. |
| `.gitignore` | Evita subir por accidente archivos temporales, privados o calendarios `.ics` exportados. |
| `.github/workflows/pages.yml` | Automatización de GitHub Actions que publica el sitio al actualizar `main`. |
| `src/` e `index.html` | Código y diseño de la aplicación (no hace falta modificarlo para usar el sitio). |

---

## Aviso importante

Esta aplicación es una herramienta personal de organización y seguimiento. No constituye consejo médico ni sustituye las indicaciones de tu dermatólogo o profesional de la salud.
