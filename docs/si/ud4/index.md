# UD4 · Docker y Docker Compose

En esta unidad aprenderás a desplegar y administrar aplicaciones con Docker. Utilizaremos **Portainer, a través de ErciApps**, para crear stacks a partir de archivos YAML.

Partimos de los conocimientos de la UD3: direcciones IP, puertos, redes privadas y comunicación entre servicios. Empezaremos con un solo contenedor y ampliaremos progresivamente su configuración.

## Objetivos de la unidad

- Diferenciar una imagen Docker de un contenedor.
- Crear y actualizar stacks mediante Docker Compose.
- Publicar servicios mediante puertos.
- Utilizar volúmenes para conservar datos.
- Configurar variables de entorno y redes privadas para comunicar contenedores.

!!! important "Entorno de trabajo"
    Accede a Portainer desde ErciApps y utiliza únicamente el entorno Docker que tengas asignado. Los puertos de los ejemplos (8080, 8081 y 8082) son orientativos: si compartís un servidor Docker, utiliza los puertos que te asigne el profesor. No reserves puertos de otros alumnos ni expongas servicios a Internet. Identifica tus stacks con tu usuario, por ejemplo, `ud4_1_damXX`.

## Ejercicios

<div class="si-units">
  <article class="si-card available" style="--accent:#ff7a00">
    <div class="si-card-top"><span class="si-code">UD4.1</span><span class="si-state available">Disponible</span></div>
    <div class="si-unit-icon">WEB</div>
    <h3>Mi primer servidor web con Docker</h3>
    <p>Crea tu primer stack con Nginx y comprende las imágenes, los servicios y la publicación de puertos.</p>
    <div class="si-card-bottom"><div class="si-ra"><span>Portainer · YAML · Nginx · Puertos</span></div><div class="si-actions"><a class="si-button" href="ejercicios/ud4_1/">Ver ejercicio <span>→</span></a></div></div>
  </article>
  <article class="si-card available" style="--accent:#ff7a00">
    <div class="si-card-top"><span class="si-code">UD4.2</span><span class="si-state available">Disponible</span></div>
    <div class="si-unit-icon">VOL</div>
    <h3>Almacenamiento persistente</h3>
    <p>Personaliza un servidor web y comprueba que su contenido se conserva cuando se recrea el contenedor.</p>
    <div class="si-card-bottom"><div class="si-ra"><span>Docker Compose · Volúmenes · Persistencia</span></div><div class="si-actions"><a class="si-button" href="ejercicios/ud4_2/">Ver ejercicio <span>→</span></a></div></div>
  </article>
  <article class="si-card available" style="--accent:#ff7a00">
    <div class="si-card-top"><span class="si-code">UD4.3</span><span class="si-state available">Disponible</span></div>
    <div class="si-unit-icon">DB</div>
    <h3>Comunicación entre contenedores</h3>
    <p>Despliega PostgreSQL y Adminer en un mismo stack y conecta los servicios a través de una red Docker.</p>
    <div class="si-card-bottom"><div class="si-ra"><span>PostgreSQL · Adminer · Redes · Variables</span></div><div class="si-actions"><a class="si-button" href="ejercicios/ud4_3/">Ver ejercicio <span>→</span></a></div></div>
  </article>
</div>
