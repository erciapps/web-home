# Ejercicios de redes · Direccionamiento, rutas y redirección de puertos

**Sistemas Informáticos · 1.º DAM**

Ejercicios para resolver sobre papel a partir de los esquemas de red. No es necesario montar las topologías en GNS3.

## Instrucciones

Para cada acceso indica la **ruta IP:PUERTO** que debe introducir el cliente y las redirecciones nuevas necesarias:

| Ruta IP:PUERTO | Puerto de entrada | IP destino | Puerto destino | Nº router |
| --- | --- | --- | --- | --- |
| | | | | |

- Utiliza las etiquetas IP1, IP2, etc., o las direcciones públicas indicadas en el esquema.
- Si no hace falta crear ninguna redirección, escribe **NO ES NECESARIO REDIRECCIÓN**, pero indica igualmente la ruta de acceso.
- Si no se puede acceder en las condiciones indicadas, escribe **NO ES POSIBLE ACCEDER** y justifica el motivo.
- Si hacen falta varias redirecciones, utiliza una fila por router e indica la ruta de acceso inicial una sola vez.
- **Las redirecciones realizadas se mantienen durante todo el ejercicio.** Cada ejercicio comienza sin redirecciones manuales, salvo que se indique lo contrario.
- Todos los servicios indicados utilizan TCP y están en escucha en la IP de su equipo. Los demás puertos no tienen servicios.
- Al publicar un servicio desde Internet, utiliza su puerto original si está libre en la IP WAN de entrada. Si está ocupado, utiliza el primer puerto libre a partir de 8081.
- Las direcciones públicas de los esquemas son ejemplos reservados para documentación. Los clientes de Internet solo pueden alcanzar las IP públicas del esquema; no tienen rutas directas a las redes privadas.
- Se permite el tráfico necesario en el firewall salvo que el ejercicio indique una restricción. No se debe cambiar la topología ni las rutas para resolver un acceso, salvo cuando se pida expresamente.

## Ejercicio 1 · Una LAN y un router

~~~text
                          INTERNET
                              |
                   WAN: 203.0.113.10
                         ROUTER 1
                      LAN: IP1
                              |
                       SWITCH 1
            +---------+-------+-------+---------+
            |         |               |         |
           EQ1       EQ2             EQ3       EQ4
           IP2       IP3             IP4       IP5
          Cliente   Web :80         Web :80   SSH :22
~~~

**LAN:** `192.168.10.0/24`. R1 realiza NAT de salida a Internet y es la puerta de enlace de todos los equipos.

| Etiqueta | Interfaz o equipo | IP |
| --- | --- | --- |
| IP1 | R1 LAN | 192.168.10.1 |
| IP2 | EQ1 | 192.168.10.10 |
| IP3 | EQ2 | 192.168.10.20 |
| IP4 | EQ3 | 192.168.10.30 |
| IP5 | EQ4 | 192.168.10.40 |

### A. Direccionamiento

Indica la máscara decimal, el broadcast, el rango de IP válidas de la LAN y la puerta de enlace de EQ1.

### B. Redirecciones

Completa en orden:

| Nº | Acceso solicitado | Ruta IP:PUERTO | Puerto entrada | IP destino | Puerto destino | Nº router |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | EQ2:80 desde Internet | | | | | |
| 2 | EQ3:80 desde Internet | | | | | |
| 3 | EQ4:22 desde Internet | | | | | |
| 4 | EQ2:80 desde EQ1 | | | | | |
| 5 | EQ3:80 desde EQ4 | | | | | |
| 6 | EQ4:443 desde Internet (sin servicio en ese puerto) | | | | | |
| 7 | EQ2:80 desde otro equipo de Internet | | | | | |

### C. Razona

1. ¿Por qué pueden escuchar los dos servidores web en el puerto 80?
2. ¿Por qué no pueden utilizar el mismo puerto de entrada de la IP WAN para publicar los dos servidores simultáneamente mediante redirecciones simples?
3. ¿Necesita EQ1 crear una redirección para navegar por Internet?

## Ejercicio 2 · Dos LAN y rutas estáticas

~~~text
                      INTERNET
                          |
               WAN: 198.51.100.20
                     ROUTER 1
                      LAN: IP1
                          |
                       SWITCH 1  ---- EQ1 (IP2) Web :80
                          |      ---- EQ2 (IP3) API :5000
                          |      ---- EQ3 (IP4) Cliente
                          |
                       IP5 (R2)
                     ROUTER 2
                       IP6
                          |
                       SWITCH 2  ---- EQ4 (IP7) Web :80
                                 ---- EQ5 (IP8) SSH :22
                                 ---- EQ6 (IP9) PostgreSQL :5432
                                 ---- EQ7 (IP10) Cliente
~~~

| Red | Direccionamiento | Máscara |
| --- | --- | --- |
| LAN 1 | 10.20.1.0/24 | 255.255.255.0 |
| LAN 2 | 10.20.2.0/24 | 255.255.255.0 |

| Etiqueta | Dispositivo | Dirección |
| --- | --- | --- |
| IP1 | R1 LAN 1 | 10.20.1.1 |
| IP2 | EQ1 | 10.20.1.20 |
| IP3 | EQ2 | 10.20.1.30 |
| IP4 | EQ3 | 10.20.1.40 |
| IP5 | R2 hacia LAN 1 | 10.20.1.2 |
| IP6 | R2 hacia LAN 2 | 10.20.2.1 |
| IP7 | EQ4 | 10.20.2.20 |
| IP8 | EQ5 | 10.20.2.30 |
| IP9 | EQ6 | 10.20.2.40 |
| IP10 | EQ7 | 10.20.2.50 |

R1 realiza NAT de salida hacia Internet. R2 **solo enruta**, no realiza NAT. Las rutas estáticas y las puertas de enlace necesarias están configuradas; los equipos de las dos LAN pueden comunicarse directamente.

### A. Rutas y puertas de enlace

Completa las rutas necesarias (la ruta de salida de R1 hacia su proveedor ya está configurada).

| Router | Red destino (prefijo) | Gateway |
| --- | --- | --- |
| R1 | | |
| R2 (ruta por defecto) | | |

Indica también la puerta de enlace de EQ3 y EQ7.

### B. Redirecciones

| Nº | Acceso solicitado | Ruta IP:PUERTO | Puerto entrada | IP destino | Puerto destino | Nº router |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | EQ4:80 desde Internet | | | | | |
| 2 | EQ1:80 desde Internet | | | | | |
| 3 | EQ2:5000 desde Internet | | | | | |
| 4 | EQ5:22 desde Internet | | | | | |
| 5 | EQ6:5432 desde EQ3 | | | | | |
| 6 | EQ2:5000 desde EQ7 | | | | | |
| 7 | EQ4:80 desde EQ7 | | | | | |
| 8 | EQ6:5432 desde Internet | | | | | |
| 9 | EQ5:443 desde Internet (sin servicio en ese puerto) | | | | | |

### C. Razona

1. Dibuja el recorrido de una petición desde Internet hasta el servidor de EQ4.
2. ¿En qué se diferencia una ruta estática de una redirección de puertos?
3. Si se elimina la ruta de R1 hacia LAN 2, sin ninguna ruta alternativa, ¿qué accesos de la tabla dejarán de funcionar? Justifica la respuesta. Supón que las peticiones son conexiones nuevas.
4. ¿Por qué no es necesario redirigir puertos en R2 para publicar un servidor de LAN 2?

## Ejercicio 3 · Redirecciones encadenadas (doble NAT)

~~~text
                        INTERNET
                            |
                 WAN: 203.0.113.50
                       ROUTER 1
                    LAN: IP1
                            |
                         SWITCH 1 ---- EQ1 (IP2) Web :80
                            |      ---- EQ2 (IP3) Cliente
                            |
                      WAN: IP4
                       ROUTER 2
                      LAN: IP5
                            |
                         SWITCH 2 ---- EQ3 (IP6) Web :80
                                   ---- EQ4 (IP7) SSH :22
                                   ---- EQ5 (IP8) API :5000
                                   ---- EQ6 (IP9) Cliente
~~~

| Red | Direccionamiento |
| --- | --- |
| LAN 1 | 172.16.10.0/24 |
| LAN 2 | 172.16.20.0/24 |

| Etiqueta | Dispositivo | Dirección |
| --- | --- | --- |
| IP1 | R1 LAN | 172.16.10.1 |
| IP2 | EQ1 | 172.16.10.20 |
| IP3 | EQ2 | 172.16.10.30 |
| IP4 | R2 WAN | 172.16.10.2 |
| IP5 | R2 LAN | 172.16.20.1 |
| IP6 | EQ3 | 172.16.20.20 |
| IP7 | EQ4 | 172.16.20.30 |
| IP8 | EQ5 | 172.16.20.40 |
| IP9 | EQ6 | 172.16.20.50 |

En este caso **ambos routers realizan NAT de salida**. R1 no tiene ninguna ruta hacia LAN 2. R2 utiliza IP1 como puerta de enlace. Los equipos de LAN 1 utilizan IP1 como gateway y los de LAN 2 utilizan IP5.

Para entrar desde LAN 1 hacia LAN 2 hay que utilizar la IP WAN de R2 y una redirección en R2. Para publicar un servicio de LAN 2 desde Internet hay que encadenar las redirecciones de R1 y R2. Las reglas DNAT solo se aplican al tráfico que entra por la WAN del router correspondiente.

En R2 utiliza como puerto de entrada el puerto del servicio interno si está libre; si ya existe una regla adecuada, reutilízala. Las reglas de asignación de puertos públicos de R1 siguen siendo las de las instrucciones generales.

### A. Redirecciones

Usa tantas filas como necesites; el símbolo «↳» indica una fila adicional del mismo acceso.

| Nº | Acceso solicitado | Ruta IP:PUERTO | Puerto entrada | IP destino | Puerto destino | Nº router |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | EQ1:80 desde Internet | | | | | |
| 2 | EQ3:80 desde Internet | | | | | |
| ↳ | | | | | | |
| 3 | EQ4:22 desde Internet | | | | | |
| ↳ | | | | | | |
| 4 | EQ5:5000 desde EQ2 | | | | | |
| 5 | EQ5:5000 desde Internet | | | | | |
| ↳ | Si procede | | | | | |
| 6 | EQ1:80 desde EQ6 | | | | | |
| 7 | EQ3:80 desde EQ2 | | | | | |
| 8 | EQ3:80 desde EQ6 | | | | | |
| 9 | EQ4:443 desde Internet (sin servicio en ese puerto) | | | | | |

### B. Razona

1. Explica por qué una redirección en R1 directamente hacia IP6 no es suficiente en este esquema.
2. Indica el destino IP:puerto en cada salto de la petición de Internet a EQ3.
3. ¿Qué redirecciones anteriores se pueden reutilizar en los apartados 5 y 7?
4. ¿Qué diferencias habría si R2 solo realizara enrutamiento y R1 tuviera una ruta estática a LAN 2?

## Ejercicio 4 · Diagnóstico de errores

Utiliza los esquemas anteriores. Cada caso es independiente.

| Caso | Situación | ¿Qué comprobarías o modificarías? |
| --- | --- | --- |
| 1 | EQ1 del ejercicio 1 llega al servidor por IP, pero no por nombre. | |
| 2 | EQ7 del ejercicio 2 puede acceder a EQ4, pero no a Internet. | |
| 3 | En el ejercicio 2, la regla de R1 hacia EQ4 usa la IP de EQ5 como destino. | |
| 4 | En el ejercicio 3, solo se ha configurado la redirección de R1 hacia la WAN de R2. | |
| 5 | Un servidor tiene IP fija dentro del rango DHCP y se produce una IP duplicada. | |
| 6 | La redirección apunta correctamente al servidor, pero el servicio no está en ejecución. | |

Justifica cada respuesta indicando si el fallo está relacionado con direccionamiento, puerta de enlace, DNS, rutas, redirección de puertos o servicio de destino.


## Ejercicio 5 · Esquema original RED 1

![Esquema original RED 1: routers, switches, VLAN y equipos con sus servicios](red1-original.webp){ loading=lazy }

[Ampliar el esquema original](red1-original.webp)

### Condiciones

- Utiliza las etiquetas IP1 a IP14 y la IP pública de Router 1 que aparecen en el dibujo.
- Supón que las VLAN y todas las rutas estáticas necesarias están configuradas correctamente, incluidas las rutas de retorno.
- Router 1 realiza NAT hacia Internet; Router 2, Router 3 y Router 4 solo realizan enrutamiento entre redes.
- No hay restricciones de firewall. Todos los servicios del dibujo están en escucha en los puertos indicados.
- Los equipos de Internet solo pueden alcanzar la IP pública. Mantén las redirecciones aplicadas: usa el puerto original si está libre en la WAN; si ya está ocupado, utiliza el primer puerto libre a partir de 8081.
- Para los accesos internos usa la IP privada del equipo destino siempre que exista una ruta. No se presupone NAT loopback.

### A. Redirecciones

Completa la tabla en orden. Si basta con reutilizar una regla existente, indica la ruta y que no es necesaria una nueva redirección.

| Nº | Acceso solicitado | Ruta IP:PUERTO | Puerto entrada | IP destino | Puerto destino | Nº router |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | EQ8:80 desde Internet | | | | | |
| 2 | EQ5:80 desde Internet | | | | | |
| 3 | EQ6:80 desde Internet | | | | | |
| 4 | EQ7:8080 desde Internet | | | | | |
| 5 | EQ3:8080 desde Internet | | | | | |
| 6 | EQ2:22 desde Internet | | | | | |
| 7 | EQ1:5000 desde Internet | | | | | |
| 8 | EQ7:5432 desde EQ3 | | | | | |
| 9 | EQ1:5000 desde EQ6 | | | | | |
| 10 | EQ8:80 desde EQ7 | | | | | |
| 11 | EQ5:443 desde Internet (sin servicio en ese puerto) | | | | | |
| 12 | EQ8:80 desde otro cliente de Internet | | | | | |

### B. Razona

1. ¿Por qué los tres servidores web pueden escuchar en el mismo puerto interno?
2. ¿Qué router necesita las redirecciones de entrada desde Internet en este escenario? ¿Por qué?
3. ¿Qué función cumplen los routers intermedios para llegar a EQ5 y EQ6?
4. ¿Qué puertos externos pueden entrar en conflicto cuando se publican Tomcat y pgAdmin?
5. ¿Qué cambiaría al publicar EQ6 si Router 2 realizase NAT y Router 1 no tuviera una ruta hacia LAN 1?
