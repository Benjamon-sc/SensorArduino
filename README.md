# Plataforma Web Dashboard BroteConnect para ESP32-S3

Dashboard integral desarrollado con **Angular**, **Node.js**, **EMQX** y **ESP32-S3** para monitorear sensores ambientales en tiempo real (DHT22 para temperatura/humedad y sensor analógico de humedad de suelo), calcular el Déficit de Presión de Vapor (VPD), gestionar perfiles de cultivo, visualizar la cámara en vivo (streaming MJPEG, capturas bajo demanda y galería diaria), administrar telemetría MQTT de alto rendimiento y enviar alertas automáticas y fotos a **Telegram**.

---

## Arquitectura del Sistema

```
                   +------------------------+
                   |    ESP32-S3 Board      |
                   |     (Sensores.ino)     |
                   |  IP: 192.168.1.X:80    |
                   +-----------+------------+
                               |
       +-----------------------+------------------------+
       | (HTTP Rest :80)       | (MQTT Pub :1883)       | (HTTPS :443)
       v                       v                        v
+--------------+     +-------------------+     +------------------+
|  EndPoints   |     |    EMQX Broker    |     |  Telegram API    |
|  HTTP Locales|     | (Podman / Docker) |     | (Alertas y Fotos)|
|  /api/sensors|     |  :1883 (TCP MQTT) |     +------------------+
|  /api/capture|     |  :8083 (WS MQTT)  |
|  /api/stream |     |  :18083 (Web UI)  |
+--------------+     +---------+---------+
                               | (Sub: esp32/sensors)
                     +---------v---------+
                     |  Backend Node.js  |
                     |   (Puerto 3000)   |
                     | Ingesta, WS, Auth |
                     +---------+---------+
                               | WebSocket (:3000/ws) + REST
                     +---------v---------+
                     |  Frontend Angular |
                     |   (Puerto 4200)   |
                     |  Interfaz Soft-Aero|
                     +-------------------+
```

> [!IMPORTANT]
> **Diferencia entre `127.0.0.1` y la IP del ESP32:**
> * **`127.0.0.1`**: Corre en tu computadora para el backend (`:3000`), Angular (`:4200`) y el dashboard de EMQX (`:18083`).
> * **El ESP32**: Tiene su propia dirección IP asignada por tu router Wi-Fi (por ejemplo `http://192.168.1.58`). El microcontrolador **no** corre en `127.0.0.1`.

---

## Requisitos Previos

* **Node.js** (v18 o superior) y **npm**.
* **Podman** o **Docker** para ejecutar el broker EMQX.
* **Arduino IDE** con soporte para ESP32 (Espressif v3.x).
* Librerías requeridas en Arduino IDE:
  * `DHT sensor library` (Adafruit)
  * `PubSubClient` (Nick O'Leary)
  * `WiFiClientSecure` y `esp_camera` (incluidas en el core ESP32).

---

## Guía de Inicio Rápido

### Paso 1: Levantar el Broker EMQX (MQTT)

El proyecto incluye un script de gestión automatizado compatible tanto con **Podman** (nativo en Fedora) como con **Docker**:

```bash
./emqx.sh start
```

* **Panel de Control Web de EMQX:** [http://127.0.0.1:18083/](http://127.0.0.1:18083/)
  *(Usuario inicial: `admin`, Clave: `public`)*
* **Consultar estado:** `./emqx.sh status`
* **Ver registros en vivo:** `./emqx.sh logs`
* **Detener el broker:** `./emqx.sh stop`

*(Alternativamente, si tienes `docker-compose` o `podman-compose`, puedes ejecutar `docker compose up -d`).*

---

### Paso 2: Configurar y Flashear el ESP32

1. Copia la plantilla de credenciales si aún no lo has hecho:
   ```bash
   cp secrets.example.h secrets.h
   ```
2. Abre `Sensores.ino` en el **Arduino IDE** y verifica en `secrets.h` tus credenciales Wi-Fi, tokens de Ubidots/Telegram y la configuración de Lightsail si aplica.
3. En `Sensores.ino`, confirma que la IP del broker apunte a la IP de tu PC en la red Wi-Fi:
   *(Puedes obtener la IP de tu PC ejecutando `ip -4 route get 1.1.1.1 | awk '{print $7}'`)*
   ```cpp
   #define ENABLE_LOCAL_MQTT true
   const char *LOCAL_MQTT_SERVER = "192.168.1.28"; // IP local de tu PC
   const int   LOCAL_MQTT_PORT   = 1883;
   ```
4. Selecciona tu placa (ej: `ESP32S3 Dev Module`), activa `OPI PSRAM` si aplica, compila y sube el firmware.
5. Abre el **Monitor Serie** (115200 baudios) para verificar la conexión Wi-Fi y la conexión a EMQX (`esp32/sensors`).

---

### Paso 3: Iniciar Backend y Frontend

En la raíz del proyecto, ejecuta el script de arranque global:

```bash
./start.sh
```

> [!TIP]
> Si la IP de tu ESP32 cambió, puedes pasarla como parámetro:
> ```bash
> ./start.sh 192.168.1.80
> ```

El script iniciará el backend en el puerto `3000` y el frontend en el puerto `4200`. Para detener ambos, presiona `Ctrl + C`.

---

### Paso 4: Acceder al Dashboard e Iniciar Sesión

Ingresa desde tu navegador a:
* **`http://localhost:4200`** (entorno de desarrollo Angular) o **`http://localhost:3000`** (servidor unificado con compilación estática).

El acceso al dashboard está protegido por autenticación local mediante sesión:
* **Usuario inicial:** `admin`
* **Contraseña inicial:** `brote2026`

Las cuentas se almacenan localmente en `dashboard/data/users.json` (ignorado por Git) con contraseñas cifradas (`scrypt` + salt). Puedes administrar usuarios desde la carpeta `dashboard/` sin reiniciar el servidor (ver `dashboard/USUARIOS_LOCAL.md`):

```bash
cd dashboard
node manage-users.js list
node manage-users.js set <usuario> <contraseña>
node manage-users.js delete <usuario>
```

---

## Guía de Uso y Publicación con EMQX (MQTT Local)

### 1. Entendiendo la Arquitectura (Local vs Nube)
* **Broker EMQX Local (`http://127.0.0.1:18083`):** Corre en tu máquina personal. Cuando publicas en este broker, los datos viajan a tu servidor local (`http://localhost:3000` / `4200`).
* **Servidor en la Nube (`CLOUD_MODE=true`):** La instancia en AWS Lightsail recibe datos y capturas de forma directa mediante **HTTP POST (Push)** desde el ESP32 (`/api/sensors/data` y `/api/camera/upload`), autenticados por `API_KEY`.

### 2. Pasos para Iniciar Ambos Servicios Locales
Para que el dashboard local reciba y grafique los datos de EMQX, ambos servicios deben estar corriendo simultáneamente:

1. **Iniciar el Broker EMQX:**
   ```bash
   ./emqx.sh start
   ```
   *(Verifica con `./emqx.sh status` que el contenedor esté corriendo).*
2. **Iniciar el Backend y Frontend del Dashboard:**
   ```bash
   ./start.sh
   ```
   *(O solo el backend unificado: `cd dashboard && npm start`).*

### 3. Pasos para Publicar Datos a EMQX

#### Opción A: Desde el Panel Web de EMQX (Recomendado para pruebas rápidas)
1. Abre en tu navegador: [http://127.0.0.1:18083](http://127.0.0.1:18083) (Usuario: `admin`, Clave: `public`).
2. En el menú lateral izquierdo, haz clic en **Diagnóstico** -> **Cliente WebSocket**.
3. Haz clic en el botón **Conectar** (establece conexión al puerto local `8083/mqtt`).
4. En el panel inferior **Publicar**, completa los siguientes campos:
   * **Tema (Topic):** `esp32/sensors`
   * **QoS:** `0`
   * **Carga útil (Payload JSON):**
     ```json
     {"temperatura": 26.3, "humedad": 58.0, "humedad_suelo": 50}
     ```
5. Presiona **Publicar**.
6. Abre [http://localhost:3000](http://localhost:3000) o [http://localhost:4200](http://localhost:4200) y verás la tarjeta de sensores y los gráficos actualizarse al instante.

#### Opción B: Desde la Terminal (CLI rápido con Node.js)
Desde la raíz del proyecto, ejecuta una publicación en un solo comando:
```bash
node -e "const mqtt = require('./dashboard/node_modules/mqtt'); const client = mqtt.connect('mqtt://localhost:1883'); client.on('connect', () => { client.publish('esp32/sensors', JSON.stringify({temperatura: 25.4, humedad: 60.1, humedad_suelo: 52}), () => { console.log('Publicado en EMQX'); client.end(); }); });"
```

#### Opción C: Desde el Microcontrolador ESP32
En `Sensores.ino`, asegura:
1. `#define ENABLE_LOCAL_MQTT true`
2. `LOCAL_MQTT_SERVER = "<IP_DE_TU_PC>"` (puerto `1883`).
El ESP32 publicará automáticamente en el tema `esp32/sensors` cada `SENSOR_INTERVAL` (por defecto cada 5 segundos).

---

## Descarga de Historial de Sensores (.xlsx y .csv)

El dashboard cuenta con un módulo de persistencia continua en disco (`dashboard/data/sensor_history.csv`) y descarga filtrada:
* **Ubicación:** En la cabecera de la sección **Historial de Sensores** del dashboard web.
* **Formatos soportados:**
  * **Excel (`.xlsx`):** Generado dinámicamente mediante `exceljs` con formato de tabla, encabezados estilizados y colores condicionales según estado (respaldo automático a CSV si `exceljs` no está disponible).
  * **CSV (`.csv`):** Optimizado para Excel, PowerBI o Python.
* **Rangos seleccionables:**
  * Último mes (30 días)
  * Últimos 3 meses (90 días) *(por defecto)*
  * Últimos 6 meses (180 días)
  * Último año (365 días)
* **Endpoint REST directo:**
  ```http
  GET /api/history/download?months=3
  ```

---

## Intervalos y Frecuencias Configurables

Todos los intervalos están expresados en **milisegundos** (`1000 ms = 1 segundo`):

### 1. Frecuencia de publicación MQTT local y Ubidots
* **Archivo:** `Sensores.ino`
* **Código:**
  ```cpp
  const unsigned long SENSOR_INTERVAL = 5000;  // Publicar cada 5 s
  ```
  > [!WARNING]
  > El sensor DHT22 requiere al menos **2 segundos** entre lecturas para estabilizarse. No fijes `SENSOR_INTERVAL` por debajo de `2000`.

### 2. Frecuencia de envío de fotos a Telegram y subida a nube
* **Archivo:** `Sensores.ino`
* **Código:**
  ```cpp
  const unsigned long PHOTO_INTERVAL      = 60000;  // Enviar foto a Telegram cada 60 s
  const unsigned long CAM_UPLOAD_INTERVAL = 10000;  // Refrescar foto en la web cada 10 s
  ```

### 3. Frecuencia de polling HTTP de respaldo (Fallback)
* **Archivo:** `dashboard/server.js`
* **Código:** Si EMQX no estuviera disponible en modo local, Node.js conmuta a HTTP polling cada `3000 ms`.

### 4. Fluidez / FPS del Stream de la Cámara
* **Archivo:** `Sensores.ino` (función `handleStream`)
* **Código:** `delay(100);` (~10 FPS). Cambia a `delay(50);` para ~20 FPS.

---

## Características del Dashboard

| Módulo | Descripción |
|---|---|
| **Broker EMQX** | Mensajería MQTT distribuida en tiempo real (`esp32/sensors`) con panel web de métricas. |
| **Temperatura (DHT22)** | Lectura continua en °C (GPIO 14) con indicador visual de rangos. |
| **Humedad Ambiental (DHT22)** | Porcentaje de humedad relativa del ambiente. |
| **Humedad de Suelo** | Lectura analógica calibrada en porcentaje (GPIO 1 / ADC1, de 0% seco a 100% húmedo). |
| **Monitoreo de VPD** | Cálculo y seguimiento en tiempo real del Déficit de Presión de Vapor (kPa) respecto al rango ideal del cultivo. |
| **Perfiles de Cultivo** | Perfiles preconfigurados (Pitahaya, Orquídea Phalaenopsis, Monstera, Maracuyá, Carnívora) y perfil personalizado con nombre editable y umbrales propios. |
| **Cámara ESP32** | Transmisión en vivo MJPEG, captura bajo demanda y galería de capturas diarias (`/api/camera/daily`). |
| **Gráficos Históricos** | Curvas evolutivas en tiempo real impulsadas por Chart.js con líneas de rango máximo/mínimo y resumen diario de 24 horas. |
| **Asistente Burbuja** | Asistente interactivo consciente del estado de los sensores y del cultivo seleccionado, con recomendaciones amigables para principiantes y preguntas frecuentes. |
| **Alertas Automáticas** | Avisos en tiempo real cuando los valores superan los límites configurados. |
| **Panel de Ajustes** | Modificación dinámica de umbrales protegida por sesión de usuario. |
| **Interfaz Soft-Aero** | Diseño visual estilo Frutiger Aero con modal de inicio de sesión estilo Windows 7 y reproductor de audio ambiental en bucle (`frutiger-aero.mp3`). |
| **Bot de Telegram** | Envío automático de fotos capturadas y alertas al chat ID configurado. |
| **Soporte Ubidots** | Envío telemétrico simultáneo a Ubidots Industrial. |

---

## Diagnóstico y Pruebas Rápidas

* **Consultar estado del contenedor EMQX:**
  ```bash
  ./emqx.sh status
  ```
* **Probar API directa del ESP32:**
  ```bash
  curl http://192.168.1.58/api/sensors
  ```
* **Verificar estado del backend (requiere sesión iniciada):**
  ```bash
  curl http://localhost:3000/api/status
  ```

---

## Despliegue Seguro en AWS Lightsail (Protección de Ancho de Banda)

Si despliegas este proyecto en una instancia de **Amazon Lightsail**, sigue estas directivas para evitar consumo imprevisto de datos (*Egress*):

1. **Variables de Entorno en el Servidor (`.env`):**
   ```env
   PORT=3000
   CLOUD_MODE=true
   API_KEY=tu_clave_secreta_aqui
   MQTT_BROKER=mqtt://localhost:1883
   MAX_STREAM_CLIENTS=3
   MAX_STREAM_MINUTES=10
   ```
2. **Reverse Proxy Seguro con Nginx:**
   Utiliza la configuración optimizada en `nginx.conf`, la cual implementa compresión Gzip, límites de tasa (*rate limiting* de 15 req/s) y timeout forzado para streams huérfanos.
3. **Firewall Perimetral:**
   Permite únicamente puertos `22` (SSH), `80` (HTTP) y `443` (HTTPS). Los puertos `3000`, `1883` y `18083` deben mantenerse inaccesibles al público exterior.
