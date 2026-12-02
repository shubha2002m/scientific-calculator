const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const angleToggleBtn = document.getElementById("angle-toggle");
const memoryIndicator = document.getElementById("memory-indicator");

let expression = "";
let lastAnswer = 0;
let memory = 0;
let isDegree = true;
let justEvaluated = false;

// Toggle DEG / RAD mode
angleToggleBtn.addEventListener("click", () => {
  isDegree = !isDegree;
  angleToggleBtn.textContent = isDegree ? "DEG" : "RAD";
});

// Handle button clicks
document.querySelector(".buttons").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const insertVal = btn.dataset.insert;
  const action = btn.dataset.action;

  if (insertVal !== undefined) {
    handleInsert(insertVal);
  } else if (action) {
    handleAction(action);
  }
});

// Keyboard support
document.addEventListener("keydown", (e) => {
  const key = e.key;
  if (/^[0-9+\-*/().%^!]$/.test(key)) {
    handleInsert(key);
  } else if (key === "Enter" || key === "=") {
    e.preventDefault();
    handleAction("equals");
  } else if (key === "Backspace") {
    handleAction("del");
  } else if (key === "Escape") {
    handleAction("ac");
  }
});

function handleInsert(token) {
  if (justEvaluated) {
    // Continue calculation if an operator is pressed; otherwise start fresh
    if (/^[+\-*/^%!]$/.test(token)) {
      expression = String(lastAnswer);
    } else {
      expression = "";
    }
    justEvaluated = false;
  }
  expression += token;
  updateDisplay();
}

function handleAction(action) {
  switch (action) {
    case "ac":
      expression = "";
      resultEl.textContent = "0";
      justEvaluated = false;
      break;
    case "del":
      if (justEvaluated) {
        expression = "";
        justEvaluated = false;
      } else {
        expression = expression.slice(0, -1);
      }
      break;
    case "ans":
      handleInsert("Ans");
      return;
    case "mc":
      memory = 0;
      updateMemoryBadge();
      return;
    case "mr":
      handleInsert(String(memory));
      return;
    case "m+":
      memory += Number(resultEl.textContent) || 0;
      updateMemoryBadge();
      return;
    case "m-":
      memory -= Number(resultEl.textContent) || 0;
      updateMemoryBadge();
      return;
    case "equals":
      evaluateExpression();
      return;
  }
  updateDisplay();
}

function updateDisplay() {
  expressionEl.textContent = expression;
}

function updateMemoryBadge() {
  memoryIndicator.textContent = memory !== 0 ? `M = ${formatNumber(memory)}` : "";
}

// Helper math functions respecting DEG/RAD
function toRad(val) {
  return isDegree ? (val * Math.PI) / 180 : val;
}

function fromRad(val) {
  return isDegree ? (val * 180) / Math.PI : val;
}

function factorial(n) {
  if (n < 0 || !Number.isInteger(n)) throw new Error("Domain Error");
  if (n > 170) return Infinity;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function formatNumber(num) {
  if (!Number.isFinite(num)) {
    if (Number.isNaN(num)) throw new Error("Domain Error");
    throw new Error("Division by Zero");
  }
  // Clean floating-point noise like sin(180 deg) = 1.22e-16
  const rounded = Math.abs(num) < 1e-12 ? 0 : Number(num.toPrecision(12));
  return String(rounded);
}

function evaluateExpression() {
  if (!expression.trim()) return;

  try {
    // Auto-close any unclosed parentheses
    const openCount = (expression.match(/\(/g) || []).length;
    const closeCount = (expression.match(/\)/g) || []).length;
    let parsed = expression + ")".repeat(Math.max(0, openCount - closeCount));

    // Handle factorials (e.g., 5! -> factorial(5))
    parsed = parsed.replace(/(\d+(\.\d+)?)\!/g, "factorial($1)");

    // Replace constants, Ans, powers, and scientific functions
    parsed = parsed
      .replace(/\bAns\b/g, `(${lastAnswer})`)
      .replace(/\bpi\b/g, `(${Math.PI})`)
      .replace(/\be\b/g, `(${Math.E})`)
      .replace(/\^/g, "**")
      .replace(/\basin\(/g, "calcAsin(")
      .replace(/\bacos\(/g, "calcAcos(")
      .replace(/\batan\(/g, "calcAtan(")
      .replace(/\bsin\(/g, "calcSin(")
      .replace(/\bcos\(/g, "calcCos(")
      .replace(/\btan\(/g, "calcTan(")
      .replace(/\blog\(/g, "Math.log10(")
      .replace(/\bln\(/g, "Math.log(")
      .replace(/\bsqrt\(/g, "Math.sqrt(");

    // Block unexpected characters before evaluation
    if (/[^0-9+\-*/().,% \w]/.test(parsed)) {
      throw new Error("Syntax Error");
    }

    const scope = {
      calcSin: (x) => Math.sin(toRad(x)),
      calcCos: (x) => Math.cos(toRad(x)),
      calcTan: (x) => {
        if (isDegree && Math.abs(x % 180) === 90) throw new Error("Domain Error");
        return Math.tan(toRad(x));
      },
      calcAsin: (x) => fromRad(Math.asin(x)),
      calcAcos: (x) => fromRad(Math.acos(x)),
      calcAtan: (x) => fromRad(Math.atan(x)),
      factorial,
      Math,
    };

    const fn = new Function(...Object.keys(scope), `"use strict"; return (${parsed});`);
    const rawResult = fn(...Object.values(scope));
    const formatted = formatNumber(rawResult);

    expressionEl.textContent = expression + " =";
    resultEl.textContent = formatted;
    lastAnswer = Number(formatted);
    justEvaluated = true;
  } catch (err) {
    expressionEl.textContent = expression;
    resultEl.textContent = err.message || "Syntax Error";
    justEvaluated = true;
  }
}