<div align="center">
  <h1>
    <img src="../../assets/branding/banner.png" alt="D.A.I.S.Y. — Dynamic Autonomous Intelligence System for You" width="100%">
  </h1>
  <p><a href="../../README.md">English</a> · <a href="README.pt-BR.md">Português brasileiro</a> · <strong>Español</strong> · <a href="README.ru.md">Русский</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a></p>
  <p>
    <a href="../README.md">Documentación</a> ·
    <a href="../architecture/vision.md">Arquitectura</a> ·
    <a href="../guides/security.md">Seguridad</a>
  </p>
</div>

## Acerca del proyecto

D.A.I.S.Y. es un asistente de IA para la terminal de Linux que prioriza el procesamiento local.
Puedes conversar en portugués, consultar los recursos del sistema y abrir aplicaciones autorizadas.

Ollama procesa las conversaciones de forma local. Una política independiente determina qué herramientas pueden ejecutarse y cuándo debes confirmar una acción.

## Funciones

- Conversa con un historial limitado que se guarda en memoria.
- Consulta el sistema operativo, la CPU y la RAM con comandos locales.
- Pregunta por el sistema o el uso de memoria en lenguaje natural.
- Abre una aplicación permitida tras confirmar con un código de un solo uso.
- Cancela una solicitud pendiente con `cancelar` o consulta los comandos con `ajuda`.

## Tecnologías

| Tecnologías | Función |
| --- | --- |
| TypeScript (strict) | Contratos de herramientas y políticas de autorización |
| Node.js | Interfaz de línea de comandos y ejecución local |
| Ollama · `llama3.2:3b` | Conversación local y enrutamiento estructurado de solicitudes |
| `node:test` · `tsx` | Pruebas automatizadas y ejecución de TypeScript |

## Documentación

- [Instalación](../guides/installation.md) · [Configuración](../guides/configuration.md)
- [Uso](../guides/usage.md) · [Desarrollo](../guides/development.md)
- [Arquitectura y seguridad](../guides/architecture.md)

## Licencia

Distribuido bajo la licencia [MIT](../../LICENSE).
