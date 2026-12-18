# SRP Energy

Consumo eléctrico por hora de su cuenta SRP (Salt River Project, Arizona).

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **SRP Energy** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

Introduzca su **número de cuenta** SRP, su **usuario y contraseña de My Account** (myaccount.srpnet.com) y use **Probar la conexión SRP**. El intervalo de actualización es de una hora por defecto: SRP publica sus datos con retraso, normalmente un día. La integración es para clientes de SRP en Estados Unidos, a través de la nube de SRP.

## Escenas y paneles

El dispositivo **Cuenta SRP** muestra el consumo de la última hora (kWh), el consumo diario (kWh) y el costo diario ($) del último día publicado por SRP.

- **Disparador** _Nuevos datos de consumo_: se emite cuando SRP publica una nueva hora (variables: kWh, total del día, costo, fecha).
- **Acción** _Actualizar el consumo SRP_: lee SRP ahora y devuelve los valores a las acciones siguientes.
- **Widget** _Consumo SRP_: los tres valores, la fecha de los últimos datos y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-srp-energy/issues).
