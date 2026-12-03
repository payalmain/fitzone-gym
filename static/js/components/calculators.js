import { esc } from "./ui.js";

export function initCalculators() {
  initBmiCalculator();
  initCalorieCalculator();
}

function initBmiCalculator() {
  const form = document.getElementById("bmi-form");
  const unitSelect = document.getElementById("bmi-unit");
  const heightLabel = document.getElementById("bmi-height-label");
  const weightLabel = document.getElementById("bmi-weight-label");
  const heightInput = document.getElementById("bmi-height");
  const weightInput = document.getElementById("bmi-weight");
  const resultEl = document.getElementById("bmi-result");
  if (!form || !resultEl) return;

  const updateLabels = () => {
    const isImperial = unitSelect.value === "imperial";
    heightLabel.textContent = isImperial ? "Height (inches)" : "Height (cm)";
    weightLabel.textContent = isImperial ? "Weight (lbs)" : "Weight (kg)";
    if (isImperial && Number(heightInput.value) > 100) {
      heightInput.value = 70;
      weightInput.value = 172;
    } else if (!isImperial && Number(heightInput.value) < 100) {
      heightInput.value = 178;
      weightInput.value = 78;
    }
  };

  const calculate = () => {
    const isImperial = unitSelect.value === "imperial";
    const h = parseFloat(heightInput.value);
    const w = parseFloat(weightInput.value);
    if (!h || !w || h <= 0 || w <= 0) {
      resultEl.innerHTML = `<p style="color:#fca5a5;">Enter valid positive height and weight values.</p>`;
      return;
    }
    const bmi = isImperial ? (w / (h * h)) * 703 : w / Math.pow(h / 100, 2);
    const rounded = bmi.toFixed(1);

    let category = "Healthy Weight";
    let color = "#a3e635";
    let activeIdx = 1;
    let rec = "Recommended: Strength Training + Muscle Building splits.";

    if (bmi < 18.5) {
      category = "Underweight";
      color = "#38bdf8";
      activeIdx = 0;
      rec = "Recommended: Muscle Building hypertrophy + progressive surplus.";
    } else if (bmi < 25) {
      category = "Healthy Weight";
      color = "#a3e635";
      activeIdx = 1;
      rec = "Recommended: CrossFit, Strength Training & Athletic Mobility.";
    } else if (bmi < 30) {
      category = "Overweight";
      color = "#fbbf24";
      activeIdx = 2;
      rec = "Recommended: Weight Loss HIIT + 3x/week Resistance Training.";
    } else {
      category = "High Body Mass";
      color = "#ef4444";
      activeIdx = 3;
      rec = "Recommended: Personal Training + Low-Impact Cardio & Fat Loss.";
    }

    const bars = ["#38bdf8", "#a3e635", "#fbbf24", "#ef4444"]
      .map(
        (c, i) =>
          `<div class="bmi-bar ${i === activeIdx ? "active" : ""}" style="background:${c};color:${c};"></div>`
      )
      .join("");

    resultEl.innerHTML = `
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;">
        <div>
          <span style="font-size:0.78rem;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.08em;">Your BMI Score</span>
          <div style="font-size:2.1rem;font-weight:800;font-family:var(--font-display);color:${color};">${esc(rounded)}</div>
        </div>
        <span class="status-badge" style="background:rgba(255,255,255,0.08);color:${color};">${esc(category)}</span>
      </div>
      <div class="bmi-scale">${bars}</div>
      <p style="font-size:0.86rem;color:var(--text-secondary);margin-top:8px;">${esc(rec)}</p>
    `;
  };

  unitSelect.addEventListener("change", () => {
    updateLabels();
    calculate();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    calculate();
  });
  calculate();
}

function initCalorieCalculator() {
  const form = document.getElementById("calorie-form");
  const resultEl = document.getElementById("calorie-result");
  if (!form || !resultEl) return;

  const calculate = () => {
    const gender = document.getElementById("cal-gender").value;
    const age = parseFloat(document.getElementById("cal-age").value);
    const height = parseFloat(document.getElementById("cal-height").value);
    const weight = parseFloat(document.getElementById("cal-weight").value);
    const activity = parseFloat(document.getElementById("cal-activity").value);
    const goal = document.getElementById("cal-goal").value;

    if (!age || !height || !weight || age < 14 || height < 100 || weight < 30) {
      resultEl.innerHTML = `<p style="color:#fca5a5;">Please enter realistic age, height (cm), and weight (kg).</p>`;
      return;
    }

    // Mifflin-St Jeor Equation
    const base = 10 * weight + 6.25 * height - 5 * age;
    const bmr = gender === "male" ? base + 5 : base - 161;
    const tdee = bmr * activity;

    let target = tdee;
    let label = "Daily Maintenance";
    if (goal === "cut") {
      target = Math.max(1200, tdee - 450);
      label = "Fat Loss Target (-450 kcal)";
    } else if (goal === "bulk") {
      target = tdee + 300;
      label = "Lean Muscle Gain (+300 kcal)";
    }

    const targetRound = Math.round(target);
    const proteinG = Math.round(weight * 2.0);
    const fatG = Math.round((targetRound * 0.27) / 9);
    const carbsG = Math.max(40, Math.round((targetRound - proteinG * 4 - fatG * 9) / 4));

    resultEl.innerHTML = `
      <div style="display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <div>
          <span style="font-size:0.78rem;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.08em;">${esc(label)}</span>
          <div style="font-size:2.1rem;font-weight:800;font-family:var(--font-display);color:var(--accent-orange);">${targetRound.toLocaleString()} <span style="font-size:1rem;color:var(--text-secondary);">kcal/day</span></div>
        </div>
        <div style="text-align:right;font-size:0.82rem;color:var(--text-secondary);">
          <div>BMR: <strong>${Math.round(bmr)} kcal</strong></div>
          <div>TDEE: <strong>${Math.round(tdee)} kcal</strong></div>
        </div>
      </div>
      <div class="macro-grid">
        <div class="macro-chip">
          <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;">Protein</div>
          <div style="font-size:1.15rem;font-weight:800;color:var(--accent-lime);">${proteinG}g</div>
        </div>
        <div class="macro-chip">
          <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;">Carbs</div>
          <div style="font-size:1.15rem;font-weight:800;color:var(--text-primary);">${carbsG}g</div>
        </div>
        <div class="macro-chip">
          <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;">Healthy Fats</div>
          <div style="font-size:1.15rem;font-weight:800;color:#38bdf8;">${fatG}g</div>
        </div>
      </div>
    `;
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    calculate();
  });
  calculate();
}
