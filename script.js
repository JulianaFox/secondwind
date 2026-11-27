function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function checkLimit(e) {
  let value = e.value;
  let max = Number(e.max);
  let min = Number(e.min);
  if (value < min) {
    value = min;
  }
  if (value > max) {
    value = max;
  }
  e.value = value;
}
async function start() {
  await checkLimit(count);
  await checkLimit(sets);
  sc.style.opacity = 0;
  await sleep(600);
  svg.style.transform = "translate(0), scale(4.5)";
  sc.style.display = "none";
  await sleep(500);
  circle.style.display = "block";
  breath.style.display = "block";
  await sleep(150);
  breath.style.opacity = "1";
  main();
}
async function main() {
  await sleep(400);
  let i = 3;
  while (i != 0) {
    breath.textContent = `Через ${i}`;
    await sleep(1000);
    i--;
  }
  breath.textContent = "Let's go!";
  await sleep(500);
  q.style.display = "block";
  let q_ = 1;
  while (q_ < Number(sets.value) + 1) {
    breath.textContent = `${q_} подход`;
    await sleep(1000);
    for (let i = 0; i < Number(count.value) + 1; i++) {
      circle.classList.remove("breath-out");
      flow.classList.remove("breath-out");
      circle.classList.add("breath-in");
      flow.classList.add("breath-in");
      if (i == count.value) {
        q.classList.add("warning");
        breath.classList.add("warning");
      }
      q.textContent = i + 1;
      breath.textContent = i == count.value ? "Глубокий вдох" : "Вдох";
      svg.style.transform = "transform", "translate(0), scale(5.5)";
      circle.style.scale = "1.5";
      await sleep(i == count.value ? 3550 : 2820);
      circle.classList.remove("breath-in");
      svg.classList.remove("breath-in");
      circle.classList.add("breath-out");
      svg.classList.add("breath-out");
      breath.textContent = "Выдох...";
      svg.style.transform = "transform", "translate(0), scale(3.5)";
      circle.style.scale = "0.4";
      await sleep(i == count.value ? 3550 : 2820);
    }
    q.classList.remove("warning");
    breath.classList.remove("warning");
    if (rand(1, 10) % 2 == 0) {
      body.style.background = `linear-gradient(${rand(0, 360)}deg, rgba(${rand(0, 255)}, ${rand(0, 255)}, ${rand(0, 255)}, 1) 0%, rgba(${rand(0, 255)}, ${rand(0, 255)}, ${rand(0, 255)}, 1) 100%)`;
    }
    breath.textContent = "Задержка дыхания...";
    let m = Math.floor((30 * q_) / 60);
    let s = q_ % 2 == 0 ? 0 : 30;
    for (let i = m; i > -1; i--) {
      if (i < m) {
        s = 59;
      }
      for (let j = s; j > -1; j--) {
        let s_ = j;
        if (j < 10) {
          s_ = `0${j}`;
        }
        q.textContent = `${i}:${s_}`;
        await sleep(1000);
      }
    }
    circle.classList.remove("breath-out");
    svg.classList.remove("breath-out");
    breath.textContent = "Отдых 8 секунд";
    svg.style.transform = "translate(0), scale(4)";
    circle.style.scale = "1.5";
    let i = 8;
    while (i != -1) {
      q.textContent = i;
      await sleep(1000);
      i--;
    }
    q_++;
    circle.style.scale = "1";
    body.style.background = null;
  }
  location.reload();
}
