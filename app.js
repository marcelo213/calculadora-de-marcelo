/* ==========================================================================
   Calculadora de Marcelo — Lógica modular (Estándar + Científica)
   ========================================================================== */

const STORAGE_KEYS = {
  HISTORY: "calcpro_history_v1",
  THEME: "calcpro_theme_v1",
  MODE: "calcpro_mode_v1",
  ANGLE: "calcpro_angle_v1",
};

const MAX_DIGITS = 14;
const MAX_HISTORY_ITEMS = 30;

const OPERATOR_SYMBOLS = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
  "^": "^",
};

/* --------------------------------------------------------------------------
   1. Utilidades puras de formato y precisión numérica
   -------------------------------------------------------------------------- */

function cleanNumber(num) {
  if (!Number.isFinite(num)) {
    return null;
  }
  // Evita imprecisiones de punto flotante como 0.1 + 0.2 = 0.30000000000000004
  const normalized = Number(num.toPrecision(12));
  return Object.is(normalized, -0) ? 0 : normalized;
}

function computeFactorial(n) {
  let acc = 1;
  for (let i = 2; i <= n; i += 1) {
    acc *= i;
  }
  return acc;
}

function formatNumber(rawValue) {
  if (rawValue === null || rawValue === undefined) return "0";
  const str = String(rawValue);

  if (str.includes("e") || str.includes("E")) {
    return str;
  }

  const isNegative = str.startsWith("-");
  const unsigned = isNegative ? str.slice(1) : str;
  const hasDot = unsigned.includes(".");
  const [intPart, decPart = ""] = unsigned.split(".");

  const formattedInt = intPart === ""
    ? "0"
    : Number(intPart).toLocaleString("en-US");

  const sign = isNegative ? "-" : "";
  return hasDot ? `${sign}${formattedInt}.${decPart}` : `${sign}${formattedInt}`;
}

/* --------------------------------------------------------------------------
   2. Motor de cálculo (separado del DOM para facilitar pruebas y mantenimiento)
   -------------------------------------------------------------------------- */

class CalculatorEngine {
  constructor() {
    this.angleMode = "DEG";
    this.clear();
  }

  setAngleMode(mode) {
    this.angleMode = mode === "RAD" ? "RAD" : "DEG";
  }

  clear() {
    this.currentValue = "0";
    this.previousValue = null;
    this.operator = null;
    this.waitingForSecondOperand = false;
    this.justEvaluated = false;
    this.lastOperator = null;
    this.lastOperand = null;
    this.expression = "";
    this.errorMessage = null;
  }

  hasError() {
    return this.errorMessage !== null;
  }

  compute(a, b, operator) {
    switch (operator) {
      case "+":
        return cleanNumber(a + b);
      case "-":
        return cleanNumber(a - b);
      case "*":
        return cleanNumber(a * b);
      case "/":
        if (b === 0) return null;
        return cleanNumber(a / b);
      case "^":
        return cleanNumber(Math.pow(a, b));
      default:
        return b;
    }
  }

  getOperatorError(operator) {
    if (operator === "/") return "No se puede dividir entre 0";
    if (operator === "^") return "Potencia inválida";
    return "Error de cálculo";
  }

  inputDigit(digit) {
    if (this.hasError() || this.justEvaluated) {
      this.clear();
    }

    if (this.waitingForSecondOperand) {
      this.currentValue = digit;
      this.waitingForSecondOperand = false;
      return;
    }

    const digitCount = this.currentValue.replace(/[^0-9]/g, "").length;
    if (digitCount >= MAX_DIGITS) {
      return;
    }

    this.currentValue = this.currentValue === "0" ? digit : this.currentValue + digit;
  }

  inputDecimal() {
    if (this.hasError() || this.justEvaluated) {
      this.clear();
    }

    if (this.waitingForSecondOperand) {
      this.currentValue = "0.";
      this.waitingForSecondOperand = false;
      return;
    }

    if (!this.currentValue.includes(".")) {
      this.currentValue += ".";
    }
  }

  insertConstant(name) {
    if (this.hasError() || this.justEvaluated) {
      this.clear();
    }

    const constantValue = name === "pi" ? Math.PI : Math.E;
    this.currentValue = String(cleanNumber(constantValue));
    this.waitingForSecondOperand = false;
  }

  applyScientific(fn) {
    if (this.hasError()) {
      return null;
    }

    const x = Number(this.currentValue);
    const formattedInput = formatNumber(this.currentValue);
    const rad = this.angleMode === "DEG" ? (x * Math.PI) / 180 : x;
    const unitSuffix = this.angleMode === "DEG" ? "°" : " rad";

    let rawResult;
    let formulaText;

    switch (fn) {
      case "sin":
        rawResult = Math.sin(rad);
        if (Math.abs(rawResult) < 1e-12) rawResult = 0;
        formulaText = `sin(${formattedInput}${unitSuffix})`;
        break;
      case "cos":
        rawResult = Math.cos(rad);
        if (Math.abs(rawResult) < 1e-12) rawResult = 0;
        formulaText = `cos(${formattedInput}${unitSuffix})`;
        break;
      case "tan":
        if (Math.abs(Math.cos(rad)) < 1e-12) {
          this.setError("Indefinido");
          return null;
        }
        rawResult = Math.tan(rad);
        if (Math.abs(rawResult) < 1e-12) rawResult = 0;
        formulaText = `tan(${formattedInput}${unitSuffix})`;
        break;
      case "log":
        if (x <= 0) {
          this.setError("Dominio inválido");
          return null;
        }
        rawResult = Math.log10(x);
        formulaText = `log(${formattedInput})`;
        break;
      case "ln":
        if (x <= 0) {
          this.setError("Dominio inválido");
          return null;
        }
        rawResult = Math.log(x);
        formulaText = `ln(${formattedInput})`;
        break;
      case "sqrt":
        if (x < 0) {
          this.setError("Raíz de número negativo");
          return null;
        }
        rawResult = Math.sqrt(x);
        formulaText = `√(${formattedInput})`;
        break;
      case "square":
        rawResult = x * x;
        formulaText = `(${formattedInput})²`;
        break;
      case "reciprocal":
        if (x === 0) {
          this.setError("No se puede dividir entre 0");
          return null;
        }
        rawResult = 1 / x;
        formulaText = `1 / (${formattedInput})`;
        break;
      case "factorial":
        if (!Number.isInteger(x) || x < 0) {
          this.setError("Solo enteros ≥ 0");
          return null;
        }
        if (x > 170) {
          this.setError("Número demasiado grande");
          return null;
        }
        rawResult = computeFactorial(x);
        formulaText = `${formattedInput}!`;
        break;
      default:
        return null;
    }

    const result = cleanNumber(rawResult);
    if (result === null) {
      this.setError("Resultado fuera de rango");
      return null;
    }

    this.currentValue = String(result);
    this.waitingForSecondOperand = false;

    const historyExpression = `${formulaText} =`;

    if (this.operator && this.previousValue !== null) {
      this.expression = `${formatNumber(this.previousValue)} ${OPERATOR_SYMBOLS[this.operator]} ${formulaText}`;
      this.justEvaluated = false;
    } else {
      this.expression = historyExpression;
      this.justEvaluated = true;
    }

    return {
      expression: historyExpression,
      result: this.currentValue,
    };
  }

  chooseOperator(nextOperator) {
    if (this.hasError()) {
      return null;
    }

    // Si el usuario cambia de operador antes de escribir el segundo número
    if (this.operator && this.waitingForSecondOperand) {
      this.operator = nextOperator;
      this.expression = `${formatNumber(this.previousValue)} ${OPERATOR_SYMBOLS[nextOperator]}`;
      return null;
    }

    let historyEntry = null;

    // Encadenar operaciones (ej. 5 + 3 × 2)
    if (this.previousValue !== null && this.operator) {
      const a = Number(this.previousValue);
      const b = Number(this.currentValue);
      const result = this.compute(a, b, this.operator);

      if (result === null) {
        this.setError(this.getOperatorError(this.operator));
        return null;
      }

      historyEntry = {
        expression: `${formatNumber(this.previousValue)} ${OPERATOR_SYMBOLS[this.operator]} ${formatNumber(this.currentValue)} =`,
        result: String(result),
      };

      this.currentValue = String(result);
    }

    this.previousValue = this.currentValue;
    this.operator = nextOperator;
    this.waitingForSecondOperand = true;
    this.justEvaluated = false;
    this.expression = `${formatNumber(this.previousValue)} ${OPERATOR_SYMBOLS[nextOperator]}`;

    return historyEntry;
  }

  evaluate() {
    if (this.hasError()) {
      return null;
    }

    // Caso 1: Hay una operación pendiente (ej. 12 × 4 o 2 ^ 8)
    if (this.operator && this.previousValue !== null) {
      const a = Number(this.previousValue);
      const b = Number(this.currentValue);
      const result = this.compute(a, b, this.operator);

      if (result === null) {
        this.setError(this.getOperatorError(this.operator));
        return null;
      }

      const expressionText = `${formatNumber(this.previousValue)} ${OPERATOR_SYMBOLS[this.operator]} ${formatNumber(this.currentValue)} =`;

      this.lastOperator = this.operator;
      this.lastOperand = this.currentValue;
      this.currentValue = String(result);
      this.previousValue = null;
      this.operator = null;
      this.waitingForSecondOperand = false;
      this.justEvaluated = true;
      this.expression = expressionText;

      return {
        expression: expressionText,
        result: this.currentValue,
      };
    }

    // Caso 2: Repetir la última operación al presionar "=" nuevamente
    if (this.justEvaluated && this.lastOperator && this.lastOperand !== null) {
      const a = Number(this.currentValue);
      const b = Number(this.lastOperand);
      const result = this.compute(a, b, this.lastOperator);

      if (result === null) {
        this.setError(this.getOperatorError(this.lastOperator));
        return null;
      }

      const expressionText = `${formatNumber(this.currentValue)} ${OPERATOR_SYMBOLS[this.lastOperator]} ${formatNumber(this.lastOperand)} =`;

      this.currentValue = String(result);
      this.expression = expressionText;

      return {
        expression: expressionText,
        result: this.currentValue,
      };
    }

    return null;
  }

  applyPercent() {
    if (this.hasError()) return;

    const current = Number(this.currentValue);
    let result;

    // En sumas y restas, 100 + 10% calcula el 10% de 100 (= 10)
    if (this.previousValue !== null && (this.operator === "+" || this.operator === "-")) {
      result = cleanNumber((Number(this.previousValue) * current) / 100);
    } else {
      result = cleanNumber(current / 100);
    }

    if (result !== null) {
      this.currentValue = String(result);
      this.waitingForSecondOperand = false;
    }
  }

  toggleSign() {
    if (this.hasError() || this.currentValue === "0") return;

    if (this.currentValue.startsWith("-")) {
      this.currentValue = this.currentValue.slice(1);
    } else {
      this.currentValue = `-${this.currentValue}`;
    }
  }

  backspace() {
    if (this.hasError() || this.justEvaluated) {
      this.clear();
      return;
    }

    if (this.waitingForSecondOperand) {
      return;
    }

    if (this.currentValue.length <= 1 || (this.currentValue.length === 2 && this.currentValue.startsWith("-"))) {
      this.currentValue = "0";
    } else {
      this.currentValue = this.currentValue.slice(0, -1);
    }
  }

  loadValue(rawValue) {
    if (this.hasError() || this.justEvaluated) {
      this.clear();
    }
    this.currentValue = String(rawValue);
    this.waitingForSecondOperand = false;
    this.justEvaluated = false;
  }

  setError(message) {
    this.errorMessage = message;
    this.previousValue = null;
    this.operator = null;
    this.waitingForSecondOperand = false;
    this.justEvaluated = false;
  }
}

/* --------------------------------------------------------------------------
   3. Servicio de persistencia segura (localStorage)
   -------------------------------------------------------------------------- */

const StorageService = {
  getHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveHistory(items) {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(items));
    } catch {
      // Ignora silenciosamente si el navegador bloquea localStorage
    }
  },

  getTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      if (saved === "light" || saved === "dark") {
        return saved;
      }
    } catch {
      // Fallback abajo
    }
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  },

  saveTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      // Ignora silenciosamente
    }
  },

  getMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MODE);
      if (saved === "standard" || saved === "scientific") {
        return saved;
      }
    } catch {
      // Fallback abajo
    }
    return "standard";
  },

  saveMode(mode) {
    try {
      localStorage.setItem(STORAGE_KEYS.MODE, mode);
    } catch {
      // Ignora silenciosamente
    }
  },

  getAngleMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ANGLE);
      if (saved === "DEG" || saved === "RAD") {
        return saved;
      }
    } catch {
      // Fallback abajo
    }
    return "DEG";
  },

  saveAngleMode(angleMode) {
    try {
      localStorage.setItem(STORAGE_KEYS.ANGLE, angleMode);
    } catch {
      // Ignora silenciosamente
    }
  },
};

/* --------------------------------------------------------------------------
   4. Controlador de interfaz (DOM, eventos, teclado, historial y tema)
   -------------------------------------------------------------------------- */

const calculator = new CalculatorEngine();
let historyItems = StorageService.getHistory();
let toastTimeoutId = null;

// Referencias al DOM
const calculatorCard = document.getElementById("calculator-card");
const expressionDisplay = document.getElementById("expression-display");
const resultDisplay = document.getElementById("result-display");
const scientificPanel = document.getElementById("scientific-panel");
const operatorButtons = document.querySelectorAll('[data-action="operator"]');
const copyBtn = document.getElementById("copy-btn");

const modeButtons = document.querySelectorAll(".mode-btn");
const angleOptionButtons = document.querySelectorAll(".angle-option");

const bannerSlides = document.querySelectorAll(".banner-slide");
const bannerDots = document.querySelectorAll(".banner-dot");
const bannerCaptionText = document.getElementById("banner-caption-text");

const historyList = document.getElementById("history-list");
const historyEmpty = document.getElementById("history-empty");
const historyCount = document.getElementById("history-count");
const clearHistoryBtn = document.getElementById("clear-history-btn");

const themeToggleBtn = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const themeLabel = document.getElementById("theme-label");
const toastEl = document.getElementById("toast");

const BANNER_INTERVAL_MS = 4000;
let currentBannerIndex = 0;
let bannerTimerId = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  clearTimeout(toastTimeoutId);
  toastTimeoutId = setTimeout(() => {
    toastEl.classList.remove("is-visible");
  }, 1800);
}

function renderDisplay() {
  expressionDisplay.textContent = calculator.expression;

  resultDisplay.classList.remove("is-medium", "is-small", "is-error");

  if (calculator.hasError()) {
    resultDisplay.textContent = calculator.errorMessage;
    resultDisplay.classList.add("is-error");
  } else {
    const formatted = formatNumber(calculator.currentValue);
    resultDisplay.textContent = formatted;

    if (formatted.length > 13) {
      resultDisplay.classList.add("is-small");
    } else if (formatted.length > 9) {
      resultDisplay.classList.add("is-medium");
    }
  }

  // Resaltar visualmente el operador activo mientras espera el segundo número
  operatorButtons.forEach((btn) => {
    const isSelected =
      calculator.waitingForSecondOperand && btn.dataset.value === calculator.operator;
    btn.classList.toggle("is-selected", isSelected);
  });
}

function renderHistory() {
  historyList.innerHTML = "";

  const total = historyItems.length;
  historyCount.textContent =
    total === 1 ? "1 operación guardada" : `${total} operaciones guardadas`;
  clearHistoryBtn.disabled = total === 0;
  historyEmpty.classList.toggle("is-hidden", total > 0);

  historyItems.forEach((entry) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "history-item-btn";
    button.title = "Clic para reutilizar este resultado";

    const exprSpan = document.createElement("span");
    exprSpan.className = "history-item-expression";
    exprSpan.textContent = entry.expression;

    const resultSpan = document.createElement("span");
    resultSpan.className = "history-item-result";
    resultSpan.textContent = formatNumber(entry.result);

    button.append(exprSpan, resultSpan);
    button.addEventListener("click", () => {
      calculator.loadValue(entry.result);
      renderDisplay();
      showToast(`Resultado ${formatNumber(entry.result)} cargado`);
    });

    li.appendChild(button);
    historyList.appendChild(li);
  });
}

function addHistoryEntry(entry) {
  if (!entry) return;
  historyItems = [entry, ...historyItems].slice(0, MAX_HISTORY_ITEMS);
  StorageService.saveHistory(historyItems);
  renderHistory();
}

function handleAction(action, value) {
  let historyEntry = null;

  switch (action) {
    case "digit":
      calculator.inputDigit(value);
      break;
    case "decimal":
      calculator.inputDecimal();
      break;
    case "operator":
      historyEntry = calculator.chooseOperator(value);
      break;
    case "equals":
      historyEntry = calculator.evaluate();
      break;
    case "clear":
      calculator.clear();
      break;
    case "backspace":
      calculator.backspace();
      break;
    case "percent":
      calculator.applyPercent();
      break;
    case "toggle-sign":
      calculator.toggleSign();
      break;
    case "scientific":
      historyEntry = calculator.applyScientific(value);
      break;
    case "constant":
      calculator.insertConstant(value);
      break;
    default:
      return;
  }

  if (historyEntry) {
    addHistoryEntry(historyEntry);
  }
  renderDisplay();
}

function flashKeyButton(keyValue) {
  const matchingBtn = calculatorCard.querySelector(`[data-key="${CSS.escape(keyValue)}"]`);
  if (!matchingBtn) return;

  matchingBtn.classList.add("is-pressed");
  setTimeout(() => matchingBtn.classList.remove("is-pressed"), 120);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const isDark = theme === "dark";
  themeIcon.textContent = isDark ? "☀️" : "🌙";
  themeLabel.textContent = isDark ? "Modo claro" : "Modo oscuro";
  StorageService.saveTheme(theme);
}

function applyMode(mode) {
  const isScientific = mode === "scientific";
  scientificPanel.classList.toggle("is-hidden", !isScientific);
  calculatorCard.classList.toggle("is-scientific", isScientific);

  modeButtons.forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  StorageService.saveMode(mode);
}

function applyAngleMode(angleMode) {
  calculator.setAngleMode(angleMode);
  angleOptionButtons.forEach((btn) => {
    const active = btn.dataset.angle === angleMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  StorageService.saveAngleMode(angleMode);
}

/* Carrusel automático del banner (cambia cada 4 segundos + puntitos clicables) */
function showBannerSlide(index) {
  if (bannerSlides.length === 0) return;

  currentBannerIndex = ((index % bannerSlides.length) + bannerSlides.length) % bannerSlides.length;

  bannerSlides.forEach((slide, i) => {
    slide.classList.toggle("is-active", i === currentBannerIndex);
  });

  bannerDots.forEach((dot, i) => {
    const active = i === currentBannerIndex;
    dot.classList.toggle("is-active", active);
    dot.setAttribute("aria-selected", String(active));
  });

  const activeSlide = bannerSlides[currentBannerIndex];
  if (bannerCaptionText && activeSlide?.dataset.caption) {
    bannerCaptionText.textContent = activeSlide.dataset.caption;
  }
}

function startBannerAutoplay() {
  clearInterval(bannerTimerId);
  bannerTimerId = setInterval(() => {
    showBannerSlide(currentBannerIndex + 1);
  }, BANNER_INTERVAL_MS);
}

bannerDots.forEach((dot) => {
  dot.addEventListener("click", () => {
    const targetIndex = Number(dot.dataset.slide);
    showBannerSlide(targetIndex);
    startBannerAutoplay();
  });
});

/* Eventos de clic en ambos teclados (normal y científico) */
calculatorCard.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  handleAction(button.dataset.action, button.dataset.value);
});

/* Cambio de modo Normal / Científica */
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    applyMode(btn.dataset.mode);
  });
});

/* Cambio entre DEG y RAD */
angleOptionButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = btn.dataset.angle;
    if (next === calculator.angleMode) return;
    applyAngleMode(next);
    showToast(next === "DEG" ? "Ángulos en grados (DEG)" : "Ángulos en radianes (RAD)");
  });
});

/* Eventos del teclado físico */
window.addEventListener("keydown", (event) => {
  const { key } = event;

  if (/^[0-9]$/.test(key)) {
    handleAction("digit", key);
    flashKeyButton(key);
    return;
  }

  if (key === "." || key === ",") {
    event.preventDefault();
    handleAction("decimal");
    flashKeyButton(".");
    return;
  }

  if (["+", "-", "*", "/", "^"].includes(key)) {
    event.preventDefault();
    handleAction("operator", key);
    flashKeyButton(key);
    return;
  }

  if (key === "Enter" || key === "=") {
    event.preventDefault();
    handleAction("equals");
    flashKeyButton("Enter");
    return;
  }

  if (key === "Backspace") {
    event.preventDefault();
    handleAction("backspace");
    flashKeyButton("Backspace");
    return;
  }

  if (key === "Escape" || key === "Delete") {
    event.preventDefault();
    handleAction("clear");
    flashKeyButton("Escape");
    return;
  }

  if (key === "%") {
    event.preventDefault();
    handleAction("percent");
    flashKeyButton("%");
  }
});

/* Copiar resultado al portapapeles */
copyBtn.addEventListener("click", async () => {
  if (calculator.hasError()) {
    showToast("No hay resultado válido para copiar");
    return;
  }

  try {
    await navigator.clipboard.writeText(calculator.currentValue);
    showToast("Resultado copiado");
  } catch {
    showToast("No se pudo copiar automáticamente");
  }
});

/* Limpiar historial */
clearHistoryBtn.addEventListener("click", () => {
  historyItems = [];
  StorageService.saveHistory(historyItems);
  renderHistory();
  showToast("Historial limpiado");
});

/* Alternar modo oscuro / claro */
themeToggleBtn.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

/* Inicialización */
applyTheme(StorageService.getTheme());
applyAngleMode(StorageService.getAngleMode());
applyMode(StorageService.getMode());
renderDisplay();
renderHistory();
showBannerSlide(0);
startBannerAutoplay();
