# DiaFlow

**Tu día, en orden.** Asistente de productividad laboral para trabajadores, independientes y pequeños negocios. Proyecto nuevo para el reto 5 del Hackathon AWS desde Cero 2026 de Código Facilito. Desarrollo individual.

## Problema y propuesta

Cinco respuestas exploratorias a una encuesta por WhatsApp señalan dificultades para registrar cuentas, organizar pendientes, recordar actividades y encontrar información. Esta primera versión reúne actividades y cuentas; transforma mensajes en propuestas que el usuario confirma antes de guardar. No es un sistema contable ni una herramienta de asesoría financiera.

## Inicio local (Mac, Windows o Linux)

Requiere Node.js 22 o superior y npm. El frontend utiliza React y Vite con JavaScript (JSX); el backend local conserva sus módulos nativos de Node.js. `npm install` instala las dependencias del frontend y genera el lockfile. Desde la carpeta raíz:

```sh
npm install
npm test
npm run dev
```

Abre http://localhost:5173 y crea una cuenta ficticia con contraseña de al menos 10 caracteres. Los datos se guardan en `.local/data.json` y el secreto JWT se genera en `.local/jwt-secret`; ambos están excluidos de Git. No uses información real en la demo. Vite escucha en todas las interfaces para pruebas móviles en una red de confianza y reenvía `/api` al backend local (127.0.0.1:5174); no lo publiques en Internet.

Prueba: «Gasté 350 en material y mañana tengo que llamar a un cliente a las 10». El modo local utiliza reglas simples, no IA. Los montos en este modo deben escribirse sin separadores de miles; usa punto para decimales. En AWS, el asistente usa Bedrock si está configurado. El JWT vive solo en memoria y dura una hora: al recargar o cerrar la pestaña se requiere iniciar sesión otra vez.

## Funciones implementadas

- Registro e inicio de sesión; JWT HS256 y contraseñas scrypt con sal aleatoria.
- Dashboard responsive, tareas con fecha y hora, completar/reabrir, edición y eliminación.
- Ingresos y gastos en MXN, balance, exportación CSV; cálculos en centavos enteros.
- Asistente con propuestas de acciones, confirmación explícita y guardado de lote.
- Separación por usuario, validación del lado del servidor, límites de solicitudes.

## Comprobantes de cuentas

Cada ingreso o gasto admite un archivo opcional PDF, JPG o PNG de hasta 3 MiB. Se puede descargar, sustituir o quitar al editar. Localmente se guarda en `.local/receipts/`; en AWS, en un bucket S3 privado cifrado. DynamoDB conserva solamente los metadatos y la API valida el JWT y la pertenencia del movimiento antes de descargar. No se envían comprobantes a Bedrock ni se extraen importes automáticamente. La validación de firma de archivo no sustituye un antivirus; no abras archivos de procedencia desconocida. La limpieza de objetos después de borrar o sustituir es de mejor esfuerzo; revisar residuos si ocurre un fallo de almacenamiento.

## Arquitectura

```mermaid
flowchart LR
 U[Usuario] --> H[Amplify Hosting / frontend]
 H --> A[API Gateway HTTP API]
 A --> L[Lambda Node.js]
 L --> D[DynamoDB]
 L --> S[Amazon S3 privado]
 L --> B[Bedrock Converse / Nova Lite]
 L --> C[CloudWatch Logs]
```

- Local: React + Vite, servidor HTTP nativo, persistencia JSON, asistente de reglas.
- AWS: API Gateway, Lambda, DynamoDB, S3, Bedrock y CloudWatch mediante AWS SAM; frontend estático en Amplify Hosting.
- La IA propone acciones; el servidor valida y la persistencia sucede únicamente cuando el usuario confirma. Se envían a Bedrock solo el mensaje y totales agregados; nunca el JWT ni contraseñas.

## Despliegue en AWS

Consulta [infrastructure/DEPLOY.md](infrastructure/DEPLOY.md). Requiere una cuenta AWS, permisos de despliegue, AWS CLI y SAM CLI, acceso a Nova Lite y una región compatible. El modelo directo se configura para `us-east-1`. El código de nube está preparado, pero **no se ha desplegado ni verificado con una cuenta AWS**. No declares el uso real de AWS ante el jurado hasta completar una prueba pública. AWS puede generar cargos.

## Pruebas y estructura

```sh
npm test
npm run build
```

El build de Vite se genera en `dist/`. Para probarlo localmente ejecuta `npm start` después de compilar (sin `PUBLIC_API_URL`); abre http://localhost:5173.

`frontend/src/`: componentes React, pantallas, layout, cliente API y utilidades; `vite.config.js`: configuración de Vite y proxy local; `backend/src/`: autenticación, validación, persistencia, API y asistente; `backend/test/`: pruebas de integración locales; `scripts/`: servidor HTTP y arranque del desarrollo; `infrastructure/`: SAM y guía; `docs/`: producto e investigación.

## Pendientes antes de presentar

- Instalar dependencias AWS y validar la plantilla con SAM.
- Desplegar backend y frontend, comprobar Bedrock y persistencia desde la URL pública.
- Subir código original a un repositorio público, añadir la URL demo real y grabar video de menos de cinco minutos.

El MVP no incluye verificación de correo, recuperación de contraseña, revocación inmediata del JWT, gestor general de archivos PDF, calendarios compartidos ni alertas automáticas. Para un producto de producción, adoptar un proveedor de identidad administrado, rotación de secretos, protección adicional contra abusos, política de datos y auditoría. No publicar credenciales ni datos de las encuestas.
