# Documentación Técnica: BroteConnect

Sistema IoT Inteligente de Monitoreo Botánico

**Integrantes:** Tomás Sepúlveda, Benjamín Saavedra y Ammylee Salamanca
**Universidad Católica de Temuco · Programación Robótica (TINF1121V)**
**Fecha:** 27 de noviembre de 2026

## Contenido

1. [Propósito del proyecto](#1--propósito-del-proyecto)
2. [Versión y enlaces](#2--versión-y-enlaces)
3. [Arquitectura del sistema](#3--arquitectura-del-sistema)
4. [Componentes y conexiones](#4--componentes-y-conexiones)
5. [Requisitos del software](#5--requisitos-del-software)
6. [Configuración y ejecución](#6--configuración-y-ejecución)
7. [Lógica del programa](#7--lógica-del-programa)
8. [Escenario de demostración](#8--escenario-de-demostración)
9. [Pruebas funcionales y mejora aplicada](#9--pruebas-funcionales-y-mejora-aplicada)

---

## 1.- Propósito del proyecto

BroteConnect es un sistema IoT que permite monitorear a distancia el estado de una planta, ya sea de interior o exterior. Para ello, mide variables como la humedad del suelo, la temperatura y la humedad del aire. Además, incorpora una cámara para tomar fotografías y complementar la información obtenida por los sensores. Todos estos datos se envían a un panel web alojado en Amazon mediante DuckDNS y a un bot de Telegram, permitiendo que la persona encargada del cuidado pueda conocer lo que ocurre con su planta desde cualquier lugar, incluso cuando se encuentra fuera de casa o de viaje durante varios días.

El problema que busca resolver es la falta de datos objetivos sobre el riego y las condiciones ambientales de las plantas. Por ejemplo, una persona puede regar durante la mañana, pero al mediodía la temperatura puede aumentar hasta los 29 °C y provocar que el sustrato se seque. Si recién revisa la planta durante la noche, podría encontrarla marchitada. Con BroteConnect, esta situación puede detectarse oportunamente, ya que el sistema compara las mediciones obtenidas con umbrales establecidos y genera una alerta cuando identifica condiciones que requieren atención.

Los usuarios objetivo son aficionados al cuidado de plantas exóticas, como una diseñadora que viaja frecuentemente y necesita supervisar sus plantas a distancia. También está dirigido a pequeños productores de hierbas o microgreens que necesiten monitorear sus cultivos y contar con un historial propio de las condiciones registradas.

### 1.1.- Criterio de éxito del prototipo

El prototipo funciona si se cumplen los siguientes cinco puntos:

1. **Lectura:** el ESP32-S3 mide la temperatura, la humedad del aire y la humedad del suelo.
2. **Regla:** el programa compara la humedad del suelo con el umbral configurado.
3. **Acción:** el dispositivo publica los datos y toma una foto con una cámara OV2640.
4. **Envío:** los datos llegan al servidor y la foto llega a Telegram y al sitio web alojado en Amazon Lightsail.
5. **Dashboard:** el panel web muestra los valores en vivo de la planta, genera alertas y guarda cualquier alteración en un historial.

## 2.- Versión y enlaces

| Recurso | Enlace o ubicación |
|---|---|
| Repositorio del código | https://github.com/Benjamon-sc/SensorArduino |
| Web (dashboard en la nube) | http://18.226.105.167/ - http://broteconnect.duckdns.org/ |
| Rama y versión actual | https://github.com/Benjamon-sc/SensorArduino/tree/rama-desarrollo (20-11-2026) |
| Firmware ESP32-S3 | `Sensores.ino` (raíz del repositorio) |
| Servidor (backend) | `dashboard/server.js` |
| Dashboard (frontend) | `dashboard-app/src/app/` (componentes de tarjetas, gráficos, alertas y ajustes) |
| Configuración del servidor web | `nginx.conf`, `docker-compose.yml`, `emqx.sh`, `start.sh` |
| Tablero de Trello | https://trello.com/invite/b/6afb92c79fee3005f2fd349d/ATTI7195a0db61431c3bc72cf375cec98945E41CBA93/broteconnect |

## 3.- Arquitectura del sistema

El sistema sigue el esquema de entrada, proceso, salida y datos. La siguiente figura muestra cómo viajan la información y las fotos desde la maceta hasta la persona usuaria.

![Arquitectura de BroteConnect](docs/img/arquitectura.png)

*Figura 1. Arquitectura de BroteConnect.*

**Entrada:** el sensor DHT22 obtiene las mediciones de temperatura y humedad del aire, mientras que el sensor capacitivo del suelo entrega un valor analógico que el programa convierte a un porcentaje de humedad. Por su parte, la cámara OV2640 captura fotografías de la planta para complementar los datos recopilados.

**Proceso:** el ESP32-S3 ejecuta el programa `Sensores.ino`, encargado de leer los sensores, organizar las mediciones en un mensaje con formato JSON y enviarlo al servidor. El backend desarrollado en Node.js recibe los datos y comprueba si se superan los umbrales establecidos, generando alertas cuando corresponde.

**Salida:** el dashboard desarrollado en Angular presenta la información mediante tarjetas, gráficos y alertas en tiempo real. El bot de Telegram recibe una fotografía de la planta cada 60 segundos. Además, Ubidots recibe una copia de la telemetría como respaldo. Amazon Lightsail proporciona el alojamiento web necesario para acceder al sistema desde un navegador.

**Datos:** cada lectura se almacena en el archivo `sensor_history.csv` del servidor, permitiendo conservar un historial de las mediciones. Desde el dashboard, el usuario puede descargar estos registros en formato `.csv` o `.xlsx`, sin un límite de retención establecido.

**Comunicación:** el ESP32-S3 utiliza dos vías para enviar información al servidor. La primera es mediante MQTT, conectándose al broker EMQX y publicando los datos en el tema `esp32/sensors`, al cual se suscribe el backend. La segunda vía utiliza solicitudes HTTP POST directamente hacia la instancia de Amazon Lightsail: `/api/sensors/data` para enviar las mediciones y `/api/camera/upload` para las fotografías. Ambos mecanismos terminan procesando la información mediante la misma función del servidor, denominada `processSensorData`.

## 4.- Componentes y conexiones

| Componente | Función | Conexión | Estado |
|---|---|---|---|
| Placa ESP32-S3 | Microcontrolador con Wi-Fi. Lee los sensores, toma fotos y envía los datos a la nube. | Alimentación de 5 V por cable USB | Probada con el firmware |
| Sensor DHT22 | Temperatura y humedad del aire | GPIO 14 (digital), 3,3 V | Probado en ambiente y en refrigerador |
| Sensor capacitivo de suelo v2.0 | Humedad del sustrato. No se corroe con el agua ni con posibles fertilizantes aplicados. | GPIO 1 (entrada analógica ADC1), 3,3 V | Calibrado en terreno seco y húmedo |
| Cámara OV2640 | Foto de la planta a resolución 640x480 | Conectada a la placa; pines definidos en `board_config.h` y `camera_pins.h` | Captura funcional |
| Protoboard y cables | Unir los sensores a la placa | 3,3 V, GND y señal de cada sensor | En uso |

Los pines GPIO 4 y GPIO 5 no se pueden usar para los sensores porque la cámara los ocupa para su comunicación interna (SIOD y SIOC). Por eso, en la versión final el DHT22 está en el GPIO 14.

![Prototipo armado](docs/img/prototipo.png)

*Figura 2. Prototipo armado con la placa, el DHT22 y el sensor de suelo.*

## 5.- Requisitos del software

| Herramienta | Versión o detalle | Uso |
|---|---|---|
| Arduino IDE con soporte ESP32-S3 | Core de Espressif 3.x. Placa ESP32-S3 Dev Module, con OPI PSRAM activada cuando corresponde. | Compilar y cargar el firmware en el ESP32-S3 |
| Librerías de Arduino | DHT sensor library (Adafruit), PubSubClient, WiFiClientSecure, HTTPClient, WebServer y `esp_camera`. Las últimas cuatro vienen incluidas en el core. | Gestionar los sensores, la comunicación MQTT, las conexiones HTTPS y la cámara |
| Node.js y npm | Node.js 18 o superior | Ejecutar el backend y gestionar las dependencias del proyecto |
| Dependencias del backend | Express 5, MQTT 5, ws 8, CORS y ExcelJS | API, comunicación MQTT, WebSocket y exportación de datos a Excel |
| Dependencias del frontend | Angular 22 y Chart.js 4 | Dashboard y gráficos |
| Docker o Podman | Imagen `emqx/emqx:5.8.0` | Ejecutar el broker MQTT EMQX mediante contenedores |
| Nginx | Configuración definida en `nginx.conf` | Actuar como proxy para el servicio alojado en Amazon Lightsail |
| Cuentas externas | Bot de Telegram (token y chat ID), Ubidots (token), IP de la instancia Lightsail y API Key | Integración con servicios externos. Las credenciales se almacenan en `secrets.h` |

## 6.- Configuración y ejecución

### 6.1.- Preparación

Antes de ejecutar BroteConnect, es necesario preparar el entorno de desarrollo, configurar las credenciales y establecer la comunicación entre el ESP32-S3 y el servidor. Para ello, se deben seguir los siguientes pasos:

1. **Clonar el repositorio:** descargar el código fuente del proyecto y cambiar a la rama correspondiente a la versión evaluada.

   ```bash
   git clone https://github.com/Benjamon-sc/SensorArduino.git
   cd SensorArduino
   git checkout rama-desarrollo
   ```

2. **Iniciar el broker EMQX:** ejecutar el script `emqx.sh` para levantar el servicio utilizando Podman o Docker, según cuál esté instalado en el equipo.

   ```bash
   ./emqx.sh start
   ./emqx.sh status
   ```

   El panel de administración de EMQX estará disponible en http://127.0.0.1:18083. Las credenciales iniciales son `admin` y `public`. Se recomienda cambiarlas si el broker estará expuesto a otras redes.

3. **Configurar las credenciales:** crear el archivo `secrets.h` a partir de la plantilla proporcionada y completar los datos necesarios para la conexión Wi-Fi, Ubidots, Telegram y Amazon Lightsail.

   ```bash
   cp secrets.example.h secrets.h
   ```

4. **Configurar el firmware:** abrir el archivo `Sensores.ino` en Arduino IDE y modificar la variable `LOCAL_MQTT_SERVER`, indicando la dirección IP del computador donde se encuentra ejecutándose EMQX y utilizando el puerto 1883.

5. **Compilar y cargar el firmware:** seleccionar la placa correspondiente, compilar el programa y cargarlo en el ESP32-S3. Luego, abrir el monitor serie a 115200 baudios para comprobar que el dispositivo obtiene una dirección IP y establece correctamente la conexión con MQTT.

6. **Preparar el servidor y el dashboard:** instalar las dependencias necesarias para el backend y el frontend.

   ```bash
   cd dashboard
   cp .env.example .env
   npm install

   cd ../dashboard-app
   npm install
   ```

Con estos pasos queda preparado el entorno inicial para ejecutar los componentes principales de BroteConnect: el firmware del ESP32-S3, el broker MQTT, el backend y el dashboard web.

### 6.2.- Ejecución y verificación

Una vez preparado el entorno, se pueden iniciar el backend y el frontend desde la raíz del proyecto mediante un único comando. El backend se ejecuta en el puerto 3000 y el dashboard en el puerto 4200. También es posible indicar la dirección IP del ESP32-S3 como parámetro:

```bash
./start.sh 192.168.1.80
```

Cuando ambos servicios estén iniciados, se debe abrir http://localhost:4200 en el navegador para acceder al dashboard y comprobar el funcionamiento del sistema.

Para verificar que los componentes se comunican correctamente, se pueden realizar las siguientes comprobaciones:

- **Monitor serie:** debe mostrar el mensaje `Publicado en MQTT local` cada 5 segundos, confirmando que el ESP32-S3 está enviando mediciones al broker.
- **Estado del backend:** al ejecutar `curl http://localhost:3000/api/status` debe devolver una respuesta con el estado del servidor.
- **Dashboard:** las tarjetas y los gráficos deben actualizar sus valores automáticamente, sin necesidad de recargar la página.
- **Prueba sin la placa:** también es posible verificar la recepción de datos sin conectar físicamente el ESP32-S3. Para ello, se puede publicar un mensaje de prueba en el tema `esp32/sensors` desde el panel de EMQX, en el menú Diagnóstico y la opción Cliente WebSocket.

El mensaje JSON de prueba es:

```json
{
  "temperatura": 26.3,
  "humedad": 58.0,
  "humedad_suelo": 50
}
```

De esta manera, se puede comprobar la comunicación entre MQTT, el backend y el dashboard incluso cuando no se dispone de la placa física.

> **Nota:** los scripts `.sh` requieren Linux, macOS o una terminal compatible, como Git Bash o WSL en Windows.

### 6.3.- Despliegue en AWS Lightsail

- **Configurar el entorno del servidor:** crear el archivo `.env` y establecer los parámetros necesarios para el funcionamiento en la nube: `CLOUD_MODE=true`, una `API_KEY` propia, `MQTT_BROKER=mqtt://localhost:1883`, `MAX_STREAM_CLIENTS=3` y `MAX_STREAM_MINUTES=10`.
- **Instalar y configurar Nginx:** instalar el servicio y aplicar la configuración definida en el archivo `nginx.conf`, para gestionar el acceso al sistema desde el servidor.
- **Configurar el firewall:** permitir únicamente los puertos 22, 80 y 443 para las conexiones externas. Los puertos 3000, 1883 y 18083 deben permanecer cerrados al acceso público, evitando exponer directamente el backend y el broker MQTT.
- **Actualizar las direcciones de conexión:** en el archivo `secrets.h`, configurar `SECRET_LIGHTSAIL_API_URL` y `SECRET_LIGHTSAIL_CAM_URL` con la dirección IP de la instancia de Amazon Lightsail. Ambas direcciones deben utilizar la misma API Key definida en el archivo `.env` del servidor.

## 7.- Lógica del programa

Esta sección explica qué hace cada parte del código y relaciona el comportamiento del prototipo con la función que lo produce.

### 7.1.- Firmware (`Sensores.ino`)

| Función | ¿Qué hace? |
|---|---|
| `setup()` | Inicializa los componentes del dispositivo: puerto serie, sensor DHT22 y cámara. También establece la conexión Wi-Fi, inicia el servidor HTTP local y configura los clientes MQTT. Si ocurre un error al inicializar la cámara, espera 5 segundos y reinicia el ESP32-S3. |
| `loop()` | Ejecuta el ciclo principal del programa. Comprueba la conexión Wi-Fi, intenta reconectar MQTT cuando es necesario y utiliza `millis()` para ejecutar las tareas según sus intervalos: lectura de sensores cada 5 segundos, envío de fotografías a Telegram cada 60 segundos y actualización de fotografías para la web cada 10 segundos. |
| `readSensors()` | Obtiene las mediciones del DHT22 y toma 10 muestras del sensor de humedad del suelo para reducir el ruido en las lecturas. Convierte el valor analógico a un porcentaje mediante `map()`, utilizando 2617 como referencia de suelo seco (0 %) y 1200 como referencia de suelo húmedo (100 %). El resultado se limita al rango de 0 a 100 %. |
| `publishSensors()` | Construye un mensaje JSON con la temperatura, la humedad del aire y la humedad del suelo. Luego publica los datos en Ubidots, en el broker MQTT local mediante el tema `esp32/sensors` y mediante una solicitud HTTP POST hacia Amazon Lightsail. |
| `reconnectMQTT()` y `reconnectLocalMQTT()` | Gestionan los intentos de reconexión con los servicios MQTT cuando se pierde la conexión. Realizan nuevos intentos cada 5 segundos sin bloquear la ejecución del resto del programa. |
| `sendPhotoToTelegram()` | Comprueba que exista memoria suficiente, captura una fotografía y la envía al servidor Lightsail y a Telegram mediante HTTPS, transmitiendo la imagen en bloques de 1 KB. |
| `uploadPhotoToLightsail()` y `captureAndUploadToLightsail()` | Se encargan de capturar y enviar fotografías en formato JPEG al servidor, utilizando la API Key correspondiente para mantener actualizada la imagen mostrada en el dashboard. |
| `handleSensors()`, `handleCapture()` y `handleStream()` | Gestionan el servidor HTTP local del ESP32-S3. Permiten entregar las mediciones en formato JSON, obtener fotografías capturadas y acceder a una transmisión de video en formato MJPEG. |

### 7.2.- Servidor (`dashboard/server.js`)

| Función | ¿Qué hace? |
|---|---|
| `connectMQTT()` | Se conecta al broker, se suscribe a `esp32/sensors` y convierte cada mensaje JSON en un dato. Si el mensaje no es un JSON válido, lo registra como error y sigue funcionando. |
| `processSensorData()` | Función central. Redondea los valores, guarda el dato en memoria y en el CSV, revisa las alertas y lo envía por WebSocket a los navegadores. |
| `checkAlerts()` y `createAlert()` | Comparan cada lectura con los umbrales y crean la alerta correspondiente. No repiten una alerta del mismo tipo antes de 60 segundos. |
| `appendToCsv()` y `loadRecentHistory()` | Guardan cada lectura en `sensor_history.csv` y la recargan al reiniciar el servidor. |
| `requireApiKey()` | Protege los endpoints que modifican datos: responde 401 si la API Key falta o es incorrecta. |
| `startHTTPPolling()` | Si no hay broker MQTT, consulta al ESP32 por HTTP cada 3 segundos como respaldo. |

### 7.3.- Reglas y umbrales de alerta

Los umbrales de alerta se almacenan en el archivo `dashboard/data/thresholds.json` y pueden modificarse desde el panel de ajustes del dashboard, siempre que se disponga de la API Key correspondiente. Estos valores permiten establecer rangos de referencia para las condiciones ambientales de la planta y detectar cuándo alguna medición se encuentra fuera de los límites definidos.

| Variable | Umbral | Alerta que genera |
|---|---|---|
| Temperatura | Máxima 28 °C, mínima 18 °C | Temperatura alta o baja |
| Humedad del aire | Máxima 65 %, mínima 40 % | Humedad alta o baja |
| Humedad del suelo | Mínima 35 % | Suelo seco |

### 7.4.- Condiciones inesperadas contempladas

| Condición | ¿Qué hace el programa? | ¿Dónde? |
|---|---|---|
| Se pierde el Wi-Fi | Intenta reconectar. Si pasan 60 segundos sin conexión, reinicia el ESP32. | `loop()` |
| No conecta el Wi-Fi al arrancar | Después de 30 segundos reinicia la placa. | `setupWifi()` |
| Broker MQTT no disponible | Reintenta cada 5 segundos sin bloquear. Los datos siguen yendo a Lightsail por HTTP. | `reconnectMQTT()` |
| DHT22 devuelve un valor inválido (NaN) | No actualiza la lectura y conserva la última válida. | `readSensors()` |
| Memoria insuficiente para HTTPS | Omite el envío a Telegram en ese ciclo y lo intenta en el siguiente. | `sendPhotoToTelegram()` |
| Falla de captura o subida de foto | Muestra el error en el monitor serie y continúa. | `sendPhotoToTelegram()` |
| Mensaje MQTT con JSON inválido | Lo registra como error, sin detener el servidor. | `connectMQTT()` |

### 7.5.- Formato de datos y API

El ESP32-S3 publica las mediciones recopiladas cada 5 segundos, utilizando tanto MQTT como HTTP. Los datos se organizan en un mensaje con formato JSON que contiene la temperatura, la humedad del aire y la humedad del suelo.

Ejemplo del mensaje enviado:

```json
{
  "temperatura": 26.3,
  "humedad": 58.0,
  "humedad_suelo": 50
}
```

El historial descargable conserva los registros mediante las columnas `fecha`, `temperatura`, `humedad` y `humedad_suelo`, permitiendo consultar las mediciones realizadas durante el funcionamiento del sistema.

| Endpoint | Uso |
|---|---|
| `POST /api/sensors/data` | Recibe la telemetría enviada por el ESP32-S3. Requiere API Key para validar la solicitud. |
| `POST /api/camera/upload` | Recibe fotografías en formato JPEG, con un tamaño máximo de 2 MB. Requiere API Key. |
| `GET /api/status`, `/api/history`, `/api/alerts` | Permiten consultar el estado del servidor, el historial reciente de mediciones y las alertas generadas. |
| `GET` y `POST /api/thresholds` | Permiten consultar y modificar los umbrales de alerta. La modificación requiere API Key. |
| `GET /api/history/download?months=3` | Descarga el historial de mediciones, aplicando un filtro según la cantidad de meses indicada. |
| `GET /api/camera/stream` y `/api/camera/capture` | Permiten acceder a la transmisión en vivo y solicitar una fotografía de la planta. |
| `/ws` | Establece la conexión WebSocket mediante la cual el dashboard recibe mediciones y alertas en tiempo real, sin necesidad de recargar la página. |

## 8.- Escenario de demostración

Antes de ejecutar el escenario, el equipo debe definir la condición que se utilizará como entrada, la regla que procesará el sistema y los resultados que se esperan obtener. De esta manera, se puede comprobar el funcionamiento de los sensores, la generación de alertas y la actualización de la información.

| Elemento | Descripción |
|---|---|
| Entrada | Con el sistema en funcionamiento, se retira el sensor de humedad del suelo de la tierra húmeda y se deja expuesto en condiciones secas. Como resultado, la humedad registrada disminuye por debajo del umbral establecido, que es de 35 % por defecto. |
| Regla programada | La función `checkAlerts()` compara el valor de `humedad_suelo` con el parámetro `soil_min`. Si la medición es inferior al límite configurado, genera una alerta de suelo seco. |
| Salida esperada | La alerta de suelo seco aparece en el dashboard. Además, la fotografía de la planta se envía al chat de Telegram en un plazo máximo de 60 segundos. |
| Dato visible | Las tarjetas y los gráficos del dashboard muestran los valores actualizados en tiempo real. También se incorpora una nueva fila con la medición correspondiente en el archivo `sensor_history.csv`. |

**Secuencia de demostración:**

1. Mostrar el sistema en funcionamiento normal, verificando las tarjetas con mediciones en vivo y los mensajes de publicación en el monitor serie.
2. Explicar la entrada que se aplicará y los resultados que se esperan observar.
3. Retirar el sensor de la tierra húmeda y dejarlo en condiciones secas para provocar una disminución de la humedad registrada.
4. Comprobar la aparición de la alerta en el dashboard, la recepción de la fotografía en Telegram y el nuevo registro en el historial.
5. **Opcional:** desactivar la conexión Wi-Fi durante unos segundos para mostrar cómo el ESP32-S3 intenta reconectarse y retoma el envío de datos cuando se restablece la red.

## 9.- Pruebas funcionales y mejora aplicada

Cada prueba realizada se registra en una tarjeta de Trello, donde se especifican la condición de entrada, el resultado esperado, el resultado observado y la evidencia correspondiente. Esto permite mantener un registro de las verificaciones efectuadas y facilitar el seguimiento de los resultados obtenidos.

| Condición de entrada | Resultado esperado | Resultado observado |
|---|---|---|
| Funcionamiento normal: humedad del suelo cercana a 35 % y temperatura 22 °C, con intervalo cumplido. | Los datos llegan a EMQX, se muestran en el dashboard sin generar alertas y se recibe fotografía. | **Exitosa.** Las mediciones se reflejaron en el dashboard en tiempo real. |
| Humedad del suelo inferior al umbral | El dashboard muestra una alerta indicando que el suelo está seco. | **Exitosa.** El sistema generó una alerta correspondiente. |
| Pérdida de señal Wi-Fi o desconexión con el broker MQTT | El programa realiza nuevos intentos de conexión sin bloquearse y reanuda el envío de datos cuando se restablezca la conexión. | **Exitosa.** La transmisión se reanudó después de recuperar la conexión. |
