# Ficha Clínica de Acupuntura — Centro Salud Vida Sana Austral

Aplicación web clínica moderna, rápida y **100% privada** diseñada para el registro integral de pacientes en **Acupuntura, Medicina Tradicional China, Kinesiología y Quiropraxia** de **Centro Salud Vida Sana Austral** (`centrovidasana.cl`).

## Características Principales

1. **Datos Personales, Antecedentes y Consentimiento Informado**
   - Validación y formateo automático de **RUT chileno** (Módulo 11).
   - **Cálculo automático de edad** a partir de la fecha de nacimiento.
   - Fotografía clínica del paciente con compresión automática.
   - **Firma digital en pantalla** (mouse, pantalla táctil o lápiz óptico) integrada al Consentimiento Informado con fecha/hora de firma.

2. **Diagnóstico por Lengua y Pulso (MTC)**
   - Parámetros completos de cuerpo lingual, saburra y topografía por zonas (*Punta, Bordes, Centro, Raíz*) + fotografía clínica de lengua con zoom.
   - Evaluación de cualidades básicas del pulso, pulsos patológicos, Tres Tesoros (*Qi de Estómago, Shen, Raíz*) y registro bilateral *Cun / Guan / Chi*.

3. **Cuestionario Clínico de Síntomas**
   - Interfaz ágil mediante etiquetas interactivas (*chips*) organizadas por sistemas: Frío/Calor, Sudor, Apetito/Sabores, Sed, Heces, Orina, Menstruación, Emociones/Sueño, Oídos/Ojos y Energía.

4. **Mapa Corporal Anatómico Realista y Escala EVA**
   - Ilustración anatómica médica realista (vista anterior y posterior) con detección automática de lateralidad y región anatómica del paciente.
   - **Modo Pin** (marcadores numerados para dolor agudo, sordo/contractura, irradiación, parestesia o puntos Ashi/acupuntura) y **Modo Pincel** (trazado libre de zonas e irradiaciones).
   - Escala Visual Analógica (**EVA 0–10**) interactiva con semáforo clínico.

5. **Seguimiento de Sesiones y Evolución**
   - Tabla evolutiva de 10 sesiones iniciales ampliable dinámicamente (`+ Agregar Sesión`), con estado clínico y puntos utilizados.

6. **Privacidad Total y Portabilidad**
   - Guardado local en el navegador mediante **IndexedDB** (los datos sensibles de los pacientes nunca salen de tu equipo).
   - Exportación e importación individual en `.json`, respaldo completo de la base de datos y vista optimizada para **Imprimir / Guardar como PDF**.

## Uso Directo / GitHub Pages

No requiere instalación ni servidores externos:
- Abre `index.html` directamente en cualquier navegador moderno (PC, Mac, iPad o tablet Android), o
- Accede desde la URL de **GitHub Pages** habilitando *Settings → Pages → Deploy from branch (`main` / root)*.
