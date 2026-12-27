/*
 * Paws n' Play Dog Cafe & Playground, Waiver Form Module
 * Include this file from your index.html:
 *   <div id="paws-n-play-waiver"></div>
 *   <script src="paws-n-play-waiver.js" defer></script>
 *
 * EMAIL DELIVERY
 * Submissions are posted to FormSubmit's AJAX endpoint, which emails them to
 * RECIPIENT and copies CC_RECIPIENTS. The inbox must be activated once (see
 * WAIVER-EMAIL-SETUP.md). No API keys or secrets are used or needed.
 */
(() => {
  "use strict";

  // ---- Delivery settings (the only lines you should ever need to edit) ----
  const RECIPIENT = "pawsnplayvancouver@gmail.com";   // primary inbox (must be activated once)
  const CC_RECIPIENTS = "tonysdestiny@shaw.ca,mgilbert1983@gmail.com"; // comma-separate to add more
  // After activation FormSubmit emails you a private random ID. You may paste it
  // here instead of the address to keep the inbox out of the page source.
  const FORMSUBMIT_TARGET = RECIPIENT;
  const ENDPOINT = `https://formsubmit.co/ajax/${FORMSUBMIT_TARGET}`;
  const FALLBACK_PHONE = "778-737-PLAY";
  const MIN_FILL_SECONDS = 8;                          // bot trap: humans cannot finish faster
  const ROOT_ID = "paws-n-play-waiver";

  const styles = `
    #${ROOT_ID} { --pnp-purple:#7b68ee; --pnp-line:#fad4fc; --pnp-pale:#fdf3fe; color:var(--pnp-purple); font-family:inherit; width:100%; }
    #${ROOT_ID} *, #${ROOT_ID} *::before, #${ROOT_ID} *::after { box-sizing:border-box; }
    #${ROOT_ID} .pnp-card { width:100%; max-width:900px; margin:2rem auto; padding:clamp(1rem,3vw,2rem); background:transparent; border:0; border-radius:0; box-shadow:none; }
    #${ROOT_ID} .pnp-intro { width:100%; margin:0 0 1.5rem; color:var(--pnp-purple) !important; line-height:1.65; text-align:left; }
    #${ROOT_ID} p, #${ROOT_ID} label, #${ROOT_ID} legend, #${ROOT_ID} strong, #${ROOT_ID} span, #${ROOT_ID} .pnp-small, #${ROOT_ID} .pnp-legal, #${ROOT_ID} .pnp-note, #${ROOT_ID} .pnp-check span, #${ROOT_ID} .pnp-status { color:var(--pnp-purple) !important; text-align:left; text-justify:auto; hyphens:none; -webkit-hyphens:none; overflow-wrap:break-word; }
    #${ROOT_ID} p, #${ROOT_ID} .pnp-intro, #${ROOT_ID} .pnp-legal, #${ROOT_ID} .pnp-note, #${ROOT_ID} .pnp-how { text-align:justify; text-justify:inter-word; }
    #${ROOT_ID} p, #${ROOT_ID} .pnp-legal, #${ROOT_ID} .pnp-note, #${ROOT_ID} .pnp-intro { display:block; width:100%; max-width:none; }
    #${ROOT_ID} fieldset { display:block; width:100%; min-width:0; border:0; border-top:3px solid var(--pnp-line); margin:1.5rem 0 0; padding:1.25rem 0 0; }
    #${ROOT_ID} legend { max-width:100%; padding:0 .5rem 0 0; font-weight:750; font-size:1.08rem; }
    #${ROOT_ID} .pnp-grid { display:grid; width:100%; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
    #${ROOT_ID} .pnp-field { display:flex; flex-direction:column; gap:.4rem; min-width:0; width:100%; }
    #${ROOT_ID} label { font-weight:650; font-size:.94rem; }
    #${ROOT_ID} input:not([type=checkbox]):not([type=radio]), #${ROOT_ID} select, #${ROOT_ID} textarea { width:100%; min-height:44px; padding:.7rem .8rem; border:1px solid #f3b8f8; border-radius:8px; background:#fff; color:var(--pnp-purple) !important; font:inherit; text-align:left; }
    #${ROOT_ID} textarea { min-height:90px; resize:vertical; }
    #${ROOT_ID} input:focus, #${ROOT_ID} select:focus, #${ROOT_ID} textarea:focus { outline:3px solid rgba(123,104,238,.25); border-color:var(--pnp-purple); }
    #${ROOT_ID} .pnp-checks { display:grid; width:100%; gap:.85rem; margin-top:1.6rem; }
    #${ROOT_ID} .pnp-checks > .pnp-urgent { margin-top:.4rem; }
    #${ROOT_ID} .pnp-check { display:flex; align-items:flex-start; gap:.7rem; line-height:1.5; font-weight:400; width:100%; }
    #${ROOT_ID} .pnp-check input[type=checkbox], #${ROOT_ID} input[type=checkbox], #${ROOT_ID} input[type=radio] { accent-color:var(--pnp-purple) !important; }
    #${ROOT_ID} .pnp-check input[type=checkbox] { -webkit-appearance:none !important; appearance:none !important; width:1.6rem !important; height:1.6rem !important; min-height:0 !important; margin:0 !important; padding:0 !important; flex:0 0 auto; border:3px solid #f0a8f6 !important; border-radius:8px !important; background:#fff !important; cursor:pointer; position:relative; transition:background-color .15s, border-color .15s; }
    #${ROOT_ID} .pnp-check input[type=checkbox]:hover { border-color:#e68ee8 !important; background:#fdf0fe !important; }
    #${ROOT_ID} .pnp-check input[type=checkbox]::after { content:''; position:absolute; left:50%; top:46%; width:.38rem; height:.78rem; border:solid #fff; border-width:0 .2rem .2rem 0; border-radius:1px; transform:translate(-50%,-50%) rotate(45deg) scale(0); opacity:0; transition:transform .22s cubic-bezier(.34,1.56,.64,1), opacity .12s ease; }
    #${ROOT_ID} .pnp-check input[type=checkbox]:checked { background:#7b68ee !important; border-color:#7b68ee !important; }
    #${ROOT_ID} .pnp-check input[type=checkbox]:checked::after { transform:translate(-50%,-50%) rotate(45deg) scale(1); opacity:1; }
    @media (prefers-reduced-motion:reduce){ #${ROOT_ID} .pnp-check input[type=checkbox], #${ROOT_ID} .pnp-check input[type=checkbox]::after { transition:none; } }
    #${ROOT_ID} .pnp-check input[type=checkbox]:focus-visible { outline:3px solid #7b68ee !important; outline-offset:2px; }
    #${ROOT_ID} .pnp-check input:not([type=checkbox]) { width:1.15rem; height:1.15rem; margin-top:.18rem; flex:0 0 auto; accent-color:var(--pnp-purple) !important; }
    #${ROOT_ID} .pnp-note { margin:.8rem 0 0; padding:.85rem 1rem; background:var(--pnp-pale); border-radius:8px; line-height:1.5; }
    #${ROOT_ID} .pnp-legal { line-height:1.65; }
    #${ROOT_ID} .pnp-actions { display:grid; gap:1.1rem; margin-top:1.75rem; width:100%; padding:1.5rem 1.6rem; background:var(--pnp-pale); border-radius:24px; }
    #${ROOT_ID} .pnp-prog-top { display:flex; align-items:baseline; justify-content:space-between; gap:1rem; margin:0 0 .55rem; }
    #${ROOT_ID} .pnp-pct { font-weight:750; font-variant-numeric:tabular-nums; }
    #${ROOT_ID} .pnp-bar { height:12px; border-radius:999px; background:#fff; overflow:hidden; }
    #${ROOT_ID} .pnp-bar i { display:block; height:100%; width:0; border-radius:999px; background:var(--pnp-purple); transition:width .45s cubic-bezier(.65,0,.35,1); }
    #${ROOT_ID} .pnp-actions[data-complete="true"] .pnp-bar i { background:#78d0d8; }
    #${ROOT_ID} .pnp-tip { display:flex; align-items:flex-start; gap:.8rem; padding:.9rem 1.1rem; background:#fff; border-radius:18px; }
    #${ROOT_ID} .pnp-tip p { margin:0; }
    #${ROOT_ID} .pnp-tip-ico { flex:0 0 auto; width:2.2rem; height:2.2rem; border-radius:50%; background:var(--pnp-line); display:grid; place-items:center; }
    #${ROOT_ID} .pnp-tip-ico svg { width:1.2rem; height:1.2rem; fill:none; stroke:var(--pnp-purple); stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    #${ROOT_ID} .pnp-tip a { color:var(--pnp-purple) !important; font-weight:750; text-decoration:underline; text-underline-offset:3px; text-decoration-thickness:2px; }
    #${ROOT_ID} .pnp-tip a:hover { text-decoration-color:var(--pnp-line); }
    /* phones: each section of the waiver is a collapsible step */
    #${ROOT_ID} .pnp-acc-n, #${ROOT_ID} .pnp-acc-next { display:none; }
    @media (max-width:600px) {
      #${ROOT_ID} fieldset.pnp-acc { border:0; border-radius:20px; background:#fdf1fe; padding:0; margin:.8rem 0 0; overflow:hidden; }
      #${ROOT_ID} fieldset.pnp-acc > legend { float:left; width:100%; max-width:100%; box-sizing:border-box; display:flex; align-items:center; gap:.7rem; padding:14px 16px; margin:0; cursor:pointer; font-size:1rem; line-height:1.25; user-select:none; -webkit-tap-highlight-color:transparent; }
      #${ROOT_ID} fieldset.pnp-acc > legend::after { content:''; margin-left:auto; flex:0 0 auto; width:.55rem; height:.55rem; border:solid var(--pnp-purple); border-width:0 .2rem .2rem 0; transform:rotate(45deg) translate(-2px,-2px); transition:transform .25s ease; }
      #${ROOT_ID} fieldset.pnp-acc[data-open] > legend::after { transform:rotate(225deg) translate(-2px,-2px); }
      #${ROOT_ID} .pnp-acc-n { display:grid; place-items:center; flex:0 0 auto; width:1.9rem; height:1.9rem; background:none; }
      #${ROOT_ID} .pnp-acc-n svg { width:1.7rem; height:1.7rem; fill:none; stroke:var(--pnp-purple); stroke-width:2.6; stroke-linecap:round; stroke-linejoin:round; overflow:visible; }
      #${ROOT_ID} .pnp-acc-n .pnp-ck { display:none; }
      #${ROOT_ID} fieldset.pnp-acc[data-done] .pnp-acc-n .pnp-miss-ico { display:none; }
      #${ROOT_ID} fieldset.pnp-acc[data-done] .pnp-acc-n .pnp-ck { display:block; }
      #${ROOT_ID} fieldset.pnp-acc[data-done] .pnp-acc-n .pnp-ck path { stroke-width:3.2; stroke-dasharray:24; stroke-dashoffset:0; animation:pnpCkDraw .5s cubic-bezier(.65,0,.35,1) 1; }
      @keyframes pnpCkDraw { 0% { stroke-dashoffset:24; } 100% { stroke-dashoffset:0; } }
      @media (prefers-reduced-motion:reduce) { #${ROOT_ID} fieldset.pnp-acc[data-done] .pnp-acc-n .pnp-ck path { animation:none; } }
      #${ROOT_ID} .pnp-acc-body { clear:both; padding:2px 16px 18px; }
      #${ROOT_ID} fieldset.pnp-acc:not([data-open]) .pnp-acc-body { display:none; }
      #${ROOT_ID} .pnp-grid { grid-template-columns:minmax(0,1fr); }
      #${ROOT_ID} .pnp-acc-next { display:flex; align-items:center; justify-content:center; width:100%; margin-top:1.2rem; padding:.8rem 1rem; border:0; border-radius:999px; background:var(--pnp-purple); color:#fff !important; font:700 .95rem Montserrat,sans-serif; cursor:pointer; }
      #${ROOT_ID} p, #${ROOT_ID} .pnp-intro, #${ROOT_ID} .pnp-legal, #${ROOT_ID} .pnp-note, #${ROOT_ID} .pnp-how { text-align:left; }
    }
    #${ROOT_ID} .pnp-submit-row { display:flex; align-items:center; gap:1rem 1.25rem; flex-wrap:wrap; }
    #${ROOT_ID} .pnp-submit-row button { display:inline-flex; align-items:center; gap:.6rem; padding:.85rem 1.7rem; border-radius:999px; filter:none; }
    #${ROOT_ID} .pnp-submit-row button svg { width:1.15rem; height:1.15rem; fill:none; stroke:currentColor; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; transition:transform .25s ease; }
    #${ROOT_ID} .pnp-submit-row button:hover { filter:none; background:#5b47cf; }
    #${ROOT_ID} .pnp-submit-row button:hover svg { transform:translateX(5px); }
    #${ROOT_ID} .pnp-actions[data-complete="true"] #pnp-submit { animation:pnpPop .6s cubic-bezier(.34,1.56,.64,1) 1; }
    @keyframes pnpPop { 0% { transform:scale(1); } 45% { transform:scale(1.06); } 100% { transform:scale(1); } }
    #${ROOT_ID} .pnp-submit-row button span { color:#fff !important; }
    #${ROOT_ID} .pnp-tip:has(p:empty) { display:none; }
    #${ROOT_ID} .pnp-actions .pnp-status { margin:0; }
    #${ROOT_ID} .pnp-urgent { margin:0; display:flex; align-items:center; gap:.5em; text-align:left; }
    #${ROOT_ID} .pnp-star { flex:0 0 auto; position:relative; top:-.09em; width:1.15em; height:1.15em; color:#e79ff0; animation:pnpStarSpin 4s linear infinite; }
    @keyframes pnpStarSpin { to { transform:rotate(360deg); } }
    @media (prefers-reduced-motion:reduce) { #${ROOT_ID} .pnp-star { animation:none; } }
    @media (max-width:560px) { #${ROOT_ID} .pnp-actions { padding:1.2rem 1.1rem; } #${ROOT_ID} .pnp-submit-row button { width:100%; justify-content:center; } }
    @media (prefers-reduced-motion:reduce) { #${ROOT_ID} .pnp-bar i, #${ROOT_ID} .pnp-submit-row button svg { transition:none; } #${ROOT_ID} .pnp-actions[data-complete="true"] #pnp-submit { animation:none; } }
    #${ROOT_ID} button { min-height:48px; padding:.8rem 1.3rem; border:0; border-radius:9px; background:var(--pnp-purple); color:white !important; font:inherit; font-weight:750; cursor:pointer; }
    #${ROOT_ID} button:hover { filter:brightness(.93); }
    #${ROOT_ID} button:disabled { opacity:.65; cursor:wait; }
    #${ROOT_ID} .pnp-status { margin:.8rem 0 0; font-weight:650; }
    #${ROOT_ID} .pnp-small { font-size:.88rem; line-height:1.5; }
    #${ROOT_ID} ::placeholder { color:#e79ff0 !important; opacity:1; }
    #${ROOT_ID} .pnp-required { color:var(--pnp-purple) !important; font-weight:750; }
    #${ROOT_ID} .pnp-trap { position:absolute; left:-10000px; width:1px; height:1px; overflow:hidden; }
    @keyframes pnpShake { 0%,100% { transform:translateX(0); } 12% { transform:translateX(-14px); } 28% { transform:translateX(12px); } 44% { transform:translateX(-9px); } 60% { transform:translateX(7px); } 76% { transform:translateX(-4px); } 90% { transform:translateX(2px); } }
    body.pnp-shake { animation:pnpShake .55s cubic-bezier(.36,.07,.19,.97) both; }
    @media (prefers-reduced-motion:reduce) { body.pnp-shake { animation:none; } }
    #${ROOT_ID} .pnp-how { margin:0 0 1.2rem; padding:1rem 1.15rem; background:var(--pnp-pale); border-left:6px solid var(--pnp-line); line-height:1.6; }
    #${ROOT_ID} .pnp-progress { margin:0; font-weight:750; text-align:left; }
    #${ROOT_ID} .pnp-miss { background:#fff0fd; outline:3px solid #f3b8f8; outline-offset:4px; border-radius:6px; }
    #${ROOT_ID} .pnp-miss input:not([type=checkbox]) { border-color:#e68ee8; border-width:2px; }
    #${ROOT_ID} .pnp-interests { display:grid; grid-template-columns:repeat(auto-fill,minmax(210px,1fr)); gap:.7rem; margin-top:.8rem; }
    #${ROOT_ID} .pnp-status.pnp-ok { padding:1rem 1.15rem; background:var(--pnp-pale); border-left:6px solid var(--pnp-purple); }
    #${ROOT_ID} .pnp-status.pnp-bad { padding:1rem 1.15rem; background:#fff0fd; border-left:6px solid #e68ee8; }
    #${ROOT_ID} .pnp-status ul { margin:.5rem 0 0 1.1rem; padding:0; }
    @media (max-width:620px) { #${ROOT_ID} .pnp-grid { grid-template-columns:1fr; } #${ROOT_ID} .pnp-card { border-radius:10px; } }
  `;

  const root = document.getElementById(ROOT_ID);
  if (!root) {
    console.error(`Paws n' Play waiver: add <div id="${ROOT_ID}"></div> before loading this script.`);
    return;
  }

  const style = document.createElement("style");
  style.textContent = styles;
  document.head.appendChild(style);

  root.innerHTML = `
    <section class="pnp-card" aria-labelledby="pnp-title">
      <p class="pnp-intro" id="pnp-title"><strong>Dog Owner Waiver, Release &amp; Responsibility Agreement</strong><br>
      Everything is required unless it says optional.</p>
      <p class="pnp-how"><strong>How this works:</strong> Fill in every field and tick every box below (they are all required), then press <strong>Submit waiver</strong> and wait for the &ldquo;Thank you&rdquo; message to appear. Your dog&rsquo;s rabies and kennel cough records are sent separately: upload a photo or scan from your account, or bring the paper copy with you. If anything will not go through, call ${FALLBACK_PHONE} and we will sort it out.</p>

      <form id="pnp-waiver-form" action="${ENDPOINT}" method="POST" novalidate>
        <input type="hidden" name="_cc" value="${CC_RECIPIENTS}">
        <input type="hidden" name="_subject" value="New Paws n' Play Dog Owner Waiver Submission">
        <input type="hidden" name="_template" value="table">
        <input type="hidden" name="_captcha" value="false">
        <input type="hidden" name="Submitted At" value="">
        <input type="hidden" name="Submitted From Page" value="">
        <div class="pnp-trap" aria-hidden="true"><label>Leave this field empty<input name="_honey" tabindex="-1" autocomplete="off"></label></div>

        <fieldset>
          <legend>Owner / Handler Information</legend>
          <div class="pnp-grid">
            <div class="pnp-field"><label for="pnp-owner">Owner/Handler full name</label><input id="pnp-owner" name="Owner / Handler Name" autocomplete="name" required></div>
            <div class="pnp-field"><label for="pnp-phone">Phone</label><input id="pnp-phone" name="Owner Phone" type="tel" autocomplete="tel" required></div>
            <div class="pnp-field"><label for="pnp-email">Email</label><input id="pnp-email" name="Owner Email" type="email" autocomplete="email" required></div>
            <div class="pnp-field"><label for="pnp-emergency-name">Emergency contact name</label><input id="pnp-emergency-name" name="Emergency Contact Name" required></div>
            <div class="pnp-field"><label for="pnp-emergency-phone">Emergency contact phone</label><input id="pnp-emergency-phone" name="Emergency Contact Phone" type="tel" required></div>
          </div>
        </fieldset>

        <fieldset>
          <legend>Dog Information</legend>
          <div class="pnp-grid">
            <div class="pnp-field"><label for="pnp-dog">Dog's name</label><input id="pnp-dog" name="Dog Name" required></div>
            <div class="pnp-field"><label for="pnp-breed">Breed (or best-known mix)</label><input id="pnp-breed" name="Dog Breed" required></div>
            <div class="pnp-field"><label for="pnp-tag">Dog licence tag number</label><input id="pnp-tag" name="Dog Licence Tag Number" required></div>
            <div class="pnp-field"><label for="pnp-service">Primary service / area (optional)</label>
              <select id="pnp-service" name="Intended Service">
                <option value="">Select an option</option><option>Dog Cafe</option><option>Playground</option><option>Daycare</option><option>Boarding</option><option>Grooming</option><option>Other / multiple areas</option>
              </select>
            </div>
            <div class="pnp-field"><label for="pnp-vet">Preferred veterinarian (optional)</label><input id="pnp-vet" name="Preferred Veterinarian"></div>
            <div class="pnp-field"><label for="pnp-vet-phone">Veterinarian phone (optional)</label><input id="pnp-vet-phone" name="Veterinarian Phone" type="tel"></div>
          </div>
        </fieldset>

        <fieldset>
          <legend>Vaccination Requirements — Mandatory</legend>
          <p class="pnp-legal">All dogs must have current vaccination records on file before entering or using any part of the premises. Records must identify the dog and show the vaccine type and current expiry/renewal date. Proof can be obtained from your veterinarian. Playground access is refused if records are missing, incomplete or expired.</p>
          <div class="pnp-checks">
            <label class="pnp-check"><input type="checkbox" name="Rabies Record Provided" value="Yes" required><span>I have provided Paws n' Play with my dog's current Rabies vaccination record, or will provide it before my dog's first visit.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Bordetella Record Provided" value="Yes" required><span>I have provided Paws n' Play with my dog's current Kennel Cough (Bordetella) vaccination record, or will provide it before my dog's first visit.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Vaccination Records Required Before Entry" value="Acknowledged" required><span>I understand my dog cannot enter or use any part of the premises, including the cafe lounge and indoor playground, until both required vaccination records have been provided and are on file.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Update Vaccination Records" value="Acknowledged" required><span>I am responsible for providing updated vaccination records when vaccinations are renewed or expire.</span></label>
          </div>
          <p class="pnp-note"><strong>Important:</strong> Checking these boxes does not upload the records. Upload a photo or scan of each record from your Paws n' Play account, or bring the paper copy with you.</p>
        </fieldset>

        <fieldset>
          <legend>Dog Health &amp; Behaviour</legend>
          <div class="pnp-checks">
            <label class="pnp-check"><input type="checkbox" name="Non-Reactive Confirmation" value="Confirmed" required><span><strong>Non-reactive:</strong> To the best of my knowledge, my dog is not reactive toward people or other dogs in a way that would make participation unsafe.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Non-Aggressive Confirmation" value="Confirmed" required><span><strong>Non-aggressive:</strong> To the best of my knowledge, my dog is not aggressive toward people or other dogs.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Good Health Confirmation" value="Confirmed" required><span>My dog is currently in good health and, to the best of my knowledge, does not have a contagious illness, infection, parasites, vomiting, diarrhea, coughing or another condition that could put other dogs or people at risk.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Behaviour Disclosure Agreement" value="Agreed" required><span>I will immediately inform staff of known behavioural concerns, bite history, guarding behaviour, fear, anxiety or other information that could affect safety.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Dogs In Heat Not Permitted" value="Acknowledged" required><span>I understand that dogs in heat are not permitted in the cafe lounge or indoor playground.</span></label>
            <p class="pnp-small pnp-urgent"><svg class="pnp-star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M12 3v18"/><path d="M4.2 7.5l15.6 9"/><path d="M19.8 7.5l-15.6 9"/></g></svg><span>Paws n' Play may refuse or discontinue access if a dog's health or behaviour presents a safety concern.</span></p>
          </div>
          <div class="pnp-field" style="margin-top:1rem"><label for="pnp-behaviour">Additional health or behaviour information (optional)</label><textarea id="pnp-behaviour" name="Additional Health or Behaviour Information" placeholder="Please disclose anything staff should know for safety."></textarea></div>
        </fieldset>

        <fieldset>
          <legend>Owner / Handler Responsibility</legend>
          <div class="pnp-checks">
            <label class="pnp-check"><input type="checkbox" name="Supervision Responsibility" value="Agreed" required><span>I am responsible for my dog and its behaviour while on the premises, including while my dog is in the cafe lounge or the playground.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Supervise and Control Dog" value="Agreed" required><span>I will supervise and maintain reasonable control of my dog in the cafe, playground and other customer areas.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Leash at Table in Cafe Lounge" value="Agreed" required><span>I will keep my dog on a leash at my table in the cafe lounge and under my direct supervision.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Playground Responsibility and Attendants" value="Agreed" required><span>I understand I remain responsible for my dog while it uses the playground, whether I am in the playground or the cafe lounge. Playground attendants provide general supervision, help prevent and address issues, and support a positive playground experience, but their supervision does not replace my responsibility for my dog.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Notify Attendant Before Leaving Dog" value="Agreed" required><span>If I need to use the washroom or leave my dog at any point while in the seating lounge, foyer or playground, I must notify a playground attendant and arrange for the attendant to watch my dog until I return. I must receive confirmation from the attendant before leaving my dog and I remain responsible for my dog.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Dog Licence Tag on Collar" value="Acknowledged" required><span>As per City of Vancouver Animal Control By-law No. 9150, s. 3.5, my dog must wear a licence tag on its collar, and the tag must match the licence tag number entered above.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Cleanup and Rules" value="Agreed" required><span>I will clean up after my dog and follow posted rules and staff instructions.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Responsibility for Dog Damage" value="Agreed" required><span>I accept responsibility for injury or damage caused by my dog to another dog, person, property, furniture, equipment or the premises, to the extent permitted by law.</span></label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Assumption of Risk</legend>
          <p class="pnp-legal">I understand that interactions between dogs involve inherent and unpredictable risks. Even friendly, well-socialized dogs may become frightened, reactive or defensive, be injured or become involved in an altercation. I voluntarily assume the ordinary and inherent risks associated with bringing my dog onto the premises and allowing interaction with other dogs and people, including bites, scratches, falls, collisions, illness, disease transmission, escape, property damage and injury.</p>
          <label class="pnp-check"><input type="checkbox" name="Assumption of Risk Acknowledged" value="Acknowledged" required><span>I have read and acknowledge the assumption-of-risk statement above.</span></label>
        </fieldset>

        <fieldset>
          <legend>Release &amp; Liability</legend>
          <p class="pnp-legal">To the fullest extent permitted by applicable law, I agree that Paws n' Play, its owners, employees, contractors and representatives will not be responsible for injury, illness, loss or damage arising from the ordinary and inherent risks of dog interactions or use of the premises. Nothing in this waiver is intended to exclude or limit liability that cannot legally be excluded or limited under British Columbia law.</p>
          <label class="pnp-check"><input type="checkbox" name="Release and Liability Acknowledged" value="Acknowledged" required><span>I have read and acknowledge the release and liability statement above.</span></label>
        </fieldset>

        <fieldset>
          <legend>Emergency Care</legend>
          <p class="pnp-legal">If an emergency occurs and I cannot be reached, I authorize Paws n' Play staff to take reasonable steps to protect my dog's immediate health and safety, including contacting or transporting my dog to a veterinarian when reasonably necessary. I understand that I am responsible for veterinary expenses incurred on my dog's behalf, except to the extent responsibility is determined otherwise under applicable law.</p>
          <label class="pnp-check"><input type="checkbox" name="Emergency Veterinary Care Authorization" value="Authorized" required><span>I authorize the emergency-care steps described above.</span></label>
        </fieldset>

        <fieldset>
          <legend>Acknowledgement &amp; Signature</legend>
          <div class="pnp-checks">
            <label class="pnp-check"><input type="checkbox" name="Agreement Accuracy Acknowledged" value="Acknowledged" required><span>I have read and understand this agreement and confirm the information I provided is accurate to the best of my knowledge.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Rules Acknowledged" value="Agreed" required><span>I agree to follow Paws n' Play rules and reasonable staff instructions.</span></label>
            <label class="pnp-check"><input type="checkbox" name="Requirements Apply To Cafe and Playground" value="Acknowledged" required><span>I understand the vaccination record and dog licence tag requirements apply to both the cafe and the playground.</span></label>
          </div>
          <div class="pnp-grid" style="margin-top:1rem">
            <div class="pnp-field"><label for="pnp-signature">Owner/Handler electronic signature (type full legal name)</label><input id="pnp-signature" name="Typed Electronic Signature" autocomplete="name" required></div>
            <div class="pnp-field"><label for="pnp-printed">Printed name</label><input id="pnp-printed" name="Printed Name" required></div>
            <div class="pnp-field"><label for="pnp-date">Date</label><input id="pnp-date" name="Signature Date" type="date" required></div>
            <div class="pnp-field"><label for="pnp-dog-confirm">Dog's name (confirm)</label><input id="pnp-dog-confirm" name="Dog Name at Signature" required></div>
            <div class="pnp-field"><label for="pnp-witness">Paws n' Play staff/witness (optional, staff use)</label><input id="pnp-witness" name="Paws n' Play Staff or Witness"></div>
          </div>
          <p class="pnp-small">By typing your full name, you are signing this waiver electronically.</p>
        </fieldset>

        <fieldset>
          <legend>Stay in the Loop (optional)</legend>
          <p class="pnp-small">Tell us what you are interested in and we will only send you news and offers about those things. You can unsubscribe at any time.</p>
          <input type="hidden" name="Interested In" value="">
          <div class="pnp-interests">
            <label class="pnp-check"><input type="checkbox" data-interest="Cafe &amp; lounge"><span>Caf&eacute; &amp; lounge</span></label>
            <label class="pnp-check"><input type="checkbox" data-interest="Playground"><span>Playground</span></label>
            <label class="pnp-check"><input type="checkbox" data-interest="Daycare"><span>Daycare</span></label>
            <label class="pnp-check"><input type="checkbox" data-interest="Boarding"><span>Boarding</span></label>
            <label class="pnp-check"><input type="checkbox" data-interest="Grooming"><span>Grooming</span></label>
            <label class="pnp-check"><input type="checkbox" data-interest="Teeth cleaning"><span>Teeth cleaning</span></label>
            <label class="pnp-check"><input type="checkbox" data-interest="Dog walking"><span>Dog walking</span></label>
            <label class="pnp-check"><input type="checkbox" data-interest="Birthday parties"><span>Birthday parties</span></label>
            <label class="pnp-check"><input type="checkbox" data-interest="Treats &amp; cakes"><span>Treats &amp; cakes</span></label>
          </div>
          <div class="pnp-checks"><label class="pnp-check"><input type="checkbox" name="Email Me News and Offers" value="Yes"><span>Yes, email me news and offers about the things I picked above.</span></label></div>
        </fieldset>

        <div class="pnp-actions" id="pnp-actions">
          <div class="pnp-prog">
            <div class="pnp-prog-top"><p id="pnp-progress" class="pnp-progress" aria-live="polite"></p><span id="pnp-pct" class="pnp-pct" aria-hidden="true">0%</span></div>
            <div class="pnp-bar" role="progressbar" aria-label="Waiver progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="pnp-bar"><i id="pnp-fill"></i></div>
          </div>
          <div class="pnp-tip">
            <span class="pnp-tip-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/></svg></span>
            <p id="pnp-account-note" class="pnp-small"></p>
          </div>
          <div class="pnp-submit-row">
            <button id="pnp-submit" type="submit"><span>Submit waiver</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
            <span class="pnp-small">Your submission is sent to Paws n' Play and copied to the team.</span>
          </div>
          <p id="pnp-status" class="pnp-status" role="status" aria-live="polite"></p>
          <p class="pnp-small pnp-urgent"><svg class="pnp-star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M12 3v18"/><path d="M4.2 7.5l15.6 9"/><path d="M19.8 7.5l-15.6 9"/></g></svg><span>Please do not use this form to submit urgent medical information.</span></p>
        </div>
      </form>
    </section>
  `;

  const loadedAt = Date.now();
  const form = root.querySelector("#pnp-waiver-form");
  const submit = root.querySelector("#pnp-submit");
  const status = root.querySelector("#pnp-status");
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  root.querySelector("#pnp-date").value = localToday;

  // Keep the confirmation dog name in sync with the main dog-name field.
  const dogName = root.querySelector("#pnp-dog");
  const dogConfirm = root.querySelector("#pnp-dog-confirm");
  dogName.addEventListener("input", () => {
    if (!dogConfirm.dataset.userEdited) dogConfirm.value = dogName.value;
  });
  dogConfirm.addEventListener("input", () => { dogConfirm.dataset.userEdited = "true"; });


  // ---- Optional extra: if the visitor is signed in to their Paws n' Play account, ALSO keep a copy of the
  // waiver in their account. This is best-effort. It runs only AFTER the email has been sent successfully,
  // and any problem here is ignored so it can never stop the normal email waiver from working.
  const WAIVER_VERSION = "2026-11-bylaw9150";
  // The café's booking web app (same address the booking form uses). Creates the profile and emails the set-password link.
  const ACCOUNTS_API = "https://script.google.com/macros/s/AKfycbxiA1QCnQxvCxcX52oUKwqWyR7QCeuqzTxVgOubOClVQloZcRQr9dTSVxuNjQjkQ-r1/exec";
  const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/dist/umd/supabase.js";
  let sbPromise = null;
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src; el.async = true; el.onload = resolve; el.onerror = reject;
      document.head.appendChild(el);
    });
  }
  function getSupabase() {
    if (!sbPromise) {
      sbPromise = (async () => {
        if (!window.PNP_CONFIG) await loadScript("pnp-config.js");
        if (!window.supabase) await loadScript(SUPABASE_JS);
        const c = window.PNP_CONFIG;
        if (!c || !c.SUPABASE_URL || c.SUPABASE_URL.indexOf("PASTE_") === 0 || !window.supabase) return null;
        return window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
      })().catch(() => null);
    }
    return sbPromise;
  }
  //ACCT-START
  async function saveToAccount(sb, snap) {
    try {
      if (!sb) return false;
      const sess = await sb.auth.getSession();
      const user = sess && sess.data && sess.data.session && sess.data.session.user;
      if (!user) return false;
      const norm = (v) => String(v || "").toLowerCase().replace(/\s+/g, "");
      const tag = String(snap["Dog Licence Tag Number"] || "").trim();
      const dogName = String(snap["Dog Name"] || "").trim();

      // 1. find the customer's dog (by licence tag, else by name) or add it
      const found = await sb.from("dogs").select("id,name,licence_tag");
      let dogId = null;
      ((found && found.data) || []).forEach((d) => {
        if (dogId) return;
        if ((tag && norm(d.licence_tag) === norm(tag)) || (!tag && norm(d.name) === norm(dogName))) dogId = d.id;
      });
      if (!dogId) {
        const ins = await sb.from("dogs").insert({
          owner_id: user.id, name: dogName.slice(0, 80), breed: String(snap["Dog Breed"] || "").slice(0, 120) || null,
          licence_tag: tag.slice(0, 40) || null
        }).select("id").single();
        dogId = ins && ins.data ? ins.data.id : null;
      }

      // 2. fill in blank contact details (never overwrite what the customer already saved)
      const prof = await sb.from("profiles").select("full_name,phone,emergency_name,emergency_phone").eq("id", user.id).maybeSingle();
      const cur = (prof && prof.data) || {};
      const fill = {};
      if (!cur.full_name && snap["Owner / Handler Name"]) fill.full_name = String(snap["Owner / Handler Name"]).slice(0, 120);
      if (!cur.phone && snap["Owner Phone"]) fill.phone = String(snap["Owner Phone"]).slice(0, 40);
      if (!cur.emergency_name && snap["Emergency Contact Name"]) fill.emergency_name = String(snap["Emergency Contact Name"]).slice(0, 120);
      if (!cur.emergency_phone && snap["Emergency Contact Phone"]) fill.emergency_phone = String(snap["Emergency Contact Phone"]).slice(0, 40);
      if (Object.keys(fill).length) await sb.from("profiles").update(fill).eq("id", user.id);

      // 3. keep the signed waiver
      const w = await sb.from("waivers").insert({
        owner_id: user.id, dog_id: dogId, signed_name: String(snap["Typed Electronic Signature"] || "").slice(0, 120),
        waiver_version: WAIVER_VERSION, answers: snap
      });
      return !(w && w.error);
    } catch (e) {
      console.warn("Waiver not saved to account:", e);
      return false;
    }
  }
  //ACCT-END

  // Tell the visitor whether this waiver will also be saved to an account.
  (async () => {
    const note = root.querySelector("#pnp-account-note");
    if (!note) return;
    const sb = await getSupabase();
    let user = null;
    try { const s = sb && await sb.auth.getSession(); user = s && s.data && s.data.session && s.data.session.user; } catch (_) {}
    if (user) { note.textContent = "You are signed in as " + user.email + ". This waiver will also be saved to your account."; return; }
    if (!sb) return;
    note.appendChild(document.createTextNode("Tip: have a Paws n' Play account? "));
    const a = document.createElement("a"); a.href = "account.html"; a.textContent = "Sign in first";
    note.appendChild(a);
    note.appendChild(document.createTextNode(" and this waiver will also be saved to your account. No account yet? No problem: your waiver is kept on file under your email and joins your account when you sign up with the same address."));
  })();

  // ---- Progress counter, "what is missing" check, and interests ----
  const progress = root.querySelector("#pnp-progress");
  const interestBoxes = Array.from(form.querySelectorAll("[data-interest]"));
  const interestField = form.elements["Interested In"];
  const requiredEls = () => Array.from(form.querySelectorAll("[required]"));
  const isDone = (el) => (el.type === "checkbox" ? el.checked : String(el.value).trim() !== "" && el.checkValidity());
  function labelOf(el) {
    const f = el.closest(".pnp-field");
    let t = f && f.querySelector("label") ? f.querySelector("label").textContent : (el.closest(".pnp-check") && el.closest(".pnp-check").querySelector("span") ? el.closest(".pnp-check").querySelector("span").textContent : el.name);
    t = t.replace(/\*/g, "").replace(/\s+/g, " ").trim();
    return t.length > 80 ? t.slice(0, 77) + "\u2026" : t;
  }
  function updateProgress() {
    const all = requiredEls(), done = all.filter(isDone).length;
    const pct = all.length ? Math.round((done / all.length) * 100) : 0, full = done === all.length;
    progress.textContent = full ? "All set. Everything is complete, so you can press Submit waiver." : done + " of " + all.length + " required items done.";
    const fill = root.querySelector("#pnp-fill"), pc = root.querySelector("#pnp-pct"), bar = root.querySelector("#pnp-bar"), card = root.querySelector("#pnp-actions");
    if (fill) fill.style.width = pct + "%"; if (pc) pc.textContent = pct + "%"; if (bar) bar.setAttribute("aria-valuenow", String(pct));
    if (card) card.setAttribute("data-complete", full ? "true" : "false");
  }
  function syncInterests() { interestField.value = interestBoxes.filter((b) => b.checked).map((b) => b.getAttribute("data-interest")).join(", "); }
  form.addEventListener("input", (e) => {
    const box = e.target.closest && e.target.closest(".pnp-miss");
    if (box && isDone(e.target)) box.classList.remove("pnp-miss");
    syncInterests(); updateProgress();
  });
  form.addEventListener("change", (e) => {
    const box = e.target.closest && e.target.closest(".pnp-miss");
    if (box && isDone(e.target)) box.classList.remove("pnp-miss");
    syncInterests(); updateProgress();
  });
  updateProgress();

  function shakePage() {
    const b = document.body;
    b.classList.remove("pnp-shake"); void b.offsetWidth; b.classList.add("pnp-shake");
    setTimeout(() => b.classList.remove("pnp-shake"), 700);
    try { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); } catch (_) {}
  }

  // ----- phones: collapsible steps (always built; the styling only applies on narrow screens) -----
  const accSets = Array.from(form.querySelectorAll("fieldset"));
  function setAcc(fs, open) {
    if (!fs) return;
    if (open) fs.setAttribute("data-open", "1"); else fs.removeAttribute("data-open");
    const lg = fs.querySelector(":scope > legend"); if (lg) lg.setAttribute("aria-expanded", open ? "true" : "false");
  }
  function openFor(el) { setAcc(el && el.closest ? el.closest("fieldset.pnp-acc") : null, true); }
  function updateAcc() {
    accSets.forEach((fs) => {
      const reqs = Array.from(fs.querySelectorAll("[required]"));
      if (reqs.length && reqs.every(isDone)) fs.setAttribute("data-done", "1"); else fs.removeAttribute("data-done");
    });
  }
  accSets.forEach((fs, i) => {
    const lg = fs.querySelector(":scope > legend"); if (!lg) return;
    const body = document.createElement("div"); body.className = "pnp-acc-body";
    while (lg.nextSibling) body.appendChild(lg.nextSibling);
    fs.appendChild(body); fs.classList.add("pnp-acc");
    const n = document.createElement("em"); n.className = "pnp-acc-n"; n.setAttribute("aria-hidden", "true"); n.innerHTML = '<svg class="pnp-miss-ico" viewBox="0 0 24 24"><path d="M12 4.5v9"/><path d="M12 19.2v.1"/></svg><svg class="pnp-ck" viewBox="0 0 24 24"><path d="M4.5 12.8l5 5L19.5 6.8"/></svg>'; lg.insertBefore(n, lg.firstChild);
    lg.setAttribute("role", "button"); lg.tabIndex = 0;
    const toggle = () => { setAcc(fs, !fs.hasAttribute("data-open")); };
    lg.addEventListener("click", toggle);
    lg.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    const nextFs = accSets[i + 1];
    if (nextFs) {
      const nl = nextFs.querySelector(":scope > legend"), label = nl ? nl.textContent.replace(/^\s*\d+\s*/, "").replace(/\u2713/g, "").trim() : "next step";
      const nb = document.createElement("button"); nb.type = "button"; nb.className = "pnp-acc-next"; nb.textContent = "Next: " + label;
      nb.addEventListener("click", () => { setAcc(fs, false); setAcc(nextFs, true); nextFs.scrollIntoView({ behavior: "smooth", block: "start" }); });
      body.appendChild(nb);
    }
    setAcc(fs, i === 0);
  });
  form.addEventListener("input", updateAcc); form.addEventListener("change", updateAcc); updateAcc();

  function showBad(headline, items, focusEl) {
    status.className = "pnp-status pnp-bad";
    status.textContent = headline;
    if (items && items.length) {
      const ul = document.createElement("ul");
      items.slice(0, 6).forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
      if (items.length > 6) { const li = document.createElement("li"); li.textContent = "and " + (items.length - 6) + " more"; ul.appendChild(li); }
      status.appendChild(ul);
    }
    if (focusEl) {
      openFor(focusEl);
      focusEl.scrollIntoView({ behavior: "smooth", block: "center" });
      try { focusEl.focus({ preventScroll: true }); } catch (_) {}
    }
  }

  // Files the waiver in our own database. This is the copy staff can always see, even if the email service is down.
  async function fileWaiver(snapshot) {
    let savedToAccount = false;
    try {
      savedToAccount = await Promise.race([
        getSupabase().then((sb) => saveToAccount(sb, snapshot)),
        new Promise((resolve) => setTimeout(() => resolve(false), 8000))
      ]);
    } catch (_) { savedToAccount = false; }
    let filedByEmail = false, accountNote = "";
    if (!savedToAccount) {
      try {
        const res = await Promise.race([
          fetch(ACCOUNTS_API, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ action: "customer_waiver", answers: snapshot }) }).then((r) => r.json()),
          new Promise((resolve) => setTimeout(() => resolve(null), 20000))
        ]);
        if (res && res.accounts && res.ok) {
          filedByEmail = true;
          accountNote = res.emailed ? " We have created your Paws n' Play account from this waiver and emailed you a link to set your own password. Please check your inbox (and spam)."
            : res.attached ? " It has been added to your Paws n' Play account." : "";
        }
      } catch (_) { filedByEmail = false; }
      if (!filedByEmail) {
        try {
          filedByEmail = await Promise.race([
            getSupabase().then(async (sb) => {
              if (!sb) return false;
              const r = await sb.rpc("submit_pending_waiver", { p_answers: snapshot });
              return !r.error;
            }),
            new Promise((resolve) => setTimeout(() => resolve(false), 8000))
          ]);
        } catch (_) { filedByEmail = false; }
      }
    }
    return { savedToAccount, filedByEmail, accountNote };
  }

  async function emailWaiver() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(ENDPOINT, { method: "POST", body: new FormData(form), headers: { "Accept": "application/json" }, signal: controller.signal });
      let result = null;
      try { result = await response.json(); } catch (_) { /* non-JSON reply */ }
      if (!response.ok || !result || String(result.success) !== "true") { console.error("Waiver email rejected:", response.status, result); return false; }
      return true;
    } catch (err) {
      console.error("Waiver email failed:", err);
      return false;
    } finally { clearTimeout(timer); }
  }

  let fastWarned = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.className = "pnp-status"; status.textContent = "";
    form.querySelectorAll(".pnp-miss").forEach((n) => n.classList.remove("pnp-miss"));

    // 1. Tell the visitor exactly what is still missing (the browser's own pop-up is easy to miss, especially on a phone).
    const missing = requiredEls().filter((el) => !isDone(el));
    if (missing.length) {
      missing.forEach((el) => { const box = el.closest(".pnp-field, .pnp-check"); if (box) box.classList.add("pnp-miss"); openFor(el); });
      shakePage();
      showBad("Your waiver has not been sent yet. " + missing.length + (missing.length === 1 ? " item still needs" : " items still need") + " your attention (they are highlighted in pink):", missing.map(labelOf), missing[0]);
      return;
    }

    const signature = root.querySelector("#pnp-signature").value.trim();
    const printed = root.querySelector("#pnp-printed").value.trim();
    if (signature.toLocaleLowerCase() !== printed.toLocaleLowerCase()) {
      root.querySelector("#pnp-signature").closest(".pnp-field").classList.add("pnp-miss");
      root.querySelector("#pnp-printed").closest(".pnp-field").classList.add("pnp-miss");
      shakePage();
      showBad("Your typed signature and printed name need to match exactly, so please check both boxes.", [], root.querySelector("#pnp-signature"));
      return;
    }

    // Bot trap: a real person needs more than a few seconds. A second press always goes through.
    if ((Date.now() - loadedAt) / 1000 < MIN_FILL_SECONDS && !fastWarned) {
      fastWarned = true;
      showBad("That was very quick, so please look over your answers and press Submit waiver once more.", [], null);
      return;
    }

    submit.disabled = true;
    submit.textContent = "Submitting\u2026";
    status.textContent = "Sending your waiver securely over HTTPS\u2026";

    try {
      form.elements["Submitted At"].value = new Date().toString();
      form.elements["Submitted From Page"].value = window.location.href;
      syncInterests();
      const snapshot = Object.fromEntries(new FormData(form).entries());

      // The email to the team and the copy in our own database go at the same time. Either one is enough to count as received.
      const [emailOk, filing] = await Promise.all([emailWaiver(), fileWaiver(snapshot)]);
      const filed = filing.savedToAccount || filing.filedByEmail;
      if (!emailOk && !filed) throw new Error("Neither the email nor the database copy went through.");

      // Optional email list (only when the visitor ticked the box)
      if (snapshot["Email Me News and Offers"] === "Yes") {
        getSupabase().then((sb) => sb && sb.rpc("add_marketing_contact", {
          p_email: snapshot["Owner Email"], p_name: snapshot["Owner / Handler Name"], p_phone: snapshot["Owner Phone"],
          p_interests: interestBoxes.filter((b) => b.checked).map((b) => b.getAttribute("data-interest")), p_source: "waiver"
        })).catch(() => {});
      }

      status.className = "pnp-status pnp-ok";
      status.textContent = "Thank you. Your waiver has been received." +
        (filing.savedToAccount ? " A copy has also been saved to your account." : (filing.accountNote || (filing.filedByEmail ? " It is on file under your email address and will join your Paws n' Play account automatically when you sign up with that email." : ""))) +
        " Next step: send us your dog's rabies and kennel cough records (upload a photo or scan from your account, or bring the paper copy). If you have any questions, call " + FALLBACK_PHONE + ".";
      status.scrollIntoView({ behavior: "smooth", block: "center" });
      form.reset();
      root.querySelector("#pnp-date").value = localToday;
      dogConfirm.dataset.userEdited = "";
      syncInterests(); updateProgress();
    } catch (error) {
      console.error("Waiver submission failed:", error);
      // The form is NOT reset on failure, so nothing the visitor typed is lost.
      showBad("We could not confirm that your waiver was received, so please press Submit waiver again. Your answers are still on this page. If it keeps failing, call Paws n' Play at " + FALLBACK_PHONE + " and we will take it over the phone.", [], null);
    } finally {
      submit.disabled = false;
      submit.textContent = "Submit waiver";
    }
  });
})();
