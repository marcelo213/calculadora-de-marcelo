# Calculadora de Marcelo

Calculadora web **estándar y científica** desarrollada con **HTML5, CSS3 y JavaScript Vanilla (ES6+)**, sin dependencias externas ni `eval()`. Diseñada como proyecto de portafolio listo para desplegar en producción.

> **Demo en vivo:** _(Agrega aquí tu URL de Vercel, Netlify o GitHub Pages cuando termines el despliegue)_

## Funcionalidades principales

- **Modo Estándar:** suma, resta, multiplicación, división, porcentajes contextuales (ej. `100 + 10% = 110`), cambio de signo (`±`) y decimales.
- **Modo Científico:** trigonometría (`sin`, `cos`, `tan`) con selector **DEG / RAD**, logaritmos (`log`, `ln`), raíz cuadrada (`√`), potencias (`x²`, `xʸ`), factorial (`n!`), inverso (`1/x`) y constantes (`π`, `e`).
- **Precisión numérica y control de errores:** manejo de errores de punto flotante (`0.1 + 0.2 = 0.3`) y protección frente a división entre cero o dominios inválidos.
- **Soporte completo de teclado físico** con retroalimentación visual en cada tecla.
- **Historial persistente (`localStorage`):** guarda automáticamente hasta 30 operaciones y permite reutilizar cualquier resultado con un clic.
- **Modo oscuro y modo claro**, banner lateral personalizable, botón de copia rápida al portapapeles y diseño responsive.

## Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `0` – `9` | Ingresar dígitos |
| `.` o `,` | Punto decimal |
| `+` `-` `*` `/` `^` | Operadores aritméticos y potencia |
| `%` | Porcentaje |
| `Enter` o `=` | Calcular resultado (presionar de nuevo repite la última operación) |
| `Backspace` | Borrar último dígito |
| `Esc` o `Delete` | Limpiar todo (`AC`) |

## Arquitectura del proyecto

```text
calculadora-pro/
├── assets/
│   └── banner-math.jpg  # Banner lateral personalizable
├── index.html           # Estructura semántica y accesible
├── styles.css           # Sistema de diseño con variables CSS y modo claro/oscuro
├── app.js               # Motor de cálculo (CalculatorEngine), persistencia y controlador UI
└── README.md            # Documentación del proyecto y guía de despliegue
```

## Cómo probarlo en local

No requiere instalación ni paso de compilación: abre `index.html` directamente en tu navegador (o usa la extensión *Live Server*).

---

## Rutina de Despliegue (Hábito para cada proyecto nuevo)

Usa este checklist cada vez que termines un mini-proyecto para publicarlo en menos de 5 minutos:

1. **Crear un repositorio en GitHub** (ej. `calcpro-calculadora`).
2. **Inicializar Git y subir el código** desde la carpeta `calculadora-pro/`:
   ```bash
   git init
   git add .
   git commit -m "feat: primera versión funcional de CalcPro"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/calcpro-calculadora.git
   git push -u origin main
   ```
3. **Desplegar en Vercel (o Netlify):**
   - Entra a [vercel.com](https://vercel.com) → **Add New Project** → importa `calcpro-calculadora` → **Deploy**.
   - _(Alternativa rápida en Netlify: arrastra la carpeta `calculadora-pro` en [app.netlify.com/drop](https://app.netlify.com/drop) o conecta tu repo de GitHub para deploys automáticos con cada `git push`)._
4. **Actualizar el README y tu CV:** pega la URL pública generada arriba en la sección **Demo en vivo** y haz un último `git push`.
