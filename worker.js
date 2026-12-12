/**
 * PMP Hard Questions — Quiz App
 *
 * Reads the question bank from ./pmp-200-hard-questions.json (bundled at build
 * time by Wrangler). Put that file in the repo root next to this file.
 *
 * Expected JSON shape (array of):
 *   {
 *     "question_number": 1,
 *     "question": "...",
 *     "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
 *     "answer": "D"          // or "D & E" for choose-two questions
 *   }
 */
import questions from "./pmp-200-hard-questions.json";

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PMP Hard Questions</title>
<style>
:root{--bg:#0f172a;--card:#1e293b;--muted:#94a3b8;--text:#e2e8f0;--accent:#f6821f;--ok:#22c55e;--bad:#ef4444;--line:#334155}
*{box-sizing:border-box}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:radial-gradient(1200px 600px at 50% -10%,#1e293b 0%,#0f172a 60%);color:var(--text);min-height:100vh;display:flex;justify-content:center;padding:24px}
.wrap{width:100%;max-width:780px}
header{text-align:center;margin-bottom:24px}
header h1{font-size:1.5rem;margin:0 0 6px}
header p{color:var(--muted);margin:0;font-size:.9rem}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:24px;box-shadow:0 20px 40px rgba(0,0,0,.35)}
.hidden{display:none!important}
label{display:block;font-size:.85rem;color:var(--muted);margin-bottom:8px}
select,button{font:inherit}
select{width:100%;padding:12px;border-radius:10px;background:#0f172a;color:var(--text);border:1px solid var(--line);margin-bottom:16px}
.btn{display:inline-block;width:100%;padding:14px;border:none;border-radius:10px;background:var(--accent);color:#111;font-weight:700;cursor:pointer;transition:filter .15s}
.btn:hover{filter:brightness(1.08)}
.btn.secondary{background:#334155;color:var(--text)}
.btn:disabled{opacity:.5;cursor:not-allowed}
.progress{height:8px;background:#0f172a;border-radius:999px;overflow:hidden;margin-bottom:20px}
.progress>div{height:100%;background:var(--accent);width:0;transition:width .25s}
.meta{display:flex;justify-content:space-between;color:var(--muted);font-size:.8rem;margin-bottom:12px}
.question{font-size:1.1rem;line-height:1.5;margin-bottom:20px}
.opt{display:block;width:100%;text-align:left;padding:14px 16px;margin-bottom:10px;border:1px solid var(--line);border-radius:10px;background:#0f172a;color:var(--text);cursor:pointer;transition:border-color .15s,background .15s}
.opt:hover:not(:disabled){border-color:var(--accent)}
.opt:disabled{cursor:default}
.opt.selected{border-color:var(--accent);background:rgba(246,130,31,.12)}
.opt.correct{border-color:var(--ok);background:rgba(34,197,94,.12)}
.opt.wrong{border-color:var(--bad);background:rgba(239,68,68,.12)}
.opt .letter{font-weight:700;color:var(--accent);margin-right:10px}
.score{text-align:center}
.score .big{font-size:3rem;font-weight:800;color:var(--accent)}
.score .sub{color:var(--muted);margin-bottom:20px}
.review-item{border:1px solid var(--line);border-radius:10px;padding:14px;margin-bottom:12px;font-size:.9rem;line-height:1.5}
.review-item .tag{font-size:.75rem;font-weight:700;padding:2px 8px;border-radius:999px}
.tag.ok{background:rgba(34,197,94,.2);color:var(--ok)}
.tag.bad{background:rgba(239,68,68,.2);color:var(--bad)}
.review-item .q{margin:8px 0}
.review-item .ans{color:var(--muted)}
.row{display:flex;gap:12px}
.row .btn{flex:1}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>PMP Hard Questions</h1>
    <p>Practice test — <span id="bankCount">0</span> questions loaded</p>
  </header>

  <div id="start" class="card">
    <label for="count">Number of questions</label>
    <select id="count">
      <option value="10">10 questions</option>
      <option value="25">25 questions</option>
      <option value="50">50 questions</option>
      <option value="100">100 questions</option>
      <option value="all" selected>All questions</option>
    </select>
    <label for="shuffle">Order</label>
    <select id="shuffle">
      <option value="shuffle" selected>Shuffle</option>
      <option value="ordered">In order</option>
    </select>
    <button class="btn" id="startBtn">Start test</button>
  </div>

  <div id="quiz" class="card hidden">
    <div class="progress"><div id="bar"></div></div>
    <div class="meta"><span id="qCounter">Question 1</span><span id="qScore">Score: 0</span></div>
    <div class="question" id="qText"></div>
    <div id="opts"></div>
    <div class="row" style="margin-top:16px"><button class="btn hidden" id="submitBtn">Submit answer</button></div>
    <div class="row" style="margin-top:12px"><button class="btn" id="nextBtn" disabled>Next</button></div>
  </div>

  <div id="results" class="card hidden">
    <div class="score"><div class="big" id="finalPct">0%</div><div class="sub" id="finalSub"></div></div>
    <div id="review"></div>
    <div class="row" style="margin-top:16px"><button class="btn secondary" id="restartBtn">Take another test</button></div>
  </div>
</div>

<script>
(function () {
  var bank = [], quiz = [], idx = 0, correct = 0, answered = [];
  function $(id) { return document.getElementById(id); }

  function norm(raw) {
    var o = raw.options || {};
    var letters = Object.keys(o);
    var options = letters.map(function (k) { return { letter: k, text: o[k] }; });
    var a = String(raw.answer || "").toUpperCase()
      .split(/[&,]/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s && letters.indexOf(s) !== -1; });
    return { num: raw.question_number, q: raw.question, options: options, answers: a, multi: a.length > 1 };
  }

  function shuffle(x) {
    for (var i = x.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = x[i]; x[i] = x[j]; x[j] = t;
    }
    return x;
  }

  function start() {
    var c = $("count").value, ord = $("shuffle").value;
    var pool = bank.slice();
    if (ord === "shuffle") shuffle(pool);
    if (c !== "all") pool = pool.slice(0, parseInt(c, 10));
    quiz = pool; idx = 0; correct = 0; answered = [];
    $("start").classList.add("hidden");
    $("results").classList.add("hidden");
    $("quiz").classList.remove("hidden");
    render();
  }

  function render() {
    var it = quiz[idx];
    $("qCounter").textContent = "Question " + (idx + 1) + " of " + quiz.length;
    $("qScore").textContent = "Score: " + correct;
    $("bar").style.width = (idx / quiz.length * 100) + "%";
    $("qText").textContent = it.q;
    $("nextBtn").disabled = true;
    $("nextBtn").textContent = (idx === quiz.length - 1) ? "See results" : "Next";
    var sub = $("submitBtn");
    if (it.multi) { sub.classList.remove("hidden"); sub.disabled = true; }
    else { sub.classList.add("hidden"); }
    var el = $("opts");
    el.innerHTML = "";
    it.options.forEach(function (op) {
      var b = document.createElement("button");
      b.className = "opt";
      b.dataset.letter = op.letter;
      var l = document.createElement("span");
      l.className = "letter";
      l.textContent = op.letter + ".";
      b.appendChild(l);
      b.appendChild(document.createTextNode(op.text));
      b.addEventListener("click", function () { pick(b, it); });
      el.appendChild(b);
    });
  }

  function pick(b, it) {
    if (it.multi) {
      if (b.disabled) return;
      b.classList.toggle("selected");
      var sel = $("opts").querySelectorAll(".opt.selected");
      $("submitBtn").disabled = sel.length === 0;
    } else {
      evaluate([b.dataset.letter], it);
    }
  }

  function evaluate(sel, it) {
    var ok = sel.length === it.answers.length && it.answers.every(function (a) { return sel.indexOf(a) !== -1; });
    if (ok) correct++;
    answered.push({ it: it, sel: sel, ok: ok });
    $("qScore").textContent = "Score: " + correct;
    var btns = $("opts").querySelectorAll(".opt");
    btns.forEach(function (b) {
      b.disabled = true;
      b.classList.remove("selected");
      var L = b.dataset.letter;
      if (it.answers.indexOf(L) !== -1) b.classList.add("correct");
      else if (sel.indexOf(L) !== -1) b.classList.add("wrong");
    });
    $("submitBtn").classList.add("hidden");
    $("nextBtn").disabled = false;
  }

  function submitMulti() {
    var it = quiz[idx];
    var sel = [].map.call($("opts").querySelectorAll(".opt.selected"), function (b) { return b.dataset.letter; });
    evaluate(sel, it);
  }

  function next() {
    if (idx < quiz.length - 1) { idx++; render(); }
    else { finish(); }
  }

  function finish() {
    $("quiz").classList.add("hidden");
    $("results").classList.remove("hidden");
    var pct = quiz.length ? Math.round(correct / quiz.length * 100) : 0;
    $("finalPct").textContent = pct + "%";
    $("finalSub").textContent = correct + " of " + quiz.length + " correct";
    var rev = $("review");
    rev.innerHTML = "";
    answered.forEach(function (a, n) {
      var d = document.createElement("div");
      d.className = "review-item";
      var tag = document.createElement("span");
      tag.className = "tag " + (a.ok ? "ok" : "bad");
      tag.textContent = a.ok ? "Correct" : "Incorrect";
      var q = document.createElement("div");
      q.className = "q";
      q.textContent = (n + 1) + ". " + a.it.q;
      var ans = document.createElement("div");
      ans.className = "ans";
      ans.textContent = "Correct: " + a.it.answers.join(", ");
      d.appendChild(tag); d.appendChild(q); d.appendChild(ans);
      if (!a.ok) {
        var y = document.createElement("div");
        y.className = "ans";
        y.textContent = "Your answer: " + (a.sel.length ? a.sel.join(", ") : "\u2014");
        d.appendChild(y);
      }
      rev.appendChild(d);
    });
  }

  function restart() {
    $("results").classList.add("hidden");
    $("quiz").classList.add("hidden");
    $("start").classList.remove("hidden");
  }

  $("startBtn").addEventListener("click", start);
  $("nextBtn").addEventListener("click", next);
  $("submitBtn").addEventListener("click", submitMulti);
  $("restartBtn").addEventListener("click", restart);

  fetch("/api/questions")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      bank = (Array.isArray(data) ? data : []).map(norm).filter(function (x) {
        return x.q && x.options.length && x.answers.length;
      });
      $("bankCount").textContent = bank.length;
      if (!bank.length) {
        $("startBtn").disabled = true;
        $("startBtn").textContent = "No questions loaded";
      }
    })
    .catch(function () {
      $("bankCount").textContent = "0 (failed to load)";
      $("startBtn").disabled = true;
    });
})();
</script>
</body>
</html>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/api/questions") {
      return new Response(JSON.stringify(questions), {
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }
    return new Response(HTML, {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  },
};
