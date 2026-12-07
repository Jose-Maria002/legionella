# Sincronización con Google Drive · puesta en marcha (una sola vez, ~5 minutos)

1. **Crea una hoja de cálculo** en Google Drive (sheets.new) y llámala «Legionella · Usuarios».
2. Menú **Extensiones → Apps Script**. Borra lo que haya y **pega todo el contenido de `Codigo.gs`**. Guarda (💾).
3. Arriba, en el desplegable de funciones, elige **`configurar`** y pulsa **▶ Ejecutar**.
   Google te pedirá permisos (es tu propio script): *Revisar permisos → tu cuenta → Configuración avanzada → Ir a … (no seguro) → Permitir*.
   Se crea la pestaña **Usuarios** en la hoja y la carpeta **«Legionella · Datos sincronizados»** en tu Drive.
4. En la pestaña **Usuarios** cambia la contraseña de `jose` (escríbela tal cual; al primer acceso se guarda cifrada).
   Para dar acceso a otra persona, añade una fila: Usuario · Contraseña · SI · Nombre. Para quitarlo, pon **NO** en «Activo».
5. **Implementar → Nueva implementación** → tipo **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   Pulsa **Implementar** y **copia la URL** que termina en `/exec`.
6. En la app: botón **☁ Nube** → pega la URL → **Guardar dirección y entrar** → usuario y contraseña.

Si cambias el código del script: *Implementar → Gestionar implementaciones → ✏️ → Versión: Nueva versión → Implementar* (la URL no cambia).
