/* Súper App Nike — prototipo académico. Funciona sin frameworks, cuentas ni API keys. */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const image = (id, width = 850) => `https://images.unsplash.com/${id}?w=${width}&q=85`;
  const money = value => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(value);
  const readStore = (key, fallback) => {
    try { const stored = JSON.parse(localStorage.getItem(key)); return stored ?? fallback; }
    catch { return fallback; }
  };
  const writeStore = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* La demo sigue funcionando sin almacenamiento. */ }
  };
  const products = [
    { id: "pulse", name: "NIKE AIR PULSE", type: "running", label: "RUNNING", tag: "VELOCIDAD", price: 2499, description: "Diseñado para imaginar kilómetros sin límites.", photo: "photo-1542291026-7eec264c27ff", alt: "Tenis Nike rojo sobre fondo rojo" },
    { id: "velocity", name: "NIKE VELOCITY", type: "training", label: "TRAINING", tag: "VERSATILIDAD", price: 2799, description: "Movimiento y estabilidad para cada sesión.", photo: "photo-1600185365926-3a2ce3cdb9eb", alt: "Tenis Nike blanco con detalles naranjas" },
    { id: "street", name: "NIKE STREET FORM", type: "lifestyle", label: "LIFESTYLE", tag: "ESTILO", price: 3199, description: "Del entrenamiento a la calle, a tu manera.", photo: "photo-1556906781-9a412961c28c", alt: "Tenis Nike negro, blanco y naranja en una azotea" }
  ];
  const challenges = [
    { id: "move", title: "7 DÍAS EN MOVIMIENTO", category: "CONSTANCIA", description: "Registra un día activo cada vez que te muevas. El hábito empieza contigo.", target: 7, unit: "días", icon: "i-run" },
    { id: "run", title: "10 KILÓMETROS", category: "RUNNING", description: "Suma kilómetros a tu ritmo. Un registro equivale a un kilómetro en esta demo.", target: 10, unit: "km", icon: "i-spark" },
    { id: "power", title: "5 SESIONES DE FUERZA", category: "TRAINING", description: "Completa cinco entrenamientos y celebra la consistencia.", target: 5, unit: "sesiones", icon: "i-trophy" }
  ];
  let cart = readStore("nikeDemoCart", {});
  let favorites = readStore("nikeDemoFavorites", []);
  let progress = readStore("nikeDemoChallenges", {});
  let posts = readStore("nikeDemoPosts", []);
  let likedPosts = readStore("nikeDemoLikes", []);
  let currentFilter = "todos";
  let toastTimer;

  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  // Navegación y vista previa del teléfono.
  $("#menuToggle").addEventListener("click", () => {
    const open = $("#mainNav").classList.toggle("open");
    $("#menuToggle").setAttribute("aria-expanded", String(open));
    $("#menuToggle").setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  });
  $$("#mainNav a").forEach(link => link.addEventListener("click", () => {
    $("#mainNav").classList.remove("open");
    $("#menuToggle").setAttribute("aria-expanded", "false");
    $("#menuToggle").setAttribute("aria-label", "Abrir menú");
  }));
  const phoneViews = {
    inicio: { title: "HAZ QUE<br>CUENTE HOY.", subtitle: "Tu experiencia comienza ahora.", photo: "photo-1600185365926-3a2ce3cdb9eb", alt: "Tenis Nike blanco y naranja", tag: "NIKE AR", caption: "DESCUBRE TU PRÓXIMO PAR" },
    entrena: { title: "MUEVE TU<br>MEJOR VERSIÓN.", subtitle: "Un entrenamiento a tu medida.", photo: "photo-1599058917212-d750089bc07e", alt: "Atleta entrenando con cuerdas", tag: "NIKE TRAIN", caption: "ENTRENA CON INTENCIÓN" },
    tienda: { title: "ENCUENTRA<br>TU IMPULSO.", subtitle: "Descubre calzado para tu objetivo.", photo: "photo-1542291026-7eec264c27ff", alt: "Tenis Nike rojo", tag: "NIKE SHOP", caption: "TU SIGUIENTE PAR TE ESPERA" },
    retos: { title: "CADA DÍA<br>CUENTA.", subtitle: "Tu progreso, paso a paso.", photo: "photo-1552674605-db6ffd4facb5", alt: "Atletas corriendo al amanecer", tag: "NIKE CHALLENGE", caption: "SUPERA TU PROPIA MARCA" }
  };
  $$("[data-phone-tab]").forEach(button => button.addEventListener("click", () => {
    $$("[data-phone-tab]").forEach(tab => {
      const selected = tab === button;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-pressed", String(selected));
    });
    const view = phoneViews[button.dataset.phoneTab];
    // El HTML de title proviene exclusivamente de las constantes de esta aplicación.
    $("#phoneHeading").innerHTML = view.title;
    $("#phoneSubheading").textContent = view.subtitle;
    $("#phoneVisual img").src = image(view.photo, 650);
    $("#phoneVisual img").alt = view.alt;
    $("#phoneVisual .phone-visual-tag").lastChild.textContent = " " + view.tag;
    $("#phoneVisual .phone-visual-caption").textContent = view.caption;
  }));

  // Recomendaciones basadas en elecciones del usuario; no consulta un modelo externo.
  const plans = {
    running: { title: "CORRE HACIA TU META", product: "NIKE AIR PULSE", id: "pulse", guide: "Alterna caminata rápida y carrera suave. Termina con respiración y movilidad." },
    fuerza: { title: "FUERZA EN ACCIÓN", product: "NIKE VELOCITY", id: "velocity", guide: "Combina sentadillas, empujes y planchas con descansos según tu nivel." },
    movimiento: { title: "ACTIVA TU DÍA", product: "NIKE STREET FORM", id: "street", guide: "Comienza con una caminata activa y termina con ejercicios de movilidad." }
  };
  $("#recommendForm").addEventListener("submit", event => {
    event.preventDefault();
    const goal = $("#goalSelect").value, level = $("#levelSelect").value, minutes = $("#minutesSelect").value;
    const plan = plans[goal];
    const levelCopy = { inicio: "a ritmo inicial", medio: "a ritmo intermedio", alto: "a ritmo avanzado" }[level];
    const result = $("#recommendResult");
    result.replaceChildren();
    const caption = document.createElement("small"); caption.textContent = "TU PLAN DE DEMOSTRACIÓN";
    const heading = document.createElement("h3"); heading.textContent = plan.title;
    const description = document.createElement("p"); description.textContent = `${minutes} minutos ${levelCopy}. ${plan.guide} Calzado sugerido: ${plan.product}.`;
    const link = document.createElement("a"); link.href = "#tienda"; link.className = "button button-outline"; link.textContent = "VER CALZADO";
    result.append(caption, heading, description, link);
    result.hidden = false;
    result.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  // Visor conceptual AR. Cambia modelos y estado visual, sin solicitar acceso a cámara.
  const arModels = {
    pulse: { photo: "photo-1542291026-7eec264c27ff", alt: "Tenis Nike rojo, vista virtual del modelo Air Pulse" },
    velocity: { photo: "photo-1600185365926-3a2ce3cdb9eb", alt: "Tenis Nike blanco y naranja, vista virtual del modelo Velocity" }
  };
  $$("[data-ar-model]").forEach(button => button.addEventListener("click", () => {
    $$("[data-ar-model]").forEach(option => {
      const selected = option === button;
      option.classList.toggle("active", selected);
      option.setAttribute("aria-pressed", String(selected));
    });
    const model = arModels[button.dataset.arModel];
    $("#arShoe").src = image(model.photo, 1000);
    $("#arShoe").alt = model.alt;
  }));
  $("#arAngle").addEventListener("input", event => {
    const angle = Number(event.target.value);
    $("#angleValue").textContent = `${angle}°`;
    $("#arShoe").style.transform = `perspective(900px) rotateY(${angle}deg)`;
  });
  $("#arToggle").addEventListener("click", () => {
    const active = $("#arViewer").classList.toggle("active");
    $("#arToggle").setAttribute("aria-pressed", String(active));
    $("#arToggle").textContent = active ? "DESACTIVAR VISTA AR" : "ACTIVAR VISTA AR";
    $("#viewerHint").textContent = active ? `VISTA ACTIVA · ${$("#arSize").value} · DEMO SIN CÁMARA` : "ACTIVA LA VISTA PARA ESCANEAR";
    if (active) toast("Vista de realidad aumentada simulada activada.");
  });
  $("#arSize").addEventListener("change", () => {
    if ($("#arViewer").classList.contains("active")) $("#viewerHint").textContent = `VISTA ACTIVA · ${$("#arSize").value} · DEMO SIN CÁMARA`;
  });

  // Catálogo y carrito local: los precios son parte de una simulación.
  function renderProducts() {
    const visible = products.filter(product => currentFilter === "todos" || product.type === currentFilter);
    $("#productGrid").innerHTML = visible.map(product => `
      <article class="product-card">
        <div class="product-photo">
          <img src="${image(product.photo)}" alt="${product.alt}" loading="lazy">
          <span class="product-pill">${product.tag}</span>
          <button type="button" class="favorite ${favorites.includes(product.id) ? "active" : ""}" data-favorite="${product.id}" aria-label="${favorites.includes(product.id) ? "Quitar de favoritos" : "Añadir a favoritos"} ${product.name}" aria-pressed="${favorites.includes(product.id)}"><svg><use href="#i-heart"></use></svg></button>
        </div>
        <div class="product-info"><small>${product.label} / CONCEPTO</small><h3>${product.name}</h3><p>${product.description}</p><div class="product-bottom"><strong>${money(product.price)}</strong><button type="button" class="button button-neon" data-add="${product.id}">AÑADIR AL CARRITO</button></div></div>
      </article>`).join("");
  }
  $$(".filter").forEach(button => button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    $$(".filter").forEach(filter => {
      const selected = filter === button;
      filter.classList.toggle("active", selected);
      filter.setAttribute("aria-pressed", String(selected));
    });
    renderProducts();
  }));
  $("#productGrid").addEventListener("click", event => {
    const add = event.target.closest("[data-add]");
    const fav = event.target.closest("[data-favorite]");
    if (add) {
      const product = products.find(item => item.id === add.dataset.add);
      if (!product) return;
      cart[product.id] = Math.min((Number(cart[product.id]) || 0) + 1, 99);
      writeStore("nikeDemoCart", cart);
      renderCart();
      toast(`${product.name} añadido al carrito de demostración.`);
    }
    if (fav) {
      const id = fav.dataset.favorite;
      favorites = favorites.includes(id) ? favorites.filter(value => value !== id) : [...favorites, id];
      writeStore("nikeDemoFavorites", favorites);
      renderProducts();
      toast(favorites.includes(id) ? "Guardado en favoritos." : "Eliminado de favoritos.");
    }
  });
  function renderCart() {
    const validItems = products.filter(product => Number(cart[product.id]) > 0);
    $("#cartCount").textContent = validItems.reduce((sum, product) => sum + Number(cart[product.id]), 0);
    $("#cartItems").innerHTML = validItems.length ? validItems.map(product => `
      <div class="cart-item"><img src="${image(product.photo, 170)}" alt="${product.alt}" loading="lazy"><div><strong>${product.name}</strong><small>Cantidad: ${Number(cart[product.id])} · ${money(product.price)} c/u</small><button type="button" data-remove="${product.id}">Quitar una unidad</button></div><strong>${money(product.price * Number(cart[product.id]))}</strong></div>
    `).join("") : '<p class="cart-empty">Tu carrito está vacío. Explora el catálogo para añadir calzado.</p>';
    $("#cartTotal").textContent = money(validItems.reduce((sum, product) => sum + product.price * Number(cart[product.id]), 0));
  }
  let lastFocus = null;
  function closeCart() {
    $("#cartDrawer").hidden = true;
    $("#cartBackdrop").hidden = true;
    document.body.classList.remove("no-scroll");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  $("#cartTrigger").addEventListener("click", () => {
    lastFocus = document.activeElement;
    $("#cartDrawer").hidden = false;
    $("#cartBackdrop").hidden = false;
    document.body.classList.add("no-scroll");
    $("#cartClose").focus();
  });
  $("#cartClose").addEventListener("click", closeCart);
  $("#cartBackdrop").addEventListener("click", closeCart);
  $("#cartItems").addEventListener("click", event => {
    const remove = event.target.closest("[data-remove]");
    if (!remove) return;
    cart[remove.dataset.remove] -= 1;
    if (cart[remove.dataset.remove] <= 0) delete cart[remove.dataset.remove];
    writeStore("nikeDemoCart", cart);
    renderCart();
  });
  $("#checkoutDemo").addEventListener("click", () => toast("Compra simulada: no se genera un pedido ni se realiza un cobro."));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (!$("#cartDrawer").hidden) closeCart();
      if (!$("#chatPanel").hidden) closeChat();
    }
    if (event.key === "Tab" && !$("#cartDrawer").hidden) {
      const focusable = $$('button:not([disabled]),a[href],input,select,textarea', $("#cartDrawer")).filter(el => el.getClientRects().length);
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  renderProducts();
  renderCart();

  // Selector de música: el enlace abre una búsqueda real de Spotify.
  const playlists = {
    run: { name: "RUN MODE", url: "https://open.spotify.com/search/running" },
    power: { name: "POWER SET", url: "https://open.spotify.com/search/workout" },
    focus: { name: "FOCUS FLOW", url: "https://open.spotify.com/search/focus%20training" }
  };
  $$(".playlist").forEach(button => button.addEventListener("click", () => {
    $$(".playlist").forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    const chosen = playlists[button.dataset.playlist];
    $("#playlistNow").textContent = chosen.name;
    $("#spotifyLink").href = chosen.url;
  }));

  // Retos locales.
  function renderChallenges() {
    $("#challengeGrid").innerHTML = challenges.map(challenge => {
      const state = progress[challenge.id] || { joined: false, count: 0 };
      const count = Math.min(Math.max(Number(state.count) || 0, 0), challenge.target);
      const percentage = Math.round(count / challenge.target * 100);
      return `<article class="challenge-card"><svg class="challenge-icon"><use href="#${challenge.icon}"></use></svg><small>${challenge.category}</small><h3>${challenge.title}</h3><p>${challenge.description}</p><div class="challenge-progress"><div><span>${count} / ${challenge.target} ${challenge.unit}</span><span>${percentage}%</span></div><div class="progress-track"><span style="width:${percentage}%"></span></div></div><button class="button ${state.joined ? "button-outline" : "button-neon"} button-wide" type="button" data-challenge="${challenge.id}" ${count >= challenge.target ? "disabled" : ""}>${count >= challenge.target ? "¡RETO COMPLETADO!" : state.joined ? "REGISTRAR AVANCE" : "UNIRME AL RETO"}</button></article>`;
    }).join("");
  }
  $("#challengeGrid").addEventListener("click", event => {
    const button = event.target.closest("[data-challenge]");
    if (!button) return;
    const id = button.dataset.challenge;
    const state = progress[id] || { joined: false, count: 0 };
    if (state.joined) { state.count += 1; toast("¡Avance registrado! Sigue así."); }
    else { state.joined = true; toast("Te uniste al reto. ¡Vamos por ese objetivo!"); }
    progress[id] = state;
    writeStore("nikeDemoChallenges", progress);
    renderChallenges();
  });
  renderChallenges();

  // Muro de ejemplo; el texto de la persona se añade con textContent.
  const examplePosts = [
    { id: "demo1", name: "Comunidad Nike", initials: "N", text: "Un kilómetro a la vez. ¿Cuál será tu pequeño logro de hoy?", likes: 24, label: "ejemplo" },
    { id: "demo2", name: "Equipo de entrenamiento", initials: "E", text: "La constancia también se entrena. Hoy sumamos una sesión más.", likes: 16, label: "ejemplo" }
  ];
  function renderFeed() {
    $("#feedList").replaceChildren();
    [...posts, ...examplePosts].forEach(post => {
      const article = document.createElement("article"); article.className = "post";
      const avatar = document.createElement("div"); avatar.className = "post-avatar"; avatar.textContent = post.initials;
      const body = document.createElement("div"); body.className = "post-body";
      const heading = document.createElement("h3"); heading.textContent = post.name + " ";
      const label = document.createElement("span"); label.textContent = "· " + post.label; heading.append(label);
      const copy = document.createElement("p"); copy.textContent = post.text;
      const like = document.createElement("button"); like.type = "button"; like.className = "post-like" + (likedPosts.includes(post.id) ? " active" : "");
      like.dataset.like = post.id;
      like.setAttribute("aria-label", (likedPosts.includes(post.id) ? "Quitar me gusta de " : "Dar me gusta a ") + post.name);
      like.setAttribute("aria-pressed", String(likedPosts.includes(post.id)));
      like.innerHTML = '<svg><use href="#i-heart"></use></svg>';
      like.append(document.createTextNode(" " + ((post.likes || 0) + (likedPosts.includes(post.id) ? 1 : 0))));
      body.append(heading, copy, like); article.append(avatar, body); $("#feedList").append(article);
    });
  }
  $("#postText").addEventListener("input", event => { $("#postRemaining").textContent = `${180 - event.target.value.length} caracteres disponibles`; });
  $("#postForm").addEventListener("submit", event => {
    event.preventDefault();
    const value = $("#postText").value.trim();
    if (!value) return;
    posts.unshift({ id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`, name: "Tú", initials: "T", text: value.slice(0, 180), likes: 0, label: "publicación local" });
    posts = posts.slice(0, 12);
    writeStore("nikeDemoPosts", posts);
    $("#postForm").reset();
    $("#postRemaining").textContent = "180 caracteres disponibles";
    renderFeed();
    toast("Publicación añadida a tu demo local.");
  });
  $("#feedList").addEventListener("click", event => {
    const button = event.target.closest("[data-like]");
    if (!button) return;
    const id = button.dataset.like;
    likedPosts = likedPosts.includes(id) ? likedPosts.filter(value => value !== id) : [...likedPosts, id];
    writeStore("nikeDemoLikes", likedPosts);
    renderFeed();
  });
  renderFeed();

  // Asistente por reglas: intención y contexto básico, sin servicios externos.
  let chatPending = null;
  function normalize(text) {
    return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function chatMessage(text, role) {
    const message = document.createElement("div");
    message.className = `chat-bubble ${role}`;
    message.textContent = text;
    $("#chatMessages").append(message);
    $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
  }
  function openChat() {
    $("#chatPanel").hidden = false;
    $("#chatLauncher").setAttribute("aria-expanded", "true");
    if (!$("#chatMessages").children.length) chatMessage("¡Hola! Soy Nike AI, el asistente de esta demo. Puedo sugerirte calzado, entrenamientos, retos y música; también explicarte las compras de prueba. ¿Qué te gustaría hacer?", "bot");
    $("#chatInput").focus();
  }
  function closeChat() {
    $("#chatPanel").hidden = true;
    $("#chatLauncher").setAttribute("aria-expanded", "false");
    $("#chatLauncher").focus();
  }
  $("#chatLauncher").addEventListener("click", () => $("#chatPanel").hidden ? openChat() : closeChat());
  $("#chatClose").addEventListener("click", closeChat);
  $$("[data-chat-open]").forEach(button => button.addEventListener("click", openChat));
  const detectGoal = text => /correr|corro|running|maraton|trot|cardio/.test(text) ? "running" :
    /fuerza|pesas|musculo|gym|gimnas|hiit|sentadill/.test(text) ? "fuerza" :
    /camin|mover|movimiento|iniciar|principiante|salud/.test(text) ? "movimiento" : null;
  function answerChat(raw) {
    const text = normalize(raw);
    const goal = detectGoal(text);
    const time = text.match(/\b(15|20|30|40|45|60)\s*(min|minutos)?\b/);
    const duration = time ? `${time[1]} minutos` : "20 a 30 minutos";
    if (chatPending && goal) {
      const pending = chatPending; chatPending = null;
      return pending === "product" ? productAdvice(goal) : trainingAdvice(goal, duration);
    }
    if (/pedido|envio|rastreo|rastrear|pago|pagos|devoluc|comprar|carrito|compra/.test(text)) {
      chatPending = null;
      return "Esta es una demo universitaria: el carrito funciona en tu navegador, pero no cobra, genera pedidos ni permite rastrear envíos reales. Para probarlo, abre Tienda, añade un par y pulsa el icono de bolsa.";
    }
    if (/spotify|playlist|musica|cancion|audio|ritmo/.test(text)) {
      chatPending = null;
      return goal === "fuerza" ? "Para fuerza te sugiero POWER SET. Selecciónala en la sección Música y usa «Abrir en Spotify» para explorar música real." :
        goal === "running" ? "Para correr te sugiero RUN MODE. Ve a Música y abre la búsqueda de Spotify cuando quieras escuchar." :
        "¿Buscas energía o concentración? Prueba RUN MODE para correr, POWER SET para fuerza o FOCUS FLOW para enfocarte. La demo abre Spotify en otra pestaña.";
    }
    if (/reto|desafio|challenge|competir|objetivo/.test(text) && !/tenis|producto/.test(text)) {
      chatPending = null;
      return goal === "running" ? "Prueba el reto de 10 kilómetros: únete y registra avances desde la sección Retos. El progreso se guarda en este navegador." :
        goal === "fuerza" ? "Te sugiero «5 sesiones de fuerza». Únete en Retos y registra una sesión cada vez que completes una." :
        "Puedes comenzar con «7 días en movimiento». Únete en Retos, registra tus avances y ve cómo crece la barra de progreso.";
    }
    if (/entrenamiento|entrenar|rutina|ejercicio|plan|hiit/.test(text) || (chatPending === "training" && goal)) {
      if (!goal) { chatPending = "training"; return "¡Vamos a armar tu sesión! ¿Tu objetivo es correr, ganar fuerza o moverte más? También puedes decirme cuánto tiempo tienes."; }
      chatPending = null;
      return trainingAdvice(goal, duration);
    }
    if (/tenis|calzado|zapato|producto|recomiend|recomenda|sneaker/.test(text) || (chatPending === "product" && goal)) {
      if (!goal) { chatPending = "product"; return "¿Para qué los necesitas: correr, entrenar fuerza o caminar y moverte a diario? Así puedo recomendarte un par del catálogo de demostración."; }
      chatPending = null;
      return productAdvice(goal);
    }
    if (/realidad|aumentada|\bar\b|camara|virtual/.test(text)) {
      chatPending = null;
      return "En Realidad Aumentada puedes cambiar modelo, talla y ángulo. Pulsa «Activar vista AR» para ver una simulación visual; esta versión no enciende la cámara ni mide el pie.";
    }
    if (/comunidad|publicar|post|like/.test(text)) {
      chatPending = null;
      return "En Comunidad puedes publicar un logro y dar me gusta. Todo queda guardado solo en tu navegador; otras personas no verán tu publicación.";
    }
    if (/ayuda|funciona|seccion|app|hacer|hola|buenas/.test(text)) {
      chatPending = null;
      return "Puedes probar la vista AR, crear un plan en Entrena, filtrar calzado en Tienda, abrir Spotify, seguir retos y publicar en Comunidad. Dime qué sección quieres explorar.";
    }
    if (/gracias|perfecto/.test(text)) return "¡Para eso estoy! Elige tu siguiente meta y seguimos.";
    return "Puedo ayudarte con productos, rutinas, pedidos de prueba, retos, Spotify o funciones de la app. Cuéntame tu objetivo y te doy una recomendación.";
  }
  function productAdvice(goal) {
    const chosen = plans[goal];
    return `Para ${goal === "running" ? "correr" : goal === "fuerza" ? "entrenar fuerza" : "moverte a diario"}, mi recomendación de concepto es ${chosen.product}. Puedes verlo en Tienda y añadirlo al carrito de demostración. El precio mostrado es ilustrativo.`;
  }
  function trainingAdvice(goal, duration) {
    const chosen = plans[goal];
    return `Te sugiero «${chosen.title}» durante ${duration}. ${chosen.guide} Si me dices tu nivel, puedes usar el formulario de Entrena para ajustar la propuesta.`;
  }
  function sendChat(text) {
    const content = text.trim().slice(0, 300);
    if (!content) return;
    chatMessage(content, "user");
    chatMessage(answerChat(content), "bot");
  }
  $("#chatForm").addEventListener("submit", event => {
    event.preventDefault();
    sendChat($("#chatInput").value);
    $("#chatInput").value = "";
    $("#chatInput").focus();
  });
  $("#chatChips").addEventListener("click", event => {
    const chip = event.target.closest("[data-prompt]");
    if (chip) sendChat(chip.dataset.prompt);
  });
})();