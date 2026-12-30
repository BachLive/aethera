// --- 1. НАСТРОЙКИ И ЛУННЫЙ КАЛЕНДАРЬ ---
const ORACLE_AI_URL = "https://" + "bdzvwupijykcnovetley.supabase.co/functions/v1/bach-ai";
let currentCalc = null;

window.addEventListener("DOMContentLoaded", () => {
  const todayStr = new Date().toISOString().split("T").shift();
  const targetInp = document.getElementById("target-date");
  if (targetInp) targetInp.value = todayStr;
  updateMoonHeader(new Date());
});

function getMoonInfo(dateObj) {
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  const synodicMonth = 29.530588853 * 86400000;
  const diff = dateObj.getTime() - knownNewMoon;
  const phase = ((diff % synodicMonth) + synodicMonth) % synodicMonth;
  const lunarDay = Math.floor(phase / 86400000) + 1;

  let phaseName = "Растущая Луна 🌒";
  if (lunarDay === 1 || lunarDay >= 29) phaseName = "Новолуние 🌑";
  else if (lunarDay >= 7 && lunarDay <= 8) phaseName = "Первая четверть 🌓";
  else if (lunarDay >= 14 && lunarDay <= 16) phaseName = "Полнолуние 🌕";
  else if (lunarDay > 16 && lunarDay <= 22) phaseName = "Убывающая Луна 🌖";
  else if (lunarDay >= 23 && lunarDay <= 28) phaseName = "Последняя четверть 🌗";

  return { lunarDay, phaseName };
}

function updateMoonHeader(dateObj) {
  const moon = getMoonInfo(dateObj);
  const el = document.getElementById("moon-header");
  if (el) el.textContent = `${moon.lunarDay}-е лунные сутки • ${moon.phaseName}`;
  const orb = document.getElementById("moon-orb");
  if (orb && moon) {
    const shift = Math.round(((moon.lunarDay - 15) / 15) * 14);
    orb.style.boxShadow = `0 0 14px rgba(247, 207, 120, 0.65), inset ${shift}px -2px 10px rgba(10, 5, 24, 0.92)`;
  }
  return moon;
}

function sumDigits(num) {
  return String(Math.abs(num)).split("").reduce((acc, d) => acc + Number(d), 0);
}

function reduceTo9(num) {
  let n = Math.abs(Number(num));
  while (n > 9) n = sumDigits(n);
  return n === 0 ? 9 : n;
}

function reduceLifePath(num) {
  let n = Math.abs(Number(num));
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
    n = sumDigits(n);
  }
  return n === 0 ? 9 : n;
}

function reduceTo22(num) {
  let n = Math.abs(Number(num));
  while (n > 22) n = sumDigits(n);
  return n === 0 ? 22 : n;
}
// --- 2. ТОЧНЫЕ ФОРМУЛЫ РАСЧЁТОВ ---
function parseDateParts(dateStr) {
  const parts = dateStr.split("-");
  return {
    y: Number(parts.shift()),
    m: Number(parts.shift()),
    d: Number(parts.shift())
  };
}

function computeNameNumbers(rawName) {
  const clean = (rawName || "").toUpperCase().replace(/[^А-ЯЁA-Z]/g, "");
  if (!clean) return null;

  let total = 0, vowels = 0, consonants = 0;
  for (const ch of clean) {
    const val = LETTER_VALUES[ch] || 0;
    if (!val) continue;
    total += val;
    if (VOWEL_LETTERS.has(ch)) vowels += val;
    else consonants += val;
  }
  if (!total) return null;

  return {
    nameNum: reduceTo9(total),
    soulNum: vowels ? reduceTo9(vowels) : reduceTo9(total),
    persNum: consonants ? reduceTo9(consonants) : reduceTo9(total)
  };
}

function computeGuaNumber(birthYear, gender) {
  const lastTwo = birthYear % 100;
  const s = reduceTo9(lastTwo);
  let gua = 1;

  if (birthYear < 2000) {
    gua = gender === "male" ? reduceTo9(10 - s) : reduceTo9(s + 5);
  } else {
    gua = gender === "male" ? (9 - s === 0 ? 9 : reduceTo9(9 - s)) : reduceTo9(s + 6);
  }

  if (gua === 5) gua = gender === "male" ? 2 : 8;
  return gua;
}

function computePythagorasMatrix(birthStr) {
  const { y, m, d } = parseDateParts(birthStr);
  const rawStr = `${d}${m}${y}`;
  let num1 = 0;
  for (const ch of rawStr) num1 += Number(ch);

  const num2 = sumDigits(num1);
  const firstDayDigit = Number(String(d).replace(/^0+/, "").charAt(0) || 1);
  const num3 = Math.abs(num1 - 2 * firstDayDigit);
  const num4 = sumDigits(num3);

  const allStr = `${d}${m}${y}${num1}${num2}${num3}${num4}`;
  const cells = { 1: "", 2: "", 3: "", 4: "", 5: "", 6: "", 7: "", 8: "", 9: "" };
  for (const ch of allStr) {
    const n = Number(ch);
    if (n >= 1 && n <= 9) cells[n] += String(n);
  }
  return { cells, num1, num2, num3, num4 };
}

function detectKarmicDebt(birthStr, num1) {
  const { d, m, y } = parseDateParts(birthStr);
  const isDebt = (n) => n === 13 || n === 14 || n === 16 || n === 19;
  if (isDebt(d)) return d;
  if (isDebt(num1)) return num1;
  const fullSum = d + m + sumDigits(y);
  if (isDebt(fullSum)) return fullSum;
  return null;
}

function computeBiorhythms(birthStr, targetStr) {
  const bDate = new Date(birthStr + "T00:00:00");
  const tDate = new Date(targetStr + "T00:00:00");
  const daysLived = Math.max(1, Math.floor((tDate - bDate) / 86400000));

  const phys = Math.round(((Math.sin((2 * Math.PI * daysLived) / 23) + 1) / 2) * 100);
  const emot = Math.round(((Math.sin((2 * Math.PI * daysLived) / 28) + 1) / 2) * 100);
  const intl = Math.round(((Math.sin((2 * Math.PI * daysLived) / 33) + 1) / 2) * 100);

  return { daysLived, phys, emot, intl };
}

function computePowerHours(personalDay, guaNum) {
  const startH = 9 + ((personalDay * 3 + guaNum) % 9);
  const startM = (personalDay * 15) % 60;
  const endH = startH + 2;
  const endM = (startM + 20) % 60;
  const fmt = (h, m) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  return `${fmt(startH, startM)} — ${fmt(endH, endM)}`;
}

function computeNumerology(birthStr, targetStr, userName, gender) {
  const b = parseDateParts(birthStr);
  const t = parseDateParts(targetStr);

  const lifePath = reduceLifePath(reduceLifePath(b.d) + reduceLifePath(b.m) + reduceLifePath(b.y));
  const personalYear = reduceTo9(reduceTo9(b.d) + reduceTo9(b.m) + reduceTo9(t.y));
  const personalMonth = reduceTo9(personalYear + t.m);
  const personalDay = reduceTo9(personalMonth + t.d);

  const birthArcana = reduceTo22(b.d);
  const dateArcana = reduceTo22(t.d + t.m + sumDigits(t.y));
  const dayArcana = reduceTo22(birthArcana + dateArcana);
  const cardArcana = reduceTo22(dayArcana + personalDay);

  const mc1 = reduceTo9(b.d);
  const mc2 = reduceTo9(b.m);
  const mc3 = reduceTo9(b.y);
  const mc4 = reduceTo9(mc1 + mc2 + mc3);
  const moneyCode = `${mc1}${mc2}${mc3}${mc4}`;

  const guaNum = computeGuaNumber(b.y, gender);
  const nameCodes = computeNameNumbers(userName);
  const pyth = computePythagorasMatrix(birthStr);
  const karmicDebt = detectKarmicDebt(birthStr, pyth.num1);
  const bio = computeBiorhythms(birthStr, targetStr);
  const powerHours = computePowerHours(personalDay, guaNum);

  return {
    birthStr, targetStr, userName, gender,
    lifePath, personalYear, personalMonth, personalDay,
    dayArcana, cardArcana, moneyCode, guaNum, nameCodes,
    pyth, karmicDebt, bio, powerHours
  };
}
// --- 3. ВЫВОД ПРОГНОЗА НА ЭКРАН ---
function calculateAll() {
  const userName = (document.getElementById("user-name").value || "").trim();
  const gender = document.getElementById("user-gender").value || "female";
  const birthVal = document.getElementById("birth-date").value;
  let targetVal = document.getElementById("target-date").value;

  if (!birthVal) return alert("Пожалуйста, укажите вашу дату рождения ✨");
  if (!targetVal) {
    targetVal = new Date().toISOString().split("T").shift();
    document.getElementById("target-date").value = targetVal;
  }

  const calc = computeNumerology(birthVal, targetVal, userName, gender);
  currentCalc = calc;

  const targetDateObj = new Date(targetVal + "T12:00:00");
  calc.moon = updateMoonHeader(targetDateObj);

  const dayInfo = DAILY_DATA[calc.personalDay];
  const meters = DAY_METERS[calc.personalDay];
  const dayArc = ARCANA_22[calc.dayArcana];
  const cardArc = ARCANA_22[calc.cardArcana];
  const monthInfo = CYCLE_DATA[calc.personalMonth];
  const yearInfo = CYCLE_DATA[calc.personalYear];
  const lpInfo = LIFE_PATH_DATA[calc.lifePath];
  const guaInfo = GUA_DATA[calc.guaNum];

  // Вкладка 1: Сегодня
  document.getElementById("day-num-badge").textContent = `Персональный день ${calc.personalDay} • ${dayArc.roman} Аркан`;
  document.getElementById("day-arcana-title").textContent = dayInfo.title;
  document.getElementById("day-motto").textContent = `«${dayInfo.motto}»`;
  document.getElementById("m-energy").textContent = meters.e + "%";
  document.getElementById("m-money").textContent = meters.m + "%";
  document.getElementById("m-love").textContent = meters.l + "%";

  const be = document.getElementById("bar-energy");
  const bm = document.getElementById("bar-money");
  const bl = document.getElementById("bar-love");
  if (be) be.style.width = "0%";
  if (bm) bm.style.width = "0%";
  if (bl) bl.style.width = "0%";
  setTimeout(() => {
    if (be) be.style.width = meters.e + "%";
    if (bm) bm.style.width = meters.m + "%";
    if (bl) bl.style.width = meters.l + "%";
  }, 60);

  document.getElementById("power-hour-val").textContent = calc.powerHours;
  document.getElementById("day-greeting-head").textContent = userName
    ? `📜 Послание для вас, ${userName}`
    : "📜 Суть сегодняшнего дня";

  const genderNote = gender === "female"
    ? "Для женской энергии этот день особенно благоприятно проживать через мягкость, интуицию и доверие потоку."
    : "Для мужской энергии этот день раскрывается через чёткую стратегию, фокус на цели и уверенное действие.";

  document.getElementById("day-desc").textContent = `${dayInfo.desc} По Матрице Судьбы день проходит под энергией «${dayArc.name}»: ${dayArc.text} ${genderNote}`;
  document.getElementById("day-do").textContent = dayInfo.do;
  document.getElementById("day-avoid").textContent = dayInfo.avoid;

  // Биоритмы
  document.getElementById("bio-lived-days").textContent = `Прожито дней: ${calc.bio.daysLived.toLocaleString("ru-RU")}`;
  document.getElementById("bio-phys-val").textContent = calc.bio.phys + "%";
  document.getElementById("bio-emot-val").textContent = calc.bio.emot + "%";
  document.getElementById("bio-intl-val").textContent = calc.bio.intl + "%";
  document.getElementById("bio-phys-bar").style.width = calc.bio.phys + "%";
  document.getElementById("bio-emot-bar").style.width = calc.bio.emot + "%";
  document.getElementById("bio-intl-bar").style.width = calc.bio.intl + "%";

  const bestBio = calc.bio.phys >= calc.bio.emot && calc.bio.phys >= calc.bio.intl
    ? "сегодня на пике физическая выносливость — отлично пройдут дела, спорт и поездки."
    : calc.bio.emot >= calc.bio.intl
      ? "сегодня на пике эмоциональный фон — доверяйте интуиции, творчеству и общению."
      : "сегодня на пике интеллект — лучшее время для расчётов, обучения и важных решений.";
  document.getElementById("bio-summary").textContent = `По вашему ритму с момента рождения ${bestBio}`;

  document.getElementById("day-color").textContent = dayInfo.color;
  document.getElementById("day-stone").textContent = dayInfo.stone;
  document.getElementById("day-lucky").textContent = dayInfo.lucky;
  document.getElementById("day-affirmation").textContent = `«${dayInfo.affirmation}»`;

  document.getElementById("ai-oracle-text").textContent =
    "Нажмите «Получить совет», чтобы нейросеть соединила вашу Психоматрицу, биоритмы, число Гуа и Аркан дня в личное послание.";

  // Вкладка 2: Месяц и Год
  document.getElementById("month-badge").textContent = `Персональный месяц: ${calc.personalMonth}`;
  document.getElementById("month-title").textContent = monthInfo.month.split(":").shift();
  document.getElementById("month-desc").textContent = monthInfo.month;

  document.getElementById("year-badge").textContent = `Персональный год: ${calc.personalYear}`;
  document.getElementById("year-title").textContent = yearInfo.year.split(":").shift();
  document.getElementById("year-desc").textContent = yearInfo.year;

  // Вкладка 3: Судьба, Психоматрица и Коды
  document.getElementById("lifepath-badge").textContent = `Код судьбы: ${calc.lifePath}`;
  document.getElementById("lifepath-title").textContent = lpInfo.title;
  document.getElementById("lifepath-desc").textContent = lpInfo.desc;

  const notes = [];
  for (let i = 1; i <= 9; i++) {
    const cellEl = document.getElementById("pyth-" + i);
    const val = calc.pyth.cells[i];
        if (cellEl) {
      cellEl.textContent = val || "○";
      cellEl.classList.toggle("empty", !val);
    }
    if (PYTH_TRAITS[i]) {
      if (val.length >= 3) notes.push(PYTH_TRAITS[i].strong);
      else if (val.length === 0) notes.push(PYTH_TRAITS[i].weak);
    }
  }
  const baseSummary = notes.slice(0, 2).join(" ") || "Ваша Психоматрица сбалансирована: энергии распределены гармонично без резких перекосов.";
  document.getElementById("pyth-summary").textContent =
    baseSummary + " Значок «○» означает не отсутствие качества, а свободную зону: в этих сферах у вас нет жёстких кармических рамок, и вы развиваете их так, как захотите сами.";

  if (calc.karmicDebt && KARMA_DEBT_DATA[calc.karmicDebt]) {
    document.getElementById("karma-badge").textContent = `Обнаружен кармический код: ${calc.karmicDebt}`;
    document.getElementById("karma-title").textContent = KARMA_DEBT_DATA[calc.karmicDebt].title;
    document.getElementById("karma-desc").textContent = KARMA_DEBT_DATA[calc.karmicDebt].desc;
  } else {
    document.getElementById("karma-badge").textContent = "Кармический статус: Чистый поток";
    document.getElementById("karma-title").textContent = "Свобода выбора без кармических долгов";
    document.getElementById("karma-desc").textContent = `В вашей дате нет тяжёлых кармических долгов (13, 14, 16, 19). Главный урок на выбранную дату раскрывается через ${dayArc.name}: ${dayArc.text}`;
  }

  if (calc.nameCodes) {
    document.getElementById("name-code-badge").textContent = `Вибрация имени: ${userName}`;
    document.getElementById("name-code-title").textContent = `Код Имени (${calc.nameCodes.nameNum}) и Души (${calc.nameCodes.soulNum})`;
    document.getElementById("val-name-num").textContent = calc.nameCodes.nameNum;
    document.getElementById("val-soul-num").textContent = calc.nameCodes.soulNum;
    document.getElementById("val-pers-num").textContent = calc.nameCodes.persNum;
    document.getElementById("name-code-desc").textContent = NAME_VIBRATION_DATA[calc.nameCodes.nameNum];
  } else {
    document.getElementById("name-code-badge").textContent = "Вибрация имени";
    document.getElementById("name-code-title").textContent = "Укажите имя выше для расчёта";
    document.getElementById("val-name-num").textContent = "—";
    document.getElementById("val-soul-num").textContent = "—";
    document.getElementById("val-pers-num").textContent = "—";
    document.getElementById("name-code-desc").textContent = "Введите ваше имя на главном экране, чтобы вычислить Число Имени, Число Души и Число Личности по Пифагору.";
  }

  document.getElementById("gua-badge").textContent = `Число Гуа: ${calc.guaNum} (${gender === "female" ? "Женский расчёт" : "Мужской расчёт"})`;
  document.getElementById("gua-title").textContent = `Стихия: ${guaInfo.element} • ${guaInfo.group}`;
  document.getElementById("gua-desc").textContent = `${guaInfo.desc} Счастливые направления: ${guaInfo.dirs}.`;
  document.getElementById("money-code-val").textContent = calc.moneyCode;

  // Вкладка 4: Карта дня
  const tarotEl = document.getElementById("tarot-card");
  if (tarotEl) tarotEl.classList.remove("flipped");
  document.getElementById("tc-num").textContent = cardArc.roman;
  document.getElementById("tc-name").textContent = cardArc.name;
  document.getElementById("tc-text").textContent = cardArc.text;

  document.getElementById("welcome-box").classList.add("hidden");
  document.getElementById("main-content").classList.remove("hidden");
}
// --- 4. СОВМЕСТИМОСТЬ ПАРТНЁРОВ ---
function calculateCompatibility() {
  const b1 = document.getElementById("birth-date").value;
  const b2 = document.getElementById("partner-date").value;
  if (!b1) return alert("Сначала введите вашу дату рождения сверху ✨");
  if (!b2) return alert("Укажите дату рождения партнёра 💞");

  const c1 = computeNumerology(b1, b1, "", "female");
  const c2 = computeNumerology(b2, b2, "", "male");
  const unionArcNum = reduceTo22(c1.lifePath + c2.lifePath);
  const unionArc = ARCANA_22[unionArcNum];
  const harmonyPct = 65 + ((c1.lifePath * 7 + c2.lifePath * 11) % 34);

  const box = document.getElementById("compat-result");
  box.innerHTML = `
    <div class="cycle-tag">Гармония союза: ${harmonyPct}% • ${unionArc.roman} Аркан</div>
    <h3 style="margin:6px 0;">${unionArc.name}</h3>
    <p style="margin-bottom:8px;">Ваше Число Пути: <strong>${c1.lifePath}</strong> • Число партнёра: <strong>${c2.lifePath}</strong>.</p>
    <p>${unionArc.text} Вместе вы усиливаете качества друг друга и проходите общий урок развития души.</p>
  `;
  box.classList.remove("hidden");
}

// --- 5. ПЕРЕВОРОТ КАРТЫ ДНЯ, ВКЛАДКИ И PRO ---
function flipDailyCard() {
  const card = document.getElementById("tarot-card");
  if (card) card.classList.toggle("flipped");
}

function switchTab(tabName, btnEl) {
  document.querySelectorAll(".tab-pane").forEach((el) => el.classList.add("hidden"));
  document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.remove("active"));
  const pane = document.getElementById("tab-" + tabName);
  if (pane) pane.classList.remove("hidden");
  if (btnEl) btnEl.classList.add("active");
}

function openVipModal() {
  document.getElementById("vip-modal").classList.remove("hidden");
}

function closeVipModal(e) {
  if (!e || e.target.id === "vip-modal") {
    document.getElementById("vip-modal").classList.add("hidden");
  }
}

// --- 6. ЖИВОЙ ИИ-ОРАКУЛ ---
async function askOracleAI() {
  if (!currentCalc) return alert("Сначала нажмите «Рассчитать мой код судьбы» ✨");
  const btn = document.getElementById("btn-ask-ai");
  const out = document.getElementById("ai-oracle-text");

  btn.disabled = true;
  btn.textContent = "Читаю знаки...";
  out.textContent = "🔮 Оракул соединяет вашу Психоматрицу, биоритмы, число Гуа и лунный ритм...";

  const dayArc = ARCANA_22[currentCalc.dayArcana];
  const guaInfo = GUA_DATA[currentCalc.guaNum];
  const nameLine = currentCalc.nameCodes
    ? `Имя: ${currentCalc.userName} (Число Имени: ${currentCalc.nameCodes.nameNum}, Число Души: ${currentCalc.nameCodes.soulNum})`
    : "Имя не указано";
  const genderLabel = currentCalc.gender === "female" ? "Женский" : "Мужской";
  const karmaNote = currentCalc.karmicDebt ? `Кармический долг: ${currentCalc.karmicDebt}` : "Кармических долгов нет";

  const prompt = `Ты — мудрый профессиональный нумеролог, мастер Матрицы Судьбы и таролог приложения AETHERA. Дай глубокий, вдохновляющий и точный прогноз на день (${currentCalc.targetStr}).
Данные человека:
- ${nameLine}
- Пол: ${genderLabel}
- Дата рождения: ${currentCalc.birthStr}
- Число Жизненного Пути: ${currentCalc.lifePath}, ${karmaNote}
- Биоритмы сегодня: физический ${currentCalc.bio.phys}%, эмоциональный ${currentCalc.bio.emot}%, интеллектуальный ${currentCalc.bio.intl}%
- Восточное Число Гуа: ${currentCalc.guaNum} (${guaInfo.element}), Денежный код: ${currentCalc.moneyCode}, Часы силы: ${currentCalc.powerHours}
- Персональный Год: ${currentCalc.personalYear}, Персональный Месяц: ${currentCalc.personalMonth}, Персональный День: ${currentCalc.personalDay}
- Аркан дня по Матрице Судьбы: ${dayArc.name}
- Лунный календарь: ${currentCalc.moon.lunarDay}-е лунные сутки (${currentCalc.moon.phaseName}).
Обратись к человеку по имени (если указано) с учётом пола и напиши 3 коротких абзаца на русском языке: 1) Главный посыл дня и как использовать часы силы, 2) Отношения и финансы с опорой на число Гуа, биоритмы и Аркан дня, 3) Практический совет-талисман на сегодня.`;

  try {
    const res = await fetch(ORACLE_AI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history: new Array({ role: "user", content: prompt }) })
    });
    const data = await res.json();
    if (data && data.reply) {
      out.textContent = data.reply;
    } else {
      out.textContent = "Сегодня звёзды советуют опираться на вашу интуицию и энергию " + dayArc.name + ". Сделайте один уверенный шаг к своей главной цели ✨";
    }
  } catch (err) {
    out.textContent = "Энергия дня (" + dayArc.name + ") на вашей стороне: действуйте спокойно, прислушивайтесь к знакам и берегите внутренний баланс ✨";
  } finally {
    btn.disabled = false;
    btn.textContent = "Обновить совет";
  }
}

// --- 7. ЖИВОЙ КОСМОС И ЗОЛОТЫЕ ИСКРЫ ---
(function initCosmosFX() {
  const canvas = document.getElementById("cosmos-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  const stars = new Array();
  for (let i = 0; i < 55; i++) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.6 + 0.4,
      speed: Math.random() * 0.25 + 0.06,
      phase: Math.random() * Math.PI * 2,
      gold: Math.random() > 0.45
    });
  }

  let sparks = new Array();
  function spawnSparks(x, y, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * 1.8 + 0.5;
      sparks.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.4,
        life: 1,
        r: Math.random() * 2.2 + 1
      });
    }
  }

  window.addEventListener("pointerdown", (e) => spawnSparks(e.clientX, e.clientY, 10));

  function tick() {
    ctx.clearRect(0, 0, w, h);

    stars.forEach((s) => {
      s.y -= s.speed;
      s.phase += 0.03;
      if (s.y < -5) { s.y = h + 5; s.x = Math.random() * w; }
      const alpha = 0.35 + 0.55 * Math.abs(Math.sin(s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.gold ? `rgba(247, 207, 120, ${alpha})` : `rgba(235, 225, 255, ${alpha})`;
      ctx.fill();
    });

    const nextSparks = new Array();
    sparks.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life > 0) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 222, 138, ${p.life})`;
        ctx.fill();
        nextSparks.push(p);
      }
    });
    sparks = nextSparks;

    requestAnimationFrame(tick);
  }
  tick();
})();
// --- 8. ГЕОЛОКАЦИЯ, ПЛАНЕТАРНЫЕ ЧАСЫ УДАЧИ И ТОЧНЫЕ БИОРИТМЫ ---
let userCoords = null;
let userPlaceLabel = "";
async function requestUserGeo() {
  const btn = document.getElementById("geo-btn");
  if (btn) btn.textContent = "⏳ Определяю...";

  const applyCityByIP = async () => {
    try {
      const url = "https://" + "api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=ru";
      const r = await fetch(url);
      if (r.ok) {
        const g = await r.json();
        userCoords = { lat: g.latitude || 55.75, lon: g.longitude || 37.61 };
        userPlaceLabel = g.city || g.locality || g.principalSubdivision || "Ваш регион";
        if (btn) btn.textContent = `📍 ${userPlaceLabel}`;
        if (currentCalc) calculateAll();
        return;
      }
    } catch (e) {}
    if (btn) btn.textContent = "📍 По местному времени";
  };

  if (!navigator.geolocation) {
    await applyCityByIP();
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      userCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      userPlaceLabel = `${userCoords.lat.toFixed(2)}°, ${userCoords.lon.toFixed(2)}°`;
      try {
        const url = "https://" + "api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + userCoords.lat + "&longitude=" + userCoords.lon + "&localityLanguage=ru";
        const r = await fetch(url);
        if (r.ok) {
          const g = await r.json();
          const city = g.city || g.locality || g.principalSubdivision;
          if (city) userPlaceLabel = city;
        }
      } catch (e) {}
      if (btn) btn.textContent = `📍 ${userPlaceLabel}`;
      if (currentCalc) calculateAll();
    },
    async () => {
      await applyCityByIP();
    },
    { timeout: 6000 }
  );
}

function getSunMinutes(dateObj, lat, lon) {
  const start = new Date(dateObj.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((dateObj - start) / 86400000);
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const tzOffsetHours = -dateObj.getTimezoneOffset() / 60;

  function calcEvent(isSunrise) {
    const lngHour = lon / 15;
    const t = dayOfYear + ((isSunrise ? 6 : 18) - lngHour) / 24;
    const M = 0.9856 * t - 3.289;
    let L = M + 1.916 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 282.634;
    L = ((L % 360) + 360) % 360;

    let RA = deg * Math.atan(0.91764 * Math.tan(L * rad));
    RA = ((RA % 360) + 360) % 360;
    const Lquadrant = Math.floor(L / 90) * 90;
    const RAquadrant = Math.floor(RA / 90) * 90;
    RA = (RA + (Lquadrant - RAquadrant)) / 15;

    const sinDec = 0.39782 * Math.sin(L * rad);
    const cosDec = Math.cos(Math.asin(sinDec));
    const cosH = (Math.cos(90.833 * rad) - sinDec * Math.sin(lat * rad)) / (cosDec * Math.cos(lat * rad));

    if (cosH > 1 || cosH < -1) return isSunrise ? 8 * 60 : 18 * 60;
    const H = (isSunrise ? 360 - deg * Math.acos(cosH) : deg * Math.acos(cosH)) / 15;
    const T = H + RA - 0.06571 * t - 6.622;
    let UT = (((T - lngHour) % 24) + 24) % 24;
    let localH = (((UT + tzOffsetHours) % 24) + 24) % 24;
    return Math.round(localH * 60);
  }

  return { sunriseMin: calcEvent(true), sunsetMin: calcEvent(false) };
}

function computePlanetaryPowerHour(targetStr, personalDay, guaNum, lifePath, dayArcana) {
  const dateObj = new Date(targetStr + "T12:00:00");
  const lat = userCoords ? userCoords.lat : 55.75;
  const lon = userCoords ? userCoords.lon : 37.61;
  const sun = getSunMinutes(dateObj, lat, lon);

  const dayLength = Math.max(240, sun.sunsetMin - sun.sunriseMin);
  const hourLen = dayLength / 12;

  const chaldean = new Array("Сатурна", "Юпитера", "Марса", "Солнца", "Венеры", "Меркурия", "Луны");
  const dayStartMap = new Array(3, 6, 2, 5, 1, 4, 0);
  const startIdx = dayStartMap.at(dateObj.getDay());

  const luckySlots = new Array();
  for (let i = 0; i < 12; i++) {
    const planet = chaldean.at((startIdx + i) % 7);
    if (planet === "Солнца" || planet === "Юпитера" || planet === "Венеры") {
      const sMin = Math.round(sun.sunriseMin + i * hourLen);
      const eMin = Math.round(sun.sunriseMin + (i + 1) * hourLen);
      luckySlots.push({ planet, sMin, eMin });
    }
  }

  const seed = personalDay + guaNum + (lifePath || 1) + (dayArcana || 1);
  const chosen = luckySlots.at(seed % luckySlots.length);

  // Личный пик удачи внутри выбранного планетарного часа
  const span = Math.max(18, chosen.eMin - chosen.sMin);
  const peakLen = Math.min(24, Math.max(15, Math.round(span * 0.65)));
  const maxShift = Math.max(0, span - peakLen);
  const personalShift = maxShift > 0 ? (((lifePath || 1) * 7 + personalDay * 3 + guaNum) % (maxShift + 1)) : 0;

  const pStart = chosen.sMin + personalShift;
  const pEnd = pStart + peakLen;

  const fmt = (m) => {
    const hh = Math.floor((m % 1440) / 60);
    const mm = m % 60;
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  };

  return {
    range: `${fmt(pStart)} — ${fmt(pEnd)}`,
    planet: chosen.planet,
    isGeo: Boolean(userCoords)
  };
}

const origCalcAllGeo = calculateAll;
calculateAll = function() {
  origCalcAllGeo();
  if (!currentCalc) return;

  // 1. Точные планетарные часы силы
  const pHour = computePlanetaryPowerHour(currentCalc.targetStr, currentCalc.personalDay, currentCalc.guaNum, currentCalc.lifePath, currentCalc.dayArcana);
  currentCalc.powerHours = pHour.range;
  const phEl = document.getElementById("power-hour-val");
  const plEl = document.getElementById("power-planet-lbl");
  if (phEl) phEl.textContent = pHour.range;
  if (plEl) {
    plEl.textContent = pHour.isGeo
      ? `🪐 Час ${pHour.planet} (${userPlaceLabel})`
      : `🪐 Час ${pHour.planet} (по местному времени)`;
  }

  // 2. Честная расшифровка биоритмов с учётом низких фаз
  const b = currentCalc.bio;
  const maxVal = Math.max(b.phys, b.emot, b.intl);
  let bioText = "";

  if (maxVal < 45) {
    bioText = "Сегодня все три биоритма находятся в фазе глубокой перезагрузки и накопления сил. Не планируйте подвигов и сложных переговоров — берегите энергию и больше отдыхайте.";
  } else if (maxVal >= 75) {
    if (b.phys === maxVal) bioText = "Сегодня на мощном пике физический контур — идеальный день для активных действий, поездок и решения практических задач.";
    else if (b.emot === maxVal) bioText = "Сегодня на высоком подъёме эмоциональный контур — день принесёт вдохновение, тёплое общение и сильную интуицию.";
    else bioText = "Сегодня на максимуме интеллектуальный контур — голова работает ясно, отлично даются расчёты, обучение и стратегические решения.";
  } else {
    if (b.phys === maxVal) bioText = "Умеренный рабочий ритм с опорой на физическую выносливость — действуйте спокойно, без рывков и перегрузок.";
    else if (b.emot === maxVal) bioText = "Спокойный, ровный день: эмоциональный контур выше остальных, поэтому лучше всего опираться на интуицию и мягкое общение.";
    else bioText = "Умеренный интеллектуальный подъём — хорошее время для планомерной работы с информацией и наведения порядка в делах.";
  }
  document.getElementById("bio-summary").textContent = bioText;
};
// --- 9. ФОКУС ДНЯ, РОДОВОЙ КОД (ФАМИЛИЯ/ОТЧЕСТВО) И ВРЕМЯ РОЖДЕНИЯ ---
let selectedFocus = "money";
let proData = { surname: "", patronymic: "", birthTime: "" };

function setDayFocus(focus, btnEl) {
  selectedFocus = focus;
  document.querySelectorAll(".focus-pill").forEach((b) => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");
}

function applyProData() {
  proData.surname = (document.getElementById("pro-surname").value || "").trim();
  proData.patronymic = (document.getElementById("pro-patronymic").value || "").trim();
  proData.birthTime = (document.getElementById("pro-birthtime").value || "").trim();

  const vipBtn = document.querySelector(".vip-pill");
  if (vipBtn && (proData.surname || proData.patronymic || proData.birthTime)) {
    vipBtn.textContent = "🧬 Код Рода ✓";
  }
  closeVipModal();
  if (currentCalc) calculateAll();
}

const origCalcAllPro = calculateAll;
calculateAll = function() {
  origCalcAllPro();
  if (!currentCalc) return;

  currentCalc.focus = selectedFocus;
  currentCalc.pro = { ...proData };

  // Расчёт родового кода по Фамилии и Отчеству
  const fullAncestral = `${proData.surname} ${proData.patronymic}`.trim();
  if (fullAncestral) {
    const ancCodes = computeNameNumbers(fullAncestral);
    if (ancCodes) {
      currentCalc.ancestralCode = ancCodes.nameNum;
      const descEl = document.getElementById("name-code-desc");
      if (descEl) {
        descEl.textContent += ` Родовой код (${fullAncestral}): число ${ancCodes.nameNum} — ${NAME_VIBRATION_DATA[ancCodes.nameNum]}`;
      }
    }
  }
};

askOracleAI = async function() {
  if (!currentCalc) return alert("Сначала нажмите «Рассчитать мой код судьбы» ✨");
  const btn = document.getElementById("btn-ask-ai");
  const out = document.getElementById("ai-oracle-text");

  btn.disabled = true;
  btn.textContent = "Читаю знаки...";
  out.textContent = "🔮 Оракул соединяет вашу Психоматрицу, фокус дня, родовой код и лунный ритм...";

  const dayArc = ARCANA_22[currentCalc.dayArcana];
  const guaInfo = GUA_DATA[currentCalc.guaNum];
  const focusMap = {
    money: "Деньги, карьера, сделки и финансовый рост",
    love: "Любовь, отношения, семья и гармония сердца",
    energy: "Здоровье, восстановление сил, защита и личная энергия"
  };

  const fullFio = [proData.surname, currentCalc.userName, proData.patronymic].filter(Boolean).join(" ");
  const nameLine = currentCalc.nameCodes
    ? `ФИО: ${fullFio} (Число Имени: ${currentCalc.nameCodes.nameNum}, Число Души: ${currentCalc.nameCodes.soulNum}${currentCalc.ancestralCode ? ", Родовой код: " + currentCalc.ancestralCode : ""})`
    : "Имя не указано";

  const timeLine = proData.birthTime ? `Точное время рождения: ${proData.birthTime}` : "Время рождения не указано";
  const genderLabel = currentCalc.gender === "female" ? "Женский" : "Мужской";
  const karmaNote = currentCalc.karmicDebt ? `Кармический долг: ${currentCalc.karmicDebt}` : "Кармических долгов нет";

  const prompt = `Ты — мудрый профессиональный нумеролог, мастер Матрицы Судьбы и астропсихолог приложения AETHERA. Дай глубокий, конкретный прогноз на дату ${currentCalc.targetStr}.
Главный запрос пользователя на сегодня (Фокус дня): ${focusMap[selectedFocus]}.
Данные человека:
- ${nameLine}
- Пол: ${genderLabel}, Дата рождения: ${currentCalc.birthStr}, ${timeLine}
- Число Жизненного Пути: ${currentCalc.lifePath}, ${karmaNote}
- Биоритмы: физический ${currentCalc.bio.phys}%, эмоциональный ${currentCalc.bio.emot}%, интеллектуальный ${currentCalc.bio.intl}%
- Число Гуа: ${currentCalc.guaNum} (${guaInfo.element}), Денежный код: ${currentCalc.moneyCode}, Планетарные часы силы: ${currentCalc.powerHours}
- Персональный Год: ${currentCalc.personalYear}, Месяц: ${currentCalc.personalMonth}, День: ${currentCalc.personalDay}
- Аркан дня: ${dayArc.name}, Луна: ${currentCalc.moon.lunarDay}-е лунные сутки (${currentCalc.moon.phaseName}).
Обратись по имени с учётом пола и напиши 3 чётких абзаца на русском языке:
1) Главный ответ по выбранному фокусу дня (${focusMap[selectedFocus]}) и как использовать часы силы (${currentCalc.powerHours});
2) Влияние биоритмов, родового кода / времени рождения и Аркана дня;
3) Конкретный шаг-талисман на сегодня.`;

  try {
    const res = await fetch(ORACLE_AI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history: new Array({ role: "user", content: prompt }) })
    });
    const data = await res.json();
    if (data && data.reply) {
      out.textContent = data.reply;
    } else {
      out.textContent = "Сегодня звёзды советуют опираться на вашу интуицию и энергию " + dayArc.name + ". Сделайте один уверенный шаг к своей главной цели ✨";
    }
  } catch (err) {
    out.textContent = "Энергия дня (" + dayArc.name + ") на вашей стороне: действуйте спокойно и берегите внутренний баланс ✨";
  } finally {
    btn.disabled = false;
    btn.textContent = "Обновить совет";
  }
};
// --- 10. ПОЛНЫЙ МИСТИЧЕСКИЙ ЗВУКОВОЙ ДВИЖОК (БЕЗ ФОНОВОГО ГУЛА) ---
let soundEnabled = true;
let audioCtx = null;
let masterEcho = null;

function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();

    const delay = audioCtx.createDelay();
    delay.delayTime.value = 0.36;
    const feedback = audioCtx.createGain();
    feedback.gain.value = 0.42;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2200;

    delay.connect(filter);
    filter.connect(feedback);
    feedback.connect(delay);
    filter.connect(audioCtx.destination);
    masterEcho = delay;
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  const btn = document.getElementById("sound-btn");
  if (btn) btn.textContent = soundEnabled ? "🔊" : "🔇";
  if (soundEnabled) playMysticSparkle();
}

// 1. Тибетский гонг и небесная арфа при расчёте судьбы
function playMysticBowl() {
  if (!soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const gongFreqs = new Array(73.42, 146.83, 220.0);
  gongFreqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = idx === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(f * 1.03, now);
    osc.frequency.exponentialRampToValueAtTime(f, now + 0.6);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.14 / (idx + 1), now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);

    osc.connect(g);
    g.connect(ctx.destination);
    if (masterEcho) g.connect(masterEcho);
    osc.start(now);
    osc.stop(now + 3.7);
  });

  const harpNotes = new Array(293.66, 369.99, 440.0, 554.37, 659.25, 880.0, 1108.73, 1318.51);
  harpNotes.forEach((f, i) => {
    const t = now + 0.18 + i * 0.11;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);

    osc.connect(g);
    g.connect(ctx.destination);
    if (masterEcho) g.connect(masterEcho);
    osc.start(t);
    osc.stop(t + 1.7);
  });
}

// 2. Перелив хрустальных колокольчиков при перевороте карты и переключении вкладок
function playMysticSparkle() {
  if (!soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = new Array(587.33, 880.0, 1174.66, 1318.51, 1760.0, 2349.32);

  notes.forEach((f, i) => {
    const t = now + i * 0.065;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);

    osc.connect(g);
    g.connect(ctx.destination);
    if (masterEcho) g.connect(masterEcho);
    osc.start(t);
    osc.stop(t + 1.4);
  });
}

// 3. Звёздная арфа при каждом касании экрана (высота ноты зависит от места нажатия)
function playStarTouch(clientX) {
  if (!soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const scale = new Array(528.0, 594.0, 660.0, 792.0, 880.0, 1056.0, 1188.0, 1320.0, 1584.0);
  const ratio = Math.max(0, Math.min(0.99, clientX / Math.max(1, window.innerWidth)));
  const freq = scale.at(Math.floor(ratio * scale.length));

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);

  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.032, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

  osc.connect(g);
  g.connect(ctx.destination);
  if (masterEcho) g.connect(masterEcho);
  osc.start(now);
  osc.stop(now + 0.9);
}

// 4. Аккорд сердца (639 Гц) при проверке совместимости пары
function playHeartChord() {
  if (!soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const chord = new Array(319.5, 426.0, 639.0, 958.5);

  chord.forEach((f, i) => {
    const t = now + i * 0.14;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.055, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);

    osc.connect(g);
    g.connect(ctx.destination);
    if (masterEcho) g.connect(masterEcho);
    osc.start(t);
    osc.stop(t + 2.5);
  });
}

// 5. Магический шелест портала при открытии окна PRO
function playPortalOpen() {
  if (!soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.55);

  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.05, now + 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

  osc.connect(g);
  g.connect(ctx.destination);
  if (masterEcho) g.connect(masterEcho);
  osc.start(now);
  osc.stop(now + 1.2);
}

// Подключаем звуки ко всем событиям приложения
window.addEventListener("pointerdown", (e) => playStarTouch(e.clientX));

const origCalcAllSound = calculateAll;
calculateAll = function() {
  origCalcAllSound();
  playMysticBowl();
};

const origFlipCardSound = flipDailyCard;
flipDailyCard = function() {
  origFlipCardSound();
  playMysticSparkle();
};

const origSwitchTabSound = switchTab;
switchTab = function(tabName, btnEl) {
  origSwitchTabSound(tabName, btnEl);
  playMysticSparkle();
};

const origCompatSound = calculateCompatibility;
calculateCompatibility = function() {
  origCompatSound();
  playHeartChord();
};

const origVipSound = openVipModal;
openVipModal = function() {
  origVipSound();
  playPortalOpen();
};

const origAskAISound = askOracleAI;
askOracleAI = async function() {
  playPortalOpen();
  await origAskAISound();
  playMysticBowl();
};
// --- 11. ГЛУБОКИЙ PRO-РАЗБОР РОДА, СМЕНЫ ФАМИЛИИ И ВРЕМЕНИ РОЖДЕНИЯ ---
const SURNAME_DESTINY_DATA = {
  1: {
    role: "Код Лидера и Первопроходца",
    essence: "Фамилия заставляет полагаться на себя, проявлять характер и строить собственную опору, не прячась за чужой спиной.",
    money: "Деньги приходят через личную инициативу, смелые решения и управление процессами.",
    love: "В отношениях важно сохранять личное пространство и уважение на равных."
  },
  2: {
    role: "Код Согласия и Дипломатии",
    essence: "Фамилия смягчает острые углы судьбы, усиливает интуицию и учит строить глубокие доверительные связи.",
    money: "Финансы приходят через партнёрство, сотрудничество и умение договариваться.",
    love: "Энергия семьи, нежности и душевного тепла — идеальна для создания крепкого союза."
  },
  3: {
    role: "Код Творчества и Социального Успеха",
    essence: "Фамилия даёт лёгкость на подъём, обаяние, дар слова и притягивает в жизнь нужных людей.",
    money: "Доход растёт через общение, публичность, творческие проекты и новые знакомства.",
    love: "Вносит в пару больше романтики, праздников и живых эмоций."
  },
  4: {
    role: "Код Стабильности и Порядка",
    essence: "Фамилия заземляет, даёт выносливость, практичный ум и защищает от резких жизненных потрясений.",
    money: "Деньги накапливаются системно — через надёжную работу, недвижимость и грамотный расчёт.",
    love: "Делает отношения прочными, верными и предсказуемыми."
  },
  5: {
    role: "Код Свободы и Перемен",
    essence: "Фамилия ускоряет события жизни, приносит поездки, смелые повороты и умение выходить из любых рамок.",
    money: "Финансы приходят из нескольких источников, через движение, торговлю и нестандартные идеи.",
    love: "Отношения строятся на страсти, общих впечатлениях и взаимной свободе."
  },
  6: {
    role: "Код Семьи, Красоты и Изобилия",
    essence: "Одна из самых гармоничных родовых вибраций: она притягивает уют, любовь, покровительство и заботу.",
    money: "Деньги приходят через сферу красоты, сервиса, заботы о людях и семейные проекты.",
    love: "Главный фокус на любви, доме, детях и глубокой сердечной привязанности."
  },
  7: {
    role: "Код Мудрости и Внутреннего Поиска",
    essence: "Фамилия даёт сильную интуицию, глубину мышления и защиту Ангела-Хранителя, но часто склоняет к уединению и самоанализу.",
    money: "Деньги приходят через экспертность, знания, аналитику и нестандартный подход.",
    love: "Требует духовной близости с партнёром — поверхностные связи быстро утомляют."
  },
  8: {
    role: "Код Больших Ресурсов и Статуса",
    essence: "Мощная кармическая фамилия: она проверяет на честность и вознаграждает высоким положением и силой.",
    money: "Открывает доступ к крупным финансам, бизнесу и управлению ресурсами.",
    love: "В отношениях важны взаимное уважение, статус и общие масштабные цели."
  },
  9: {
    role: "Код Мудрости, Влияния и Щедрости",
    essence: "Фамилия широкой души: она выводит на более высокий уровень жизни, даёт авторитет, уважение людей и масштаб.",
    money: "Финансы приходят через помощь людям, наставничество, творчество и широкие связи.",
    love: "Учит безусловной любви, мудрости и умению отпускать старые обиды."
  }
};

function getBirthHourEnergy(timeStr) {
  if (!timeStr) return null;
  const hour = Number(timeStr.split(":").shift());
  const slots = new Array(
    "Полночь (23:00–01:00) — Асцендент Скорпиона/Козерога: магнетизм, глубина и сильная интуиция.",
    "Ночь (01:00–03:00) — Асцендент Водолея/Рыб: пророческие сны, нестандартный ум и тонкое чутьё.",
    "Предутренний час (03:00–05:00) — Асцендент Овна/Тельца: скрытая воля, упорство и дар материализации.",
    "Рассвет (05:00–07:00) — Асцендент Близнецов/Рака: лёгкость слова, обаяние и сильная связь с семьёй.",
    "Утро (07:00–09:00) — Асцендент Льва/Девы: яркая харизма, лидерство и умение наводить порядок.",
    "Позднее утро (09:00–11:00) — Асцендент Весов/Скорпиона: дипломатия, притяжение партнёров и денежный нюх.",
    "Полдень (11:00–13:00) — Асцендент Стрельца/Козерога: энергия Солнца в зените, амбиции и высокий статус.",
    "День (13:00–15:00) — Асцендент Водолея/Рыб: творческий поток, гибкость и умение видеть будущее.",
    "Послеполуденный час (15:00–17:00) — Асцендент Овна/Тельца: практичность, надёжность и притяжение ресурсов.",
    "Вечер (17:00–19:00) — Асцендент Близнецов/Рака: душевная теплота, коммуникабельность и талант наставника.",
    "Закат (19:00–21:00) — Асцендент Льва/Девы: артистизм, внимание окружающих и тонкий вкус.",
    "Поздний вечер (21:00–23:00) — Асцендент Весов/Скорпиона: тайная власть, обаяние и мудрость души."
  );
  const idx = Math.floor(((hour + 1) % 24) / 2);
  return slots.at(idx);
}

proData.maidenSurname = "";

const origApplyPro = applyProData;
applyProData = function() {
  const maidenInp = document.getElementById("pro-maiden-surname");
  proData.maidenSurname = maidenInp ? maidenInp.value.trim() : "";
  origApplyPro();

  const vipBtn = document.querySelector(".vip-pill");
  if (vipBtn && (proData.surname || proData.patronymic || proData.birthTime || proData.maidenSurname)) {
    vipBtn.textContent = ""🧬 Код Рода ✓";
  }
  const birthVal = document.getElementById("birth-date").value;
  if (!currentCalc && birthVal) calculateAll();
  if (currentCalc) updateProTodayCard();
};

const origCalcProCard = calculateAll;
calculateAll = function() {
  origCalcProCard();
  if (currentCalc) updateProTodayCard();
};

function updateProTodayCard() {
  const card = document.getElementById("pro-today-card");
  const titleEl = document.getElementById("pro-today-title");
  const descEl = document.getElementById("pro-today-desc");
  if (!card || !titleEl || !descEl) return;

  const oldSur = (proData.maidenSurname || "").trim();
  const newSur = (proData.surname || "").trim();
  const pat = (proData.patronymic || "").trim();
  const timeDesc = getBirthHourEnergy(proData.birthTime);

  if (!oldSur && !newSur && !pat && !timeDesc) {
    card.classList.add("hidden");
    return;
  }

  const blocks = new Array();
  const boxStyle = "background:rgba(10,6,24,0.62);border:1px solid rgba(247,207,120,0.22);border-radius:14px;padding:11px 12px;margin-top:9px;";

  // 1. Если указаны обе фамилии и они разные — делаем подробный разбор перехода
  if (oldSur && newSur && oldSur.toLowerCase() !== newSur.toLowerCase()) {
    const oldC = computeNameNumbers(oldSur);
    const newC = computeNameNumbers(newSur);
    if (oldC && newC) {
      const dOld = SURNAME_DESTINY_DATA[oldC.nameNum];
      const dNew = SURNAME_DESTINY_DATA[newC.nameNum];
      titleEl.textContent = `Переход судьбы: ${oldSur} (${oldC.nameNum}) → ${newSur} (${newC.nameNum})`;

      blocks.push(`<div style="${boxStyle}">
        <div style="color:var(--gold);font-weight:700;font-size:12.5px;margin-bottom:4px;">🌱 1. Программа при рождении: ${oldSur} (число ${oldC.nameNum} — ${dOld.role})</div>
        <div>${dOld.essence}</div>
      </div>`);

      blocks.push(`<div style="${boxStyle}">
        <div style="color:var(--gold);font-weight:700;font-size:12.5px;margin-bottom:4px;">✨ 2. Новая ветка судьбы: ${newSur} (число ${newC.nameNum} — ${dNew.role})</div>
        <div style="margin-bottom:5px;">${dNew.essence}</div>
        <div style="font-size:12.5px;color:#e5d9ff;"><strong>💰 Деньги:</strong> ${dNew.money}</div>
        <div style="font-size:12.5px;color:#e5d9ff;margin-top:3px;"><strong>❤️ Отношения:</strong> ${dNew.love}</div>
      </div>`);

      const summary = oldC.nameNum === newC.nameNum
        ? "Обе фамилии несут одинаковое число — смена фамилии усилила вашу природную программу без резкой ломки."
        : `Сменив фамилию с «${oldSur}» на «${newSur}», вы перешли от энергии числа ${oldC.nameNum} к вибрации ${newC.nameNum}: старые уроки закрываются, а главная удача теперь идёт через качества новой фамилии.`;
      blocks.push(`<div style="${boxStyle}"><strong style="color:var(--gold);">🔮 Итог перехода:</strong> ${summary}</div>`);
    }
  } else if (newSur || oldSur) {
    const activeSur = newSur || oldSur;
    const surC = computeNameNumbers(activeSur);
    if (surC) {
      const dSur = SURNAME_DESTINY_DATA[surC.nameNum];
      titleEl.textContent = `Родовой код фамилии: ${activeSur} (${surC.nameNum})`;
      blocks.push(`<div style="${boxStyle}">
        <div style="color:var(--gold);font-weight:700;font-size:12.5px;margin-bottom:4px;">🏛 ${dSur.role}</div>
        <div style="margin-bottom:5px;">${dSur.essence}</div>
        <div style="font-size:12.5px;color:#e5d9ff;"><strong>💰 Деньги:</strong> ${dSur.money}</div>
        <div style="font-size:12.5px;color:#e5d9ff;margin-top:3px;"><strong>❤️ Отношения:</strong> ${dSur.love}</div>
      </div>`);
    }
  } else {
    titleEl.textContent = "Персональный PRO-код";
  }

  // 2. Отчество (сила рода отца)
  if (pat) {
    const patC = computeNameNumbers(pat);
    if (patC) {
      const dPat = SURNAME_DESTINY_DATA[patC.nameNum];
      blocks.push(`<div style="${boxStyle}">
        <div style="color:var(--gold);font-weight:700;font-size:12.5px;margin-bottom:4px;">🛡 Защита рода по отчеству: ${pat} (число ${patC.nameNum})</div>
        <div>${dPat.role}. Эта энергия служит вашим внутренним тылом и помогает в сложные моменты выбора.</div>
      </div>`);
    }
  }

  // 3. Время рождения
  if (timeDesc) {
    blocks.push(`<div style="${boxStyle}">
      <div style="color:var(--gold);font-weight:700;font-size:12.5px;margin-bottom:4px;">⏰ Энергия часа рождения (${proData.birthTime})</div>
      <div>${timeDesc}</div>
    </div>`);
  }

  descEl.innerHTML = blocks.join("");
  card.classList.remove("hidden");
}
// --- 13. УТРЕННИЙ СЧЁТЧИК ДНЕЙ ПОДРЯД (STREAK) И КНОПКА «ПОДЕЛИТЬСЯ» ---
function getStreakState() {
  try {
    return JSON.parse(localStorage.getItem("aethera_streak") || '{"count":0,"lastDate":""}');
  } catch (e) {
    return { count: 0, lastDate: "" };
  }
}

function updateStreakUI() {
  const st = getStreakState();
  const today = new Date().toISOString().split("T").shift();
  const badge = document.getElementById("streak-badge");
  const btn = document.getElementById("btn-accept-energy");

  if (badge) badge.textContent = `🔥 Серия: ${st.count} дн.`;
  if (btn) {
    if (st.lastDate === today) {
      btn.textContent = "✅ Энергия принята";
      btn.style.opacity = "0.85";
    } else {
      btn.textContent = "✨ Принять энергию";
      btn.style.opacity = "1";
    }
  }
}

function acceptMorningEnergy() {
  const today = new Date().toISOString().split("T").shift();
  const yesterdayObj = new Date(Date.now() - 86400000);
  const yesterday = yesterdayObj.toISOString().split("T").shift();

  const st = getStreakState();
  if (st.lastDate === today) {
    alert("Вы уже приняли энергию сегодняшнего дня! Возвращайтесь завтра утром, чтобы продлить серию 🔥");
    return;
  }

  const nextCount = st.lastDate === yesterday ? st.count + 1 : 1;
  localStorage.setItem("aethera_streak", JSON.stringify({ count: nextCount, lastDate: today }));
  updateStreakUI();
  if (typeof playMysticBowl === "function") playMysticBowl();
}

async function shareForecast() {
  if (!currentCalc) return alert("Сначала нажмите «Рассчитать мой код судьбы» ✨");
  const dayInfo = DAILY_DATA[currentCalc.personalDay];
  const dayArc = ARCANA_22[currentCalc.dayArcana];
  const namePart = currentCalc.userName ? ` для ${currentCalc.userName}` : "";

  const shareText = `🔮 Мой код дня${namePart} в AETHERA:\n` +
    `• Персональный день ${currentCalc.personalDay} (${dayArc.name})\n` +
    `• «${dayInfo.motto}»\n` +
    `• Настройка утра: «${dayInfo.affirmation}»\n\n` +
    `Узнай свой код судьбы: ${window.location.href}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: "AETHERA — Оракул Судьбы", text: shareText });
      return;
    } catch (e) {}
  }

  try {
    await navigator.clipboard.writeText(shareText);
    alert("Прогноз скопирован! Вставьте его в любой мессенджер, чтобы отправить друзьям ✨");
  } catch (e) {
    alert(shareText);
  }
}

const origCalcStreak = calculateAll;
calculateAll = function() {
  origCalcStreak();
  updateStreakUI();
};
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
// --- 14. ДОБРОВОЛЬНАЯ БЛАГОДАРНОСТЬ (BOOSTY / CLOUDTIPS) ---
const GRATITUDE_URL = "https://" + "boosty.to";

function openGratitude() {
  if (typeof playMysticSparkle === "function") playMysticSparkle();
  window.open(GRATITUDE_URL, "_blank", "noopener,noreferrer");
}
