# Despliegue AWS (desde la raíz del proyecto)

1. Configura AWS CLI con credenciales autorizadas, preferentemente SSO. Comprueba `aws sts get-caller-identity`, `aws --version`, `sam --version`. No pegues claves en el repositorio ni en el chat. Configura un presupuesto y alertas en AWS Budgets; una alerta no bloquea automáticamente los cargos. Revisa en la consola Bedrock que Nova Lite esté disponible en `us-east-1` y prueba una invocación.
2. Instala dependencias y genera el lockfile del backend:

```sh
npm install --prefix backend
sam validate --lint -t infrastructure/template.yaml
sam build -t infrastructure/template.yaml
sam deploy --guided --region us-east-1 --stack-name diaflow
```

En `JwtSecret`, introduce una cadena aleatoria de al menos 32 caracteres (genera una con `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`). Guárdala en un gestor seguro. En `FrontendOrigin` puedes dejar localhost temporalmente. Usa los valores por defecto de modelo y ARN solo en `us-east-1` si tu cuenta tiene acceso directo. No guardes secretos en Git ni compartas capturas. Autoriza la creación de roles IAM cuando SAM lo solicite. Evita guardar el secreto en el archivo de configuración SAM; si se guarda localmente, está ignorado por Git.

3. Obtén `ApiUrl` de la salida del stack. Verifica `curl https://TU_API.execute-api.us-east-1.amazonaws.com/api/health` (esperado: status ok, assistant bedrock; esto solo confirma configuración, no invocación real).
4. En la consola Amplify Hosting crea una app de despliegue manual. Desde la raíz, ejecuta `npm install` para instalar React y Vite antes de compilar. Para generar el frontend en Mac/Linux:

```sh
PUBLIC_API_URL=https://TU_API.execute-api.us-east-1.amazonaws.com npm run build
cd dist && zip -r ../diaflow-frontend.zip . && cd ..
```

En PowerShell:

```powershell
$env:PUBLIC_API_URL='https://TU_API.execute-api.us-east-1.amazonaws.com'
npm run build
Compress-Archive -Path dist/* -DestinationPath diaflow-frontend.zip -Force
```

Sube el ZIP que contiene `index.html` en la raíz a Amplify. Copia el dominio HTTPS asignado. No subas el backend a Amplify ni incluyas secretos en el frontend. Opcionalmente conecta tu repo y usa `amplify.yml` con `PUBLIC_API_URL` como variable pública de build.
5. Vuelve a ejecutar `sam deploy --guided --region us-east-1 --stack-name diaflow` con el mismo secreto y reemplaza `FrontendOrigin` por el origen exacto HTTPS de Amplify, sin barra final. Verifica el estado exitoso del stack. No utilices `*` para CORS.
6. Desde Amplify registra una cuenta ficticia, crea una actividad y un gasto, inicia sesión de nuevo y confirma persistencia. Prueba el asistente real y verifica que muestra Amazon Bedrock, genera propuestas y solo guarda al confirmar. Prueba una segunda cuenta y comprueba que no ve los datos de la primera. Revisa CloudWatch (sin registrar mensajes ni contraseñas). Si Bedrock falla, revisa permisos, disponibilidad, modelo/ARN y región. Si tu cuenta requiere un perfil de inferencia, adapta modelo y política IAM según documentación AWS; no amplíes permisos a todo indiscriminadamente.
7. Mantén la demo disponible para evaluación. Una vez terminada, elimina el stack cuando ya no se necesite (`sam delete --stack-name diaflow --region us-east-1`), elimina la app Amplify y revisa posibles recursos residuales/costos. El borrado puede eliminar los registros.

Documentación: https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-lite.html · https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/what-is-sam.html

## Comprobantes

La plantilla incluye un bucket privado S3 con cifrado y permisos de objetos para Lambda. Tras actualizar el stack, prueba adjuntar, descargar, sustituir y quitar un PDF o imagen ficticia, y comprueba aislamiento entre dos cuentas. El bucket se conserva al eliminar el stack para evitar pérdida accidental de archivos: cuando ya no se necesite, identifica `ReceiptsBucketName`, vacía y elimina el bucket manualmente si corresponde. No se ha probado el despliegue real.
