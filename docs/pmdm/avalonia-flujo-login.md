# DinoApp · Arquitectura y funcionamiento del login

La numeración sigue el esquema Excalidraw y los colores de las flechas: azul (cargar el login), verde (Google y panel), naranja (retorno a Avalonia). La IP `192.168.22.150` es un ejemplo.

## Arquitectura general

En este proyecto se combinan tres aplicaciones: Avalonia, el servidor Java de autenticación y la API REST Spring Boot. Oracle guarda los usuarios, SQLite los datos locales de cada dispositivo y PostgreSQL los datos compartidos.

~~~mermaid
flowchart LR
    A["Avalonia (Desktop / Android)"] --> L["SQLite · EF Core"]
    A --> Q["Shiny: cola de operaciones"]
    Q -->|"JWT · POST / PUT / DELETE"| P["ProxyApi :8082"]
    A -->|"HttpClient · GET"| P
    P <--> R["Spring Boot :8082"]
    R <--> D["PostgreSQL"]
    A -->|"Launcher"| C["Chrome"]
    C <--> T["ProxyLogin :8081"]
    T <--> J["Tomcat :8081"]
    C <--> G["Google Identity Services"]
    J <--> O["Oracle"]
    C -->|"AUTH_TOKEN · GET /retorno/"| H["HttpListener :7891"]
    H -->|"Preferences"| A
~~~

El kernel del móvil reparte las conexiones TCP locales por dirección y puerto. Chrome se comunica directamente con Google por HTTPS, pero usa localhost para la aplicación Java. El proxy abre una segunda conexión al servidor remoto. No modifica la petición HTTP.

## Esquema de clase

[![Esquema de login con las flechas y servicios originales](assets/dinoapp-login/LOGIN_estilo_original.svg)](assets/dinoapp-login/LOGIN_estilo_original.svg)

[Abrir el esquema en tamaño completo](assets/dinoapp-login/LOGIN_estilo_original.svg) · [Descargar el dibujo editable de Excalidraw](assets/dinoapp-login/LOGIN_estilo_original.excalidraw){: download="LOGIN_estilo_original.excalidraw" }

El archivo editable conserva los iconos, las flechas y las explicaciones originales. Puede abrirse desde Excalidraw mediante la opción de cargar un archivo.

## Pasos 1–18

### 1. Launcher abre Chrome

Avalonia inicia los servicios locales y solicita abrir http://localhost:8081/login. Chrome es otro proceso. El Launcher no devuelve un JWT.

### 2. Chrome solicita /login

Chrome se conecta a localhost:8081 (el móvil). El kernel de Android entrega la conexión TCP al socket de ProxyLogin.

### 3. El proxy conecta con Tomcat

ProxyLogin abre una segunda conexión a 192.168.22.150:8081 y copia los bytes del GET /login. Chrome no conoce esa IP remota.

### 4. Tomcat responde

El servidor procesa login.jsp y devuelve HTTP 200 con HTML a través de la conexión TCP remota.

### 5. El proxy entrega la respuesta

ProxyLogin copia la respuesta de Tomcat a la conexión local de Chrome. El navegador sigue mostrando localhost:8081.

### 6. Chrome muestra el login

Chrome interpreta el HTML de login.jsp y muestra el formulario de usuario y contraseña y la zona del botón de Google.

### 7. Cargar la biblioteca de Google

Chrome solicita https://accounts.google.com/gsi/client directamente por Internet. La biblioteca usa el Client ID y crea el botón.

### 8. Pulsar Continuar con Google

Chrome abre la autenticación de Google por HTTPS. Google comprueba la cuenta. Nuestro ProxyService no participa en esta conexión.

### 9. Google confirma la identidad

Google obtiene una credencial de identidad (ID token). La biblioteca/flujo de Google prepara el POST a la URI de retorno autorizada.

### 10. POST /google al móvil

Chrome envía POST a http://localhost:8081/google con credential y g_csrf_token. El kernel lo entrega al ProxyLogin de Avalonia.

### 11. Reenviar POST a Tomcat

El proxy copia la petición completa a 192.168.22.150:8081. GoogleServlet recibe el ID token y la información CSRF.

### 12. Verificar, consultar Oracle y firmar

GoogleServlet verifica CSRF e ID token. UsuarioDAO busca o registra al usuario según las reglas de cuentas. JwtService genera el JWT de DinoApp.

### 13. HTTP 302 hacia /panel

Tomcat responde Set-Cookie: AUTH_TOKEN=JWT y Location: /panel. La respuesta pasa por el proxy. Chrome guarda la cookie y sigue la redirección.

### 14. GET /panel y HTML

Chrome solicita /panel con AUTH_TOKEN por el mismo proxy. PanelServlet valida el JWT, procesa panel.jsp y devuelve HTTP 200. Chrome muestra el panel.

### 15. Pulsar Volver a la app

Chrome hace GET a localhost:7891/retorno/. Si dominio, ruta y demás atributos lo permiten, adjunta AUTH_TOKEN. El kernel entrega la conexión a HttpListener.

### 16. Guardar el JWT

HttpListener lee Request.Cookies["AUTH_TOKEN"].Value. Si existe, Preferences.Set("token", token) lo guarda. Si falta, responde HTTP 400.

### 17. Redirección al deep link

HttpListener responde HTTP 302 con Location: androidexample://login. El deep link no contiene el JWT y la respuesta HTTP se cierra.

### 18. Volver a Avalonia

Si el navegador permite el deep link, Android resuelve el IntentFilter de MainActivity y vuelve a DinoApp. El JWT ya está guardado.

## De dónde sale el JWT

Google envía una credencial de identidad, no nuestro JWT. Nuestro servlet verifica la identidad y el token CSRF, consulta Oracle y genera un JWT propio firmado. Lo devuelve como AUTH_TOKEN con HTTP 302 hacia /panel. Chrome guarda la cookie, solicita el panel y muestra el HTML.

Cuando se pulsa Volver a la aplicación, la petición se dirige al puerto 7891 del móvil. Las cookies no se separan por puerto, pero su envío depende de sus atributos. HttpListener recupera AUTH_TOKEN y lo guarda. El deep link únicamente solicita volver a abrir la app.

## Servicios principales

| Servicio | Función |
|---|---|
| Launcher | Solicita a Android abrir el navegador externo. |
| Kernel TCP/IP | Entrega conexiones al socket correspondiente por IP y puerto. |
| ProxyLogin (8081) | Dos conexiones TCP; copia bytes entre Chrome y Tomcat. |
| ProxyApi (8082) | Redirige las peticiones de la API REST; no participa en el login. |
| HttpListener (7891) | Lee la cookie del retorno y guarda el JWT. |
| LoginForegroundService | Mantiene activo el proceso de Android durante el login; no abre Chrome. |
| IntentFilter | Permite a Android volver a DinoApp con el deep link. |

**Nota:** el retorno mediante cookie entre puertos y HTTP sin cifrar es experimental. En producción, utilizar HTTPS, retorno mediante código de un solo uso y PKCE y almacenamiento seguro.

## Envío y descarga de datos (después del login)

1. El usuario realiza una operación CRUD en Avalonia. SQLiteService guarda el cambio localmente.
2. Shiny registra la operación Create, Update o Delete en su cola.
3. JwtHandler añade Authorization: Bearer JWT a la petición de la API. ProxyApi transporta la conexión a Spring Boot.
4. Spring Boot valida el JWT y realiza la operación en PostgreSQL. Shiny confirma el envío si recibe una respuesta correcta; si no hay conexión, mantiene la operación pendiente según sus reglas de reintento.
5. Cada cinco segundos, el temporizador del ViewModel comprueba si existen operaciones pendientes. Si la cola está vacía y hay sesión, PostgresService descarga los datos mediante GET y vuelve a comprobar la cola.
6. SQLiteService.Importar inserta o actualiza los registros locales y el ViewModel refresca la interfaz. La implementación de clase todavía no propaga las eliminaciones remotas.

No se necesita autenticarse de nuevo ante Google para cada operación. La API solo recibe nuestro JWT.

[Continuar con la guía de configuración y código comentado](avalonia-sqlite-shiny-jwt.md).
