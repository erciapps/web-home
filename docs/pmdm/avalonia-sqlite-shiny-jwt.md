# Avalonia · SQLite, Shiny Data Sync y JWT

Guía de configuración de una aplicación multiplataforma para Desktop y Android. Utilizaremos DinoManager como ejemplo, siguiendo la estructura del proyecto de clase AndroidExample.

## 1. Objetivo

Crear un CRUD que permita trabajar con SQLite sin conexión y enviar las operaciones pendientes a PostgreSQL mediante una API REST. Incorporaremos autenticación mediante JWT y un mecanismo de retorno desde el navegador externo.

~~~mermaid
flowchart TD
    A[Avalonia Desktop / Android] --> B[SQLite · EF Core]
    A --> C[Servidor de autenticación Java]
    C --> D[Oracle]
    C --> E[Google]
    B --> F[Shiny Data Sync: envío]
    F --> G[API REST Spring Boot]
    G --> H[PostgreSQL]
    G -->|HTTP GET| A
~~~

Shiny se encarga del envío de operaciones pendientes; la descarga se realiza mediante HttpClient. No se utiliza una conexión directa a PostgreSQL desde Avalonia.

Antes de programar, consultar [Arquitectura y flujo de autenticación (pasos 1–18)](avalonia-flujo-login.md). Incluye el esquema original de clase, los servicios locales y el intercambio de peticiones HTTP.

| Aplicación | Función | Base de datos |
|---|---|---|
| Avalonia (Desktop / Android) | MVVM, CRUD local y sincronización | SQLite |
| Java / Tomcat (8081) | Login tradicional o Google y emisión del JWT | Oracle |
| Spring Boot (8082) | API REST y validación del JWT | PostgreSQL |

La credencial de Google identifica al usuario ante el servidor de autenticación. El JWT que genera Java es el que usa Avalonia para acceder a la API REST.

## 2. Requisitos

| Componente | Tecnología |
|---|---|
| IDE | JetBrains Rider |
| Framework | .NET 10 |
| Interfaz | Avalonia 12.2.0 y ShadUI |
| Android | SDK API 36 en el entorno de clase |
| Base de datos local | SQLite y Entity Framework Core |
| Base de datos remota | PostgreSQL, mediante Spring Boot |
| Autenticación | Java / Tomcat, Oracle y JWT |

~~~bash
# Consultar SDK y workloads instalados
dotnet --list-sdks
dotnet workload list

# Instalar el workload si falta
dotnet workload install android
~~~

## 3. Crear el proyecto

Crear una solución de Avalonia multiplataforma con los proyectos AndroidExample (compartido), AndroidExample.Android y AndroidExample.Desktop. Los proyectos iOS y Browser no se utilizan en esta guía.

## 4. Paquetes NuGet

Las siguientes versiones corresponden al proyecto de clase.

| Proyecto | Paquete | Versión |
|---|---|---|
| Compartido | Avalonia | 12.2.0 |
| Compartido | Avalonia.Themes.Fluent | 12.2.0 |
| Compartido | Avalonia.Fonts.Inter | 12.2.0 |
| Compartido | CommunityToolkit.Mvvm | 8.4.2 |
| Compartido | Microsoft.EntityFrameworkCore.Sqlite | 10.0.15 |
| Compartido | Shiny.Data.Sync | 6.6.0 |
| Compartido | Sandreas.Avalonia.SimplePreferences | 0.0.4 |
| Compartido | System.IdentityModel.Tokens.Jwt | 8.23.0 |
| Compartido | ShadUI | 0.2.4 |
| Compartido | Material.Icons.Avalonia | 3.0.2 |
| Android | Avalonia.Android | 12.2.0 |
| Android | Xamarin.AndroidX.Core.SplashScreen | 1.2.0.3 |
| Android y Desktop | Shiny.Hosting.Avalonia | 6.6.0 |
| Desktop | Avalonia.Desktop | 12.2.0 |

Si la solución utiliza gestión centralizada, añadir al ItemGroup de Directory.Packages.props las versiones que no estén ya presentes:

~~~xml
<!-- MVVM y persistencia local -->
<PackageVersion Include="CommunityToolkit.Mvvm" Version="8.4.2" />
<PackageVersion Include="Microsoft.EntityFrameworkCore.Sqlite" Version="10.0.15" />

<!-- Sincronización y arranque de Shiny -->
<PackageVersion Include="Shiny.Data.Sync" Version="6.6.0" />
<PackageVersion Include="Shiny.Hosting.Avalonia" Version="6.6.0" />

<!-- Preferencias y lectura de JWT -->
<PackageVersion Include="Sandreas.Avalonia.SimplePreferences" Version="0.0.4" />
<PackageVersion Include="System.IdentityModel.Tokens.Jwt" Version="8.23.0" />

<!-- Interfaz -->
<PackageVersion Include="ShadUI" Version="0.2.4" />
<PackageVersion Include="Material.Icons.Avalonia" Version="3.0.2" />
~~~

Después añadir los PackageReference correspondientes al archivo .csproj de cada proyecto, sin repetir la versión:

~~~xml
<!-- Ejemplo: proyecto compartido -->
<ItemGroup>
    <PackageReference Include="Shiny.Data.Sync" />
    <PackageReference Include="Microsoft.EntityFrameworkCore.Sqlite" />
</ItemGroup>
~~~

Los proyectos de plataforma deben tener su ProjectReference al proyecto compartido. Añadir Shiny.Hosting.Avalonia a Android y Desktop. Mantener las referencias de Avalonia generadas por la plantilla. No se necesitan referencias manuales a Mono.Android.dll desde el proyecto compartido ni paquetes de WebView si utilizamos el navegador externo. Si se usa DataGrid, conservar el control y los estilos compatibles con la versión de Avalonia de la plantilla.

## 5. Configurar ShadUI

App.axaml:

~~~xml
<Application xmlns="https://github.com/avaloniaui"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             xmlns:local="using:AndroidExample"
             xmlns:shadUi="clr-namespace:ShadUI;assembly=ShadUI"
             xmlns:avalonia="clr-namespace:Material.Icons.Avalonia;assembly=Material.Icons.Avalonia"
             x:Class="AndroidExample.App"
             RequestedThemeVariant="Dark">

    <!-- Resolver las vistas a partir de sus ViewModels -->
    <Application.DataTemplates>
        <local:ViewLocator />
    </Application.DataTemplates>

    <!-- Cargar los estilos de los iconos y de ShadUI -->
    <Application.Styles>
        <avalonia:MaterialIconStyles />
        <shadUi:ShadTheme />
    </Application.Styles>
</Application>
~~~

RequestedThemeVariant puede ser Dark, Light o Default.

## 6. Estructura del proyecto

~~~text
AndroidExample/
    Data/
        AppDbContext.cs
    Models/
        Dinosaurio.cs
    Service/
        SQLiteService.cs
        PostgresService.cs
        JwtService.cs
        ProxyService.cs
        Shiny/
            AppJsonContext.cs
            DesktopBattery.cs
            JwtHandler.cs
            ShinyStartup.cs
            SincronizacionDelegate.cs
    ViewModels/
        MainViewModel.cs
        ViewModelBase.cs
    Views/
        ConfiguracionView.axaml
        ConfiguracionView.axaml.cs
    App.axaml
    App.axaml.cs
AndroidExample.Android/
    Application.cs
    MainActivity.cs
    LoginForegroundService.cs
    Properties/AndroidManifest.xml
AndroidExample.Desktop/
    Program.cs
~~~

ViewModelBase.cs:

~~~csharp
using CommunityToolkit.Mvvm.ComponentModel;

namespace AndroidExample.ViewModels;

// Clase base que proporciona las notificaciones de cambios de propiedades.
public partial class ViewModelBase : ObservableObject
{
}
~~~

## 7. Configurar SQLite

### 7.1. Models/Dinosaurio.cs

~~~csharp
using System;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;
using Shiny.Data.Sync;

namespace AndroidExample.Models;

// ISyncEntity permite identificar los registros que sincronizará Shiny.
public class Dinosaurio : ISyncEntity
{
    // Se genera el identificador localmente, incluso sin conexión.
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [JsonPropertyName("nombre")]
    public string Nombre { get; set; } = "";

    [JsonPropertyName("especie")]
    public string Especie { get; set; } = "";

    [JsonPropertyName("peso")]
    public double Peso { get; set; }

    // Shiny necesita esta propiedad, pero no se guarda ni se envía en JSON.
    [NotMapped]
    [JsonIgnore]
    public string Identifier => Id;
}
~~~

### 7.2. Data/AppDbContext.cs

~~~csharp
using System;
using System.IO;
using AndroidExample.Models;
using Microsoft.EntityFrameworkCore;

public class AppDbContext : DbContext
{
    // Representa la tabla de dinosaurios.
    public DbSet<Dinosaurio> Dinosaurios { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        // Directorio de datos de la aplicación en cada plataforma.
        string carpeta = Environment.GetFolderPath(
            Environment.SpecialFolder.LocalApplicationData);

        string ruta = Path.Combine(carpeta, "dinosaurios.db");

        // Configurar Entity Framework para utilizar SQLite.
        optionsBuilder.UseSqlite($"Data Source={ruta}");
    }
}
~~~

### 7.3. Service/SQLiteService.cs

~~~csharp
using System.Collections.Generic;
using System.Linq;
using AndroidExample.Models;
using Avalonia.Collections;

namespace AndroidExample.Service;

public class SQLiteService
{
    public SQLiteService()
    {
        using var db = new AppDbContext();
        // Crear la base de datos si no existe.
        db.Database.EnsureCreated();
    }

    public void Insertar(Dinosaurio dinosaurio)
    {
        using var db = new AppDbContext();
        db.Dinosaurios.Add(dinosaurio);
        db.SaveChanges();
    }

    public AvaloniaList<Dinosaurio> ObtenerTodos()
    {
        using var db = new AppDbContext();
        // Materializar los resultados antes de cerrar el contexto.
        return new AvaloniaList<Dinosaurio>(db.Dinosaurios.ToList());
    }

    public void Actualizar(Dinosaurio dinosaurio)
    {
        using var db = new AppDbContext();
        db.Dinosaurios.Update(dinosaurio);
        db.SaveChanges();
    }

    public void Eliminar(Dinosaurio dinosaurio)
    {
        using var db = new AppDbContext();
        db.Dinosaurios.Remove(dinosaurio);
        db.SaveChanges();
    }

    public void Importar(IEnumerable<Dinosaurio> dinosaurios)
    {
        using var db = new AppDbContext();

        foreach (var dinosaurio in dinosaurios)
        {
            // Buscar por el mismo identificador que utiliza PostgreSQL.
            var local = db.Dinosaurios.Find(dinosaurio.Id);

            if (local == null)
                db.Dinosaurios.Add(dinosaurio);
            else
                // Actualizar los valores del objeto existente.
                db.Entry(local).CurrentValues.SetValues(dinosaurio);
        }

        // Guardar juntos todos los cambios importados.
        db.SaveChanges();
    }
}
~~~

EnsureCreated crea el esquema inicial, pero no sustituye a las migraciones. Importar inserta y actualiza; no elimina los registros ausentes en el servidor.

## 8. Configurar Shiny Data Sync

### 8.1. Service/Shiny/AppJsonContext.cs

~~~csharp
using System.Text.Json.Serialization;
using AndroidExample.Models;

namespace AndroidExample.Service.Shiny;

// Genera el contexto de serialización en tiempo de compilación.
// Los nombres de propiedades coinciden con el JSON de la API.
[JsonSourceGenerationOptions(
    PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(Dinosaurio))]
public partial class AppJsonContext : JsonSerializerContext
{
}
~~~

### 8.2. Service/Shiny/ShinyStartup.cs

~~~csharp
using System;
using AndroidExample.Models;
using AndroidExample.Service.Shiny;
using Microsoft.Extensions.DependencyInjection;
using Shiny;
using Shiny.Data.Sync;
using Shiny.Data.Sync.Infrastructure;
using Shiny.Power;

public static class ShinyStartup
{
    public static void Configure(HostBuilder builder)
    {
        // Registrar el contexto JSON de nuestros modelos.
        Shiny.Json.AddContext(AppJsonContext.Default);

        // En Windows utilizamos la implementación de batería de escritorio.
        if (OperatingSystem.IsWindows())
            builder.Services.AddSingleton<IBattery, DesktopBattery>();

        // El handler añadirá el JWT a cada operación HTTP.
        builder.Services.AddTransient<JwtHandler>();

        builder.Services.AddHttpClientDataSync<SincronizacionDelegate>(
            options =>
            {
                options.RegisterEndpoint<Dinosaurio>(
                    "http://127.0.0.1:8082/api/dinosaurios",
                    endpoint =>
                    {
                        // Shiny solo envía; la descarga se realiza aparte.
                        endpoint.Direction = SyncDirection.PushOnly;

                        // Enviar cada operación individualmente.
                        endpoint.Batch = false;

                        // Configurar reintentos ante errores de envío.
                        endpoint.MaxAttempts = 100;
                        endpoint.RetryBaseDelay = TimeSpan.FromSeconds(2);
                    });
            });

        // Asociar el handler de autenticación al cliente de Shiny.
        builder.Services
            .AddHttpClient(RestSyncTransport.HttpClientName)
            .AddHttpMessageHandler<JwtHandler>();
    }
}
~~~

### 8.3. Service/Shiny/SincronizacionDelegate.cs

~~~csharp
using System;
using System.Threading.Tasks;
using Shiny.Data.Sync;

namespace AndroidExample.Service.Shiny;

public class SincronizacionDelegate : IDataSyncDelegate
{
    public Task OnSent(SyncOperation op, string? response)
    {
        // Se ejecuta cuando el envío ha tenido éxito.
        Console.WriteLine("Sincronizado correctamente");
        return Task.CompletedTask;
    }

    public Task OnError(SyncOperation op, int statusCode, Exception ex)
    {
        // Registrar el error sin detener la aplicación.
        Console.WriteLine($"Error: {statusCode} - {ex.Message}");
        return Task.CompletedTask;
    }

    public Task OnReceived(SyncReceivedItem item)
    {
        // No utilizamos la recepción de Shiny en modo PushOnly.
        return Task.CompletedTask;
    }

    public Task<ConflictResolution> OnConflict(
        SyncOperation op, string remotePayload)
    {
        // En esta práctica se acepta el valor remoto ante un conflicto.
        return Task.FromResult(ConflictResolution.AcceptRemote);
    }
}
~~~

### 8.4. Service/Shiny/DesktopBattery.cs

~~~csharp
using System;
using Shiny.Power;

namespace AndroidExample.Service.Shiny;

// Implementación simulada para Windows: equipo conectado a corriente.
public class DesktopBattery : IBattery
{
    public event EventHandler? Changed;
    public BatteryState Status => BatteryState.Full;
    public double Level => 1.0;
    public BatteryPowerSource PowerSource => BatteryPowerSource.AC;
    public EnergySaverStatus EnergySaverStatus => EnergySaverStatus.Off;
}
~~~

## 9. Configuración de Desktop

AndroidExample.Desktop/Program.cs:

~~~csharp
using System;
using Avalonia;
using Shiny;

namespace AndroidExample.Desktop;

sealed class Program
{
    [STAThread]
    public static void Main(string[] args) =>
        BuildAvaloniaApp().StartWithClassicDesktopLifetime(args);

    public static AppBuilder BuildAvaloniaApp() =>
        AppBuilder.Configure<App>()
            .UsePlatformDetect()
            .WithInterFont()
            // Inicializar los servicios antes de crear el ViewModel.
            .UseShiny(ShinyStartup.Configure)
            .LogToTrace();
}
~~~

## 10. Configuración de Android

### 10.1. Application.cs

~~~csharp
using Android.App;
using Android.Runtime;
using Avalonia;
using Avalonia.Android;
using Shiny;

namespace AndroidExample.Android;

[Application]
public class Application : AvaloniaAndroidApplication<App>
{
    protected Application(nint javaReference, JniHandleOwnership transfer)
        : base(javaReference, transfer)
    {
    }

    protected override AppBuilder CustomizeAppBuilder(AppBuilder builder)
    {
        return base.CustomizeAppBuilder(builder)
            .With(new AndroidPlatformOptions
            {
                // Alternativa utilizada en clase ante problemas gráficos.
                RenderingMode = new[] { AndroidRenderingMode.Software }
            })
            // Registrar los mismos servicios que en Desktop.
            .UseShiny(ShinyStartup.Configure);
    }
}
~~~

### 10.2. MainActivity.cs

~~~csharp
using Android.App;
using Android.Content;
using Android.Content.PM;
using Android.OS;
using Shiny;

namespace AndroidExample.Android;

[Activity(
    Label = "AndroidExample.Android",
    Theme = "@style/MyTheme.NoActionBar",
    Icon = "@drawable/icon",
    MainLauncher = true,
    Exported = true,
    LaunchMode = LaunchMode.SingleTask,
    ConfigurationChanges = ConfigChanges.Orientation |
                           ConfigChanges.ScreenSize |
                           ConfigChanges.UiMode)]

// Registrar androidexample://login para volver desde el navegador.
[IntentFilter(
    new[] { Intent.ActionView },
    Categories = new[] { Intent.CategoryDefault, Intent.CategoryBrowsable },
    DataScheme = "androidexample",
    DataHost = "login")]
public class MainActivity : ShinyAvaloniaMainActivity
{
    protected override void OnCreate(Bundle? savedInstanceState)
    {
        base.OnCreate(savedInstanceState);

        // Iniciar el servicio mientras la actividad está visible.
        StartForegroundService(
            new Intent(this, typeof(LoginForegroundService)));
    }
}
~~~

### 10.3. Properties/AndroidManifest.xml

~~~xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
          android:installLocation="auto">

    <!-- Permitir conexiones y consultar el estado de la red -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <!-- Mantener el proceso activo durante la autenticación externa -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />

    <!-- HTTP permitido únicamente para las pruebas de clase -->
    <application android:usesCleartextTraffic="true"
                 android:label="AndroidExample"
                 android:icon="@drawable/Icon" />
</manifest>
~~~

### 10.4. LoginForegroundService.cs (Android)

Al abrir Chrome, Avalonia pasa a segundo plano. En las pruebas de clase, las primeras conexiones TCP funcionaban, pero las posteriores fallaban o agotaban el tiempo de conexión. El acceso directo a Tomcat y adb reverse sí funcionaban. La solución que ha permitido continuar el login es mantener activo el proceso con un servicio Android en primer plano.

El servicio **no abre Chrome, no crea el proxy, no interpreta HTTP ni guarda el JWT**. Ayuda a mantener el proceso disponible mientras Chrome está visible. Task.Run por sí solo no evita las restricciones de segundo plano.

Crear el archivo dentro del proyecto Android (adaptar el namespace a DInos.Android si se trabaja con el proyecto DInos):

~~~csharp
using Android.App;
using Android.Content;
using Android.Content.PM;
using Android.OS;

namespace AndroidExample.Android;

[Service(Exported = false,
    ForegroundServiceType = ForegroundService.TypeShortService)]
public class LoginForegroundService : Service
{
    public override IBinder? OnBind(Intent? intent)
    {
        return null;
    }

    public override StartCommandResult OnStartCommand(
        Intent? intent, StartCommandFlags flags, int startId)
    {
        // Canal de la notificación obligatoria del servicio.
        var canal = new NotificationChannel(
            "login", "Autenticación", NotificationImportance.Low);

        var manager = (NotificationManager)
            GetSystemService(NotificationService)!;

        manager.CreateNotificationChannel(canal);

        var notificacion = new Notification.Builder(this, "login")
            .SetContentTitle("DinoApp")
            .SetContentText("Autenticación en curso")
            .SetSmallIcon(global::Android.Resource.Drawable.IcDialogInfo)
            .Build();

        // Elevar la prioridad del proceso durante el login.
        StartForeground(100, notificacion);

        // Terminar antes del límite de los shortService de Android.
        new Handler(Looper.MainLooper!)
            .PostDelayed(() => StopSelf(startId), 150000);

        System.Console.WriteLine("SERVICIO LOGIN ACTIVO");

        return StartCommandResult.NotSticky;
    }
}
~~~

Este ejemplo utiliza la configuración de Android de clase (API 36). El servicio dura como máximo 150 segundos. En la primera prueba, comprobar el mensaje SERVICIO LOGIN ACTIVO antes de abrir Chrome; si la apertura automática se adelanta, abrir el login manualmente mientras se prueba. La implementación actual lo inicia al arrancar MainActivity; una mejora posterior es iniciarlo solo durante un intento de login y detenerlo al terminar. No es un servicio permanente de sincronización.

## 11. Servicios remotos

| Servicio | Puerto utilizado en Avalonia |
|---|---|
| Login Java / Tomcat | 8081 |
| API REST Spring Boot | 8082 |
| Receptor local de retorno | 7891 |
| Oracle | Acceso desde Java |
| PostgreSQL | Acceso desde Spring Boot |

La API debe implementar GET, POST, PUT y DELETE para los dinosaurios según el contrato de Shiny, y validar la firma, emisor, audiencia, caducidad y permisos del JWT. El servidor de autenticación y la API son proyectos independientes, no incluidos en el ZIP de Avalonia. Utilizar las credenciales asignadas al alumno en sus respectivos servidores, nunca en el cliente móvil.

## 12. Redirección de puertos

Chrome utiliza http://localhost:8081/login. localhost es el propio dispositivo, no el servidor Tomcat. El kernel de Android entrega la conexión al socket TCP que escucha en 127.0.0.1:8081. ProxyService abre una **segunda conexión TCP** al servidor remoto y copia los bytes en las dos direcciones.

| Puerto local | Pieza | Destino |
|---|---|---|
| 8081 | ProxyLogin | Tomcat |
| 8082 | ProxyApi | Spring Boot |
| 7891 | HttpListener | La propia aplicación (no es un proxy) |

Service/ProxyService.cs (versión utilizada tras las pruebas de Android):

~~~csharp
using System;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Threading.Tasks;

namespace AndroidExample.Service;

public class ProxyService
{
    private TcpListener? listener;

    public void Iniciar(int puertoLocal, string ip, int puertoRemoto)
    {
        // Una instancia por puerto; escuchar únicamente en loopback.
        if (listener != null)
            return;

        var servidor = new TcpListener(IPAddress.Loopback, puertoLocal);
        servidor.Start();
        listener = servidor;

        Console.WriteLine($"PROXY INICIADO: {puertoLocal}");

        // No capturar el contexto del hilo de la interfaz de Avalonia.
        _ = Task.Run(() => Escuchar(servidor, ip, puertoRemoto));
    }

    private async Task Escuchar(
        TcpListener servidor, string ip, int puerto)
    {
        try
        {
            while (true)
            {
                // El kernel entrega la conexión entrante de Chrome o HttpClient.
                var cliente = await servidor.AcceptTcpClientAsync();
                Console.WriteLine("PROXY: Petición recibida");
                _ = Redirigir(cliente, ip, puerto);
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine("ERROR ESCUCHAR: " + ex.Message);
        }
    }

    private async Task Redirigir(
        TcpClient cliente, string ip, int puerto)
    {
        using (cliente)
        using (var destino = new TcpClient(AddressFamily.InterNetwork))
        {
            try
            {
                cliente.NoDelay = true;
                destino.NoDelay = true;

                // Abrir una segunda conexión, esta vez al servidor remoto.
                using var timeout = new CancellationTokenSource(
                    TimeSpan.FromSeconds(10));

                Console.WriteLine($"PROXY: Conectando a {ip}:{puerto}");
                await destino.ConnectAsync(
                    IPAddress.Parse(ip), puerto, timeout.Token);
                Console.WriteLine("PROXY: CONECTADO");

                // Mantener ambas direcciones hasta que terminen.
                await Task.WhenAll(
                    Copiar(cliente, destino),
                    Copiar(destino, cliente));
            }
            catch (Exception ex)
            {
                Console.WriteLine("ERROR PROXY: " + ex);
            }
        }
    }

    private async Task Copiar(TcpClient origen, TcpClient destino)
    {
        try
        {
            // Reenviar bytes, sin interpretar HTML, cookies o JWT.
            await origen.GetStream().CopyToAsync(destino.GetStream());

            // EOF: cerrar solo la dirección de envío.
            destino.Client.Shutdown(SocketShutdown.Send);
        }
        catch
        {
            origen.Close();
            destino.Close();
            throw;
        }
    }

    public void Detener()
    {
        listener?.Stop();
        listener = null;
    }
}
~~~

En MainViewModel, utilizar dos instancias:

~~~csharp
using Avalonia.Controls;

// Dentro de MainViewModel:
private static readonly ProxyService proxyLogin = new();
private static readonly ProxyService proxyApi = new();

public MainViewModel()
{
    // El diseñador de Rider también puede ejecutar el constructor.
    // No abrir sockets ni iniciar servicios en la vista previa.
    if (Design.IsDesignMode)
        return;

    // Ejemplo: Tomcat está en el equipo Desktop y en Android es remoto.
    if (OperatingSystem.IsAndroid())
    {
        proxyLogin.Iniciar(8081, "192.168.22.150", 8081);
    }

    // Ejemplo: API remota en ambas plataformas.
    proxyApi.Iniciar(8082, "192.168.22.150", 8082);

    // Resto del constructor: servicios, datos y temporizador.
}
~~~

Sustituir la IP de ejemplo por la del servidor del alumno. Si Tomcat es remoto también desde Desktop, iniciar proxyLogin en Desktop; si Spring Boot está en localhost:8082, no iniciar proxyApi en ese equipo. Nunca abrir un proxy en un puerto que ya esté ocupado por el servicio real.

## 13. Autenticación mediante JWT

El servidor Java genera una cookie AUTH_TOKEN cuando la autenticación es correcta. En Android se utiliza el navegador externo porque el flujo de Google en WebView no está soportado.

### 13.1. Google Cloud

Para la prueba local con un cliente OAuth web:

| Campo | Valor |
|---|---|
| Origen JavaScript | http://localhost:8081 |
| URI de retorno | http://localhost:8081/google |

Google Cloud registra un cliente OAuth de tipo aplicación web y proporciona un Client ID público. No ejecuta nuestro servlet ni redirige el tráfico TCP. En login.jsp:

~~~html
<script src="https://accounts.google.com/gsi/client" async defer></script>

<div id="g_id_onload"
     data-client_id="${googleClientId}"
     data-login_uri="http://localhost:8081/google"
     data-ux_mode="redirect"
     data-auto_prompt="false"
     data-use_fedcm_for_button="false"
     data-auto_select="false">
</div>

<div class="g_id_signin"
     data-type="standard"
     data-size="large">
</div>
~~~

El JavaScript de Google crea el botón y Chrome se comunica directamente con accounts.google.com por Internet. En el retorno, Chrome hace POST a localhost:8081/google con credential (ID token) y g_csrf_token. ProxyLogin transporta la petición hasta GoogleServlet. Java verifica CSRF e identidad, busca o registra al usuario en Oracle según las reglas de cuentas y genera nuestro JWT. La respuesta establece AUTH_TOKEN (HttpOnly, SameSite=Lax) y redirige a /panel. Chrome guarda la cookie y realiza GET /panel; PanelServlet valida el JWT y devuelve el HTML generado por panel.jsp.

La configuración localhost es para desarrollo y pruebas. No incluir secretos OAuth ni claves de firma del JWT en Avalonia.

### 13.2. Retorno desde panel.jsp

~~~html
<!-- Enlace de retorno local, separado del formulario de logout -->
<a href="http://localhost:7891/retorno/">
    Volver a la aplicación
</a>
~~~

!!! warning "Retorno experimental para las prácticas"
    El código de clase prueba si Chrome entrega AUTH_TOKEN al receptor HTTP local: las cookies no se aíslan por puerto. Esto también implica que otras aplicaciones locales podrían acceder a la cookie. No es un flujo de autenticación seguro para producción. Realizar solo pruebas controladas con cuentas y datos de prueba. En producción utilizar HTTPS, un código de un solo uso vinculado al intento de autenticación mediante PKCE, y almacenamiento seguro.

### 13.3. MainView.axaml.cs (o ConfiguracionView si el login se abre desde esa página)

~~~csharp
using System;
using System.Net;
using Avalonia.Controls;
using Avalonia.SimplePreferences;

namespace AndroidExample.Views;

public partial class MainView : UserControl
{
    // Evitar que diferentes instancias abran el mismo puerto simultáneamente.
    private static bool iniciandoSesion;

    public MainView()
    {
        InitializeComponent();

        // No iniciar el login ni abrir puertos en la vista previa de Rider.
        if (Design.IsDesignMode)
            return;

        Loaded += async (_, _) =>
        {
            // Si ya hay un intento o un token, no abrir otra vez el navegador.
            if (iniciandoSesion ||
                !string.IsNullOrEmpty(Preferences.Get("token", "")))
                return;

            iniciandoSesion = true;

            try
            {
                // Escuchar antes de abrir Chrome.
                using var listener = new HttpListener();
                listener.Prefixes.Add("http://localhost:7891/retorno/");
                listener.Start();

                // Solicitar a Android abrir el navegador predeterminado.
                // El resultado indica si se ha abierto la URL, no si hay JWT.
                bool abierto = await TopLevel.GetTopLevel(this)!.Launcher
                    .LaunchUriAsync(new Uri("http://localhost:8081/login"));
                if (!abierto)
                    return;

                // Esperar sin bloquear la interfaz (dentro del límite del servicio Android).
                var context = await listener.GetContextAsync()
                    .WaitAsync(TimeSpan.FromMinutes(2));

                // Prueba de recepción de la cookie, sin mostrar su contenido.
                string? token = context.Request.Cookies["AUTH_TOKEN"]?.Value;

                if (!string.IsNullOrEmpty(token))
                {
                    // Almacenamiento experimental del proyecto de clase.
                    Preferences.Set("token", token);
                    Console.WriteLine("JWT recibido: " + token.Length);

                    if (OperatingSystem.IsAndroid())
                    {
                        // Android resuelve el IntentFilter de MainActivity.
                        context.Response.Redirect("androidexample://login");
                    }
                    else
                    {
                        // En Desktop, el usuario regresa manualmente a la app.
                        context.Response.ContentType = "text/plain; charset=utf-8";
                        byte[] mensaje = System.Text.Encoding.UTF8.GetBytes(
                            "Sesión iniciada. Puedes volver a DinoApp.");
                        context.Response.ContentLength64 = mensaje.Length;
                        await context.Response.OutputStream.WriteAsync(mensaje);
                    }
                }
                else
                {
                    context.Response.StatusCode = 400;
                    Console.WriteLine("Cookie AUTH_TOKEN ausente");
                }

                context.Response.Close();
            }
            catch (Exception ex)
            {
                Console.WriteLine("ERROR LOGIN: " + ex.Message);
            }
            finally
            {
                iniciandoSesion = false;
            }
        };
    }
}
~~~

La redirección al deep link es específica de Android y puede ser bloqueada por el navegador. El botón de retorno del panel es el que inicia la petición a 7891; LaunchUriAsync no devuelve el JWT. En Desktop se muestra un mensaje y el usuario vuelve manualmente a la ventana. No hay que abrir simultáneamente un NativeWebView mediante Interaction.Behaviors y un navegador externo.

El receptor de ejemplo no vincula criptográficamente el callback al intento de login: no debe aceptarse como mecanismo definitivo de sesión.

#### Problemas detectados en clase

| Síntoma | Causa o diagnóstico |
|---|---|
| Google se queda en gsi/transform | Comprobar si el proxy pierde acceso a la red cuando Avalonia pasa a segundo plano; el ForegroundService permitió continuar el login en las pruebas. |
| Address already in use | Comprobar el propietario del puerto con ss. Si Tomcat o Spring Boot están en el propio equipo, no abrir un proxy sobre el mismo puerto. |
| Puertos 8082 y 7891 reaparecen ocupados por dotnet | Rider puede ejecutar Avalonia.Designer.HostApp.dll. Evitar ejecutar servicios desde Design.IsDesignMode tanto en el ViewModel como en MainView. |
| Google llega al panel pero no hay JWT en Avalonia | Pulsar Volver a la aplicación antes de agotar la espera del receptor y comprobar AUTH_TOKEN en la petición a 7891. |

En Linux (Desktop):

~~~bash
sudo ss -ltnp | grep -E ':8081|:8082|:7891'
ps -eo pid,ppid,args | grep -E 'dotnet|DInos'
~~~

Si se confirma que el diseñador mantiene sockets abiertos, cerrar la vista previa de Rider o terminar el proceso de diseñador y recompilar, después de añadir las comprobaciones de Design.IsDesignMode.

En Android, para comprobar los sockets locales y los mensajes del proxy:

~~~bash
adb shell ss -ltn
adb logcat -d -s DOTNET | grep -E 'PROXY|LOGIN|SERVICIO'
~~~

adb reverse solo se utilizó para aislar el fallo. No es necesario para ejecutar la aplicación con el proxy. No es necesario desactivar el freezer de Android.



### 13.4. Service/JwtService.cs

~~~csharp
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using Avalonia.SimplePreferences;

namespace AndroidExample.Service;

public class JwtService
{
    public string? ObtenerDato(string campo)
    {
        // Leer el JWT previamente almacenado.
        string token = Preferences.Get("token", "");
        var handler = new JwtSecurityTokenHandler();

        if (!handler.CanReadToken(token))
            return null;

        // Decodificar los claims, sin verificar la firma.
        var jwt = handler.ReadJwtToken(token);

        return jwt.Claims.FirstOrDefault(c => c.Type == campo)?.Value;
    }
}
~~~

~~~csharp
// Información para mostrar en la interfaz.
JwtService jwt = new();
string? usuario = jwt.ObtenerDato("sub");
string? rol = jwt.ObtenerDato("rol");
~~~

El servidor es responsable de autorizar las operaciones. Un claim leído localmente no demuestra por sí solo la identidad del usuario.

## 14. Incorporar el JWT a Shiny

Service/Shiny/JwtHandler.cs:

~~~csharp
using System.Net.Http;
using System.Net.Http.Headers;
using System.Threading;
using System.Threading.Tasks;
using Avalonia.SimplePreferences;

namespace AndroidExample.Service.Shiny;

public class JwtHandler : DelegatingHandler
{
    protected override Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request, CancellationToken cancellationToken)
    {
        // Leer el token actual en cada petición, no al crear el servicio.
        string token = Preferences.Get("token", "");

        if (!string.IsNullOrEmpty(token))
            request.Headers.Authorization =
                new AuthenticationHeaderValue("Bearer", token);

        // Continuar con el envío HTTP.
        return base.SendAsync(request, cancellationToken);
    }
}
~~~

## 15. Consultar PostgreSQL

Service/PostgresService.cs:

~~~csharp
using System;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Threading.Tasks;
using AndroidExample.Models;
using Avalonia.Collections;
using Avalonia.SimplePreferences;

namespace AndroidExample.Service;

public class PostgresService
{
    private string url = "http://127.0.0.1:8082";

    public async Task<AvaloniaList<Dinosaurio>> ObtenerDinosauriosAsync()
    {
        string token = Preferences.Get("token", "");

        // No interpretar una sesión ausente como una lista remota vacía.
        if (string.IsNullOrEmpty(token))
            throw new InvalidOperationException("No has iniciado sesión");

        using HttpClient cliente = new();

        // La API REST recibe el JWT en la cabecera Authorization.
        cliente.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", token);

        // Obtener y deserializar los registros de PostgreSQL.
        return await cliente.GetFromJsonAsync<AvaloniaList<Dinosaurio>>(
            url + "/api/dinosaurios")
            ?? throw new InvalidOperationException("Respuesta vacía");
    }
}
~~~

## 16. Enviar cambios locales

En MainViewModel.cs necesitamos los servicios y la cola:

~~~csharp
using Shiny.Data.Sync;
using Shiny.Hosting;

// Dentro de MainViewModel:
private readonly IDataSyncManager sync = Host.GetService<IDataSyncManager>();
private SQLiteService sqlite = new();
private PostgresService _postgresService = new();
~~~

Las operaciones locales se ejecutan primero en SQLite y después se añaden a la cola de Shiny:

~~~csharp
// Insertar.
sqlite.Insertar(Formulario);
await sync.Queue(SyncVerb.Create, Formulario);

// Actualizar.
sqlite.Actualizar(Formulario);
await sync.Queue(SyncVerb.Update, Formulario);

// Eliminar.
sqlite.Eliminar(dinosaurio);
await sync.Queue(SyncVerb.Delete, dinosaurio);
~~~

Consultar la cola desde un comando MVVM:

~~~csharp
[RelayCommand]
private async Task VerPendientes()
{
    // Mostrar las operaciones que todavía están pendientes.
    var pendientes = await sync.GetPending();

    foreach (var pendiente in pendientes)
        Console.WriteLine(pendiente);
}
~~~

Estas operaciones son fragmentos para integrar en los comandos CRUD ya existentes, no un bloque que se deba ejecutar completo.

## 17. Descargar los cambios remotos

El método Importar de SQLiteService (apartado 7) permite incorporar las altas y modificaciones recibidas. Para mostrar la lista del servidor por separado:

~~~csharp
[ObservableProperty]
private AvaloniaList<Dinosaurio> _dinosauriosRemotos = new();

[RelayCommand]
private async Task ObtenerDesdePostgres()
{
    try
    {
        // No sustituir la lista si el servidor responde con un error.
        DinosauriosRemotos = await _postgresService.ObtenerDinosauriosAsync();
    }
    catch (Exception ex)
    {
        Estado = ex.Message;
    }
}
~~~

## 18. Sincronización automática

En MainViewModel.cs:

~~~csharp
private bool sincronizando;
private readonly DispatcherTimer timerSync = new();

// En el constructor, después de iniciar los proxies y cargar SQLite:
timerSync.Interval = TimeSpan.FromSeconds(5);
timerSync.Tick += async (_, _) => await Sincronizar();
timerSync.Start();
~~~

~~~csharp
[RelayCommand]
private async Task Sincronizar()
{
    // Evitar llamadas simultáneas y peticiones sin sesión.
    if (sincronizando ||
        string.IsNullOrEmpty(Preferences.Get("token", "")))
        return;

    sincronizando = true;

    try
    {
        // Iniciar el gestor que envía las operaciones pendientes.
        if (sync is HttpClientDataSyncManager manager)
            manager.Start();

        // No importar datos remotos mientras existan cambios locales pendientes.
        if ((await sync.GetPending()).Any())
            return;

        var dinosaurios = await _postgresService.ObtenerDinosauriosAsync();

        // Puede haberse añadido una operación durante la descarga.
        if ((await sync.GetPending()).Any())
            return;

        sqlite.Importar(dinosaurios);
        RefrescarLista();
    }
    catch (HttpRequestException)
    {
        // Si el servidor no responde, conservar SQLite.
    }
    catch (Exception ex)
    {
        Console.WriteLine(ex.Message);
    }
    finally
    {
        // Permitir la siguiente ejecución del temporizador.
        sincronizando = false;
    }
}

private void RefrescarLista()
{
    // No interrumpir una edición en curso.
    if (DinosaurioSeleccionado != null)
        return;

    Dinosaurios.Clear();
    Dinosaurios.AddRange(sqlite.ObtenerTodos());
}

[RelayCommand]
private void CerrarSesion()
{
    // Elimina la sesión local, no la cookie existente en Chrome.
    Preferences.Set("token", "");
    DinosauriosRemotos.Clear();
    Estado = "Sesión cerrada";
}
~~~

Los fragmentos anteriores se integran en MainViewModel junto con el formulario, la colección Dinosaurios, las propiedades observables y los comandos CRUD. Añadir los using correspondientes: System, System.Linq, System.Net.Http, System.Threading.Tasks, Avalonia.Collections, Avalonia.SimplePreferences, Avalonia.Threading, CommunityToolkit.Mvvm.ComponentModel, CommunityToolkit.Mvvm.Input y los namespaces propios.

!!! note "Alcance de la implementación"
    La guía reproduce la arquitectura y las versiones del proyecto de clase, con comentarios y limpieza de dependencias ajenas. El servicio en primer plano permitió continuar la autenticación en Android en las pruebas de clase; el flujo de retorno por cookie sigue siendo experimental y debe verificarse en cada instalación. La caducidad y renovación del token, el aislamiento de sesiones y de colas por usuario, las bajas remotas y la atomicidad entre la escritura SQLite y la cola de Shiny requieren trabajo adicional. No se ha compilado ni probado esta adaptación completa.
