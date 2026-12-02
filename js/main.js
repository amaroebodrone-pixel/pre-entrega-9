// =====================================================
// Simulador de Ahorro Personal
// Pre-Entrega 9: Asincronismo y Promesas
// (continúa lo hecho en las pre-entregas 2 a 8)
//
// Novedades de esta entrega:
//   - Las metas se cargan con una PROMESA consumida con async/await.
//   - Un RECORDATORIO aparece unos segundos después de entrar (setTimeout).
//   - "Ideas de metas" se cargan con otra promesa que puede fallar.
//   - try / catch / finally para manejar los errores.
// =====================================================


// =====================================================
// CLASE: MetaDeAhorro
// Cada meta sabe cuánto necesita, cuánto lleva ahorrado
// y puede calcular su propio progreso.
// =====================================================
class MetaDeAhorro {
    constructor(id, nombre, montoObjetivo, montoAhorrado) {
        this.id = id;
        this.nombre = nombre;
        this.montoObjetivo = montoObjetivo;
        this.montoAhorrado = montoAhorrado;
    }

    // Suma dinero a la meta (modifica el estado del objeto)
    aportar(monto) {
        this.montoAhorrado = this.montoAhorrado + monto;
        return this.montoAhorrado;
    }

    // Cuánto falta para cumplir la meta (nunca menos de 0)
    calcularFaltante() {
        const faltante = this.montoObjetivo - this.montoAhorrado;
        return faltante > 0 ? faltante : 0;
    }

    // Porcentaje de avance (máximo 100%)
    calcularPorcentaje() {
        const porcentaje = Math.round((this.montoAhorrado * 100) / this.montoObjetivo);
        return porcentaje > 100 ? 100 : porcentaje;
    }

    // ¿Ya se cumplió? (true / false)
    estaCumplida() {
        return this.montoAhorrado >= this.montoObjetivo;
    }

    // Meses que faltan según el ahorro mensual del usuario
    calcularMesesRestantes(ahorroMensual) {
        return Math.ceil(this.calcularFaltante() / ahorroMensual);
    }
}


// =====================================================
// STORAGE: claves y datos de ejemplo
// =====================================================
const CLAVE_METAS = "simuladorAhorro_metas";
const CLAVE_AHORRO = "simuladorAhorro_ahorroMensual";
const AHORRO_INICIAL = 85000;

// Datos de ejemplo: se usan solo la primera vez (cuando el storage está vacío)
// o cuando el usuario restablece los datos.
const METAS_DE_EJEMPLO = [
    { id: 1, nombre: "Dron DJI Mini 4 Pro", montoObjetivo: 1380000, montoAhorrado: 415000 },
    { id: 2, nombre: "Parlantes JBL para eventos", montoObjetivo: 960000, montoAhorrado: 230000 },
    { id: 3, nombre: "Monitor para programar", montoObjetivo: 310000, montoAhorrado: 98000 },
    { id: 4, nombre: "Hosting y dominio", montoObjetivo: 147500, montoAhorrado: 60000 },
    { id: 5, nombre: "Curso de ciberseguridad", montoObjetivo: 385000, montoAhorrado: 385000 }
];

// Convierte objetos "planos" (como vienen de JSON.parse) en instancias de la clase,
// para recuperar sus métodos. Usamos DESTRUCTURING en el parámetro.
const crearMetas = (listaPlana) =>
    listaPlana.map(({ id, nombre, montoObjetivo, montoAhorrado }) =>
        new MetaDeAhorro(id, nombre, montoObjetivo, montoAhorrado)
    );

// LEER del storage. JSON.parse convierte el texto guardado en un array de objetos.
// Si todavía no hay nada guardado, getItem devuelve null y "??" usa los datos de ejemplo.
// OJO: si el texto guardado está dañado, JSON.parse tira un error (lo capturamos más abajo).
function cargarMetas() {
    const metasGuardadas = JSON.parse(localStorage.getItem(CLAVE_METAS));

    if (metasGuardadas !== null && !Array.isArray(metasGuardadas)) {
        throw new Error("los datos guardados no tienen el formato correcto");
    }

    return crearMetas(metasGuardadas ?? METAS_DE_EJEMPLO);
}

function cargarAhorro() {
    return Number(localStorage.getItem(CLAVE_AHORRO) ?? AHORRO_INICIAL);
}

// GUARDAR en el storage. JSON.stringify convierte el array de objetos en texto.
function guardarEnStorage() {
    localStorage.setItem(CLAVE_METAS, JSON.stringify(metasDeAhorro));
    localStorage.setItem(CLAVE_AHORRO, ahorroMensual);
}

// Calcula el próximo id libre (el mayor id + 1), para no repetir ids después de recargar
const calcularProximoId = (lista) => lista.reduce((mayor, meta) => (meta.id > mayor ? meta.id : mayor), 0) + 1;


// =====================================================
// PROMESAS: simulan pedirle datos a un servidor
// =====================================================

const DEMORA_CARGA = 1500;           // ms que tarda la "carga" de las metas
const DEMORA_RECORDATORIO = 4000;    // ms que espera el recordatorio
const PROBABILIDAD_FALLA = 0.2;      // 20% de las veces el "servidor" de ideas falla

// Devuelve una PROMESA que se resuelve con las metas guardadas
// después de DEMORA_CARGA ms. Si los datos están dañados, la promesa se RECHAZA.
function obtenerMetasGuardadas() {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                resolve(cargarMetas());
            } catch (error) {
                // El error original (en inglés y técnico) no se lo mostramos al usuario:
                // rechazamos la promesa con un mensaje claro
                reject(new Error("No se pudieron leer tus metas guardadas porque los datos estaban dañados."));
            }
        }, DEMORA_CARGA);
    });
}

// Catálogo de ideas de metas (simula una respuesta de un servidor)
const IDEAS_DE_METAS = [
    { nombre: "Consola de sonido", montoObjetivo: 690000 },
    { nombre: "Micrófonos inalámbricos", montoObjetivo: 245000 },
    { nombre: "Baterías extra para el dron", montoObjetivo: 312000 },
    { nombre: "Máquina de humo", montoObjetivo: 167000 },
    { nombre: "Disco SSD externo de 1 TB", montoObjetivo: 138000 },
    { nombre: "Teclado mecánico", montoObjetivo: 89500 },
    { nombre: "Silla para el escritorio", montoObjetivo: 274000 },
    { nombre: "Router Wi-Fi 6", montoObjetivo: 96000 }
];

// Devuelve una PROMESA con las ideas. A veces el "servidor" no responde y se RECHAZA,
// para poder mostrar cómo se maneja el error en el catch.
function obtenerIdeasDeMetas() {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const falla = Math.random() < PROBABILIDAD_FALLA;
            falla
                ? reject(new Error("El servidor de ideas no respondió."))
                : resolve(IDEAS_DE_METAS);
        }, DEMORA_CARGA);
    });
}


// =====================================================
// ESTADO DE LA APLICACIÓN
// (las metas arrancan vacías y se llenan cuando termina la promesa)
// =====================================================
let metasDeAhorro = [];
let ahorroMensual = cargarAhorro();
let proximoId = 1;
let cargando = true;      // true mientras se están cargando las metas
let temporizadorMensaje;  // para ocultar el mensaje de feedback después de unos segundos


// =====================================================
// SELECCIÓN DE ELEMENTOS DEL DOM
// =====================================================
const mensaje = document.getElementById("mensaje");

const inputAhorro = document.getElementById("input-ahorro");
const btnAhorro = document.getElementById("btn-ahorro");
const textoAhorro = document.getElementById("texto-ahorro");

const contenedorResumen = document.querySelector("#resumen");

const inputNombre = document.getElementById("input-nombre");
const inputObjetivo = document.getElementById("input-objetivo");
const inputInicial = document.getElementById("input-inicial");
const inputPrioritaria = document.getElementById("input-prioritaria");
const btnAgregar = document.getElementById("btn-agregar");

const inputBuscar = document.querySelector("#input-buscar");
const selectFiltro = document.querySelector("#select-filtro");
const selectOrden = document.querySelector("#select-orden");
const contenedorMetas = document.getElementById("contenedor-metas");
const btnRestablecer = document.getElementById("btn-restablecer");

const recordatorio = document.getElementById("recordatorio");
const textoRecordatorio = document.getElementById("texto-recordatorio");
const btnCerrarRecordatorio = document.getElementById("btn-cerrar-recordatorio");

const btnIdeas = document.getElementById("btn-ideas");
const contenedorIdeas = document.getElementById("contenedor-ideas");


// =====================================================
// FUNCIONES AUXILIARES
// =====================================================

// Da formato de pesos argentinos: 45000 -> $45.000
const formatearPesos = (monto) => "$" + monto.toLocaleString("es-AR");

// Saca los espacios de los costados y pone la primera letra en mayúscula: "  dron DJI " -> "Dron DJI"
const normalizarTexto = (texto) => texto.trim().charAt(0).toUpperCase() + texto.trim().slice(1);

// Escribe "1 mes" o "5 meses" según corresponda
const textoMeses = (cantidad) => cantidad === 1 ? "1 mes" : cantidad + " meses";

// Evita que un texto escrito por el usuario se interprete como HTML
const escaparHTML = (texto) => texto.replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Muestra un mensaje en pantalla (tipo: "exito", "aviso" o "error") y lo oculta a los 3 segundos
function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = "mensaje " + tipo;

    clearTimeout(temporizadorMensaje);
    temporizadorMensaje = setTimeout(() => {
        mensaje.className = "mensaje oculto";
    }, 3000);
}

// Resalta por un momento la tarjeta de una meta (después de agregarla o aportarle)
function resaltarMeta(id) {
    const tarjeta = document.querySelector(`.tarjeta[data-id="${id}"]`);
    if (tarjeta) {
        tarjeta.classList.add("resaltada");

        // A los 2 segundos le sacamos el resaltado
        setTimeout(() => {
            tarjeta.classList.remove("resaltada");
        }, 2000);
    }
}


// =====================================================
// RENDERIZADO: dibuja en pantalla según el array
// =====================================================

// Muestra el ahorro mensual actual y la proyección anual
function renderizarAhorro() {
    textoAhorro.innerHTML = `Ahorrás <strong>${formatearPesos(ahorroMensual)}</strong> por mes:
        en un año juntás <strong>${formatearPesos(ahorroMensual * 12)}</strong>.`;
}

// Calcula los totales con reduce y los muestra en tarjetas
function renderizarResumen() {
    if (cargando) {
        contenedorResumen.innerHTML = `<p class="cargando"><span class="spinner"></span> Calculando tu resumen...</p>`;
        return;
    }

    const totalNecesario = metasDeAhorro.reduce((acc, meta) => acc + meta.montoObjetivo, 0);
    const totalAhorrado = metasDeAhorro.reduce((acc, meta) => acc + meta.montoAhorrado, 0);
    const totalFaltante = metasDeAhorro.reduce((acc, meta) => acc + meta.calcularFaltante(), 0);
    const cumplidas = metasDeAhorro.filter((meta) => meta.estaCumplida()).length;
    const avance = totalNecesario > 0 ? Math.round((totalAhorrado * 100) / totalNecesario) : 0;

    contenedorResumen.innerHTML = `
        <div class="dato"><span>Necesitás</span><strong>${formatearPesos(totalNecesario)}</strong></div>
        <div class="dato"><span>Ahorraste</span><strong>${formatearPesos(totalAhorrado)}</strong></div>
        <div class="dato"><span>Te falta</span><strong>${formatearPesos(totalFaltante)}</strong></div>
        <div class="dato"><span>Avance general</span><strong>${avance}%</strong><span>${cumplidas} de ${metasDeAhorro.length} metas cumplidas</span></div>
    `;
}

// Devuelve las metas que se tienen que ver según la búsqueda, el filtro y el orden elegidos
function obtenerMetasVisibles() {
    const textoBuscado = inputBuscar.value.trim().toLowerCase();
    const filtro = selectFiltro.value;
    const orden = selectOrden.value;

    // filter: búsqueda por nombre
    let resultado = metasDeAhorro.filter((meta) => meta.nombre.toLowerCase().includes(textoBuscado));

    // filter: pendientes o cumplidas
    if (filtro === "pendientes") {
        resultado = resultado.filter((meta) => !meta.estaCumplida());
    } else if (filtro === "cumplidas") {
        resultado = resultado.filter((meta) => meta.estaCumplida());
    }

    // sort: sobre una copia para no perder el orden de prioridad original
    resultado = [...resultado];
    if (orden === "mayor-monto") {
        resultado.sort((a, b) => b.montoObjetivo - a.montoObjetivo);
    } else if (orden === "menor-monto") {
        resultado.sort((a, b) => a.montoObjetivo - b.montoObjetivo);
    } else if (orden === "avance") {
        resultado.sort((a, b) => b.calcularPorcentaje() - a.calcularPorcentaje());
    }

    return resultado;
}

// Recorre el array y genera una tarjeta HTML por cada meta (innerHTML + backticks)
function renderizarMetas() {
    // Mientras la promesa no terminó, mostramos un aviso de carga
    if (cargando) {
        contenedorMetas.innerHTML = `<p class="cargando vacio"><span class="spinner"></span> Cargando tus metas...</p>`;
        return;
    }

    const metasVisibles = obtenerMetasVisibles();

    // Limpiamos el contenedor antes de volver a dibujar
    contenedorMetas.innerHTML = "";

    // Si no hay nada para mostrar, avisamos en pantalla por qué
    if (metasVisibles.length === 0) {
        const textoBuscado = inputBuscar.value.trim();

        if (metasDeAhorro.length === 0) {
            contenedorMetas.innerHTML = `<p class="vacio">Todavía no tenés metas. ¡Agregá la primera!</p>`;
        } else if (textoBuscado !== "") {
            contenedorMetas.innerHTML = `<p class="vacio">No se encontró ninguna meta con "${escaparHTML(textoBuscado)}".</p>`;
        } else {
            contenedorMetas.innerHTML = `<p class="vacio">No hay metas que cumplan ese filtro.</p>`;
        }
        return;
    }

    metasVisibles.forEach((meta) => {
        // DESTRUCTURING: sacamos las propiedades que vamos a mostrar
        const { id, nombre, montoObjetivo, montoAhorrado } = meta;

        const porcentaje = meta.calcularPorcentaje();
        const cumplida = meta.estaCumplida();
        const esPrimera = metasDeAhorro[0] === meta;

        // Operador TERNARIO: un texto u otro según si la meta está cumplida
        const detalle = cumplida
            ? "¡Meta cumplida!"
            : `Te faltan ${formatearPesos(meta.calcularFaltante())} (unos ${textoMeses(meta.calcularMesesRestantes(ahorroMensual))})`;

        const zonaAporte = cumplida
            ? ""
            : `<input type="number" class="input-aporte" placeholder="Monto a aportar" min="1">
               <button type="button" class="btn btn-principal btn-aportar" data-id="${id}">Aportar</button>`;

        contenedorMetas.innerHTML += `
            <article class="tarjeta ${cumplida ? "cumplida" : ""}" data-id="${id}">
                <h3>${escaparHTML(nombre)} ${esPrimera ? '<span class="etiqueta">Prioridad</span>' : ""}</h3>
                <p>${formatearPesos(montoAhorrado)} de ${formatearPesos(montoObjetivo)} (${porcentaje}%)</p>
                <div class="barra"><div class="barra-progreso" style="width: ${porcentaje}%"></div></div>
                <p class="texto-suave">${detalle}</p>
                <div class="acciones">
                    ${zonaAporte}
                    <button type="button" class="btn btn-eliminar" data-id="${id}">Eliminar</button>
                </div>
            </article>
        `;
    });
}

// Vuelve a dibujar todo
function actualizarVista() {
    renderizarAhorro();
    renderizarResumen();
    renderizarMetas();
}

// SINCRONIZAR: se llama cada vez que el array cambia.
// 1) el array ya fue actualizado, 2) lo guardamos en el storage, 3) volvemos a renderizar
function sincronizar() {
    guardarEnStorage();
    actualizarVista();
}


// =====================================================
// ACCIONES DEL USUARIO
// =====================================================

// Guarda un nuevo ahorro mensual
function guardarAhorro() {
    if (cargando) {
        mostrarMensaje("Esperá un momento: todavía se están cargando tus metas.", "error");
        return;
    }

    const nuevoAhorro = parseFloat(inputAhorro.value);

    if (isNaN(nuevoAhorro) || nuevoAhorro <= 0) {
        mostrarMensaje("Ingresá un ahorro mensual mayor a 0.", "error");
        return;
    }

    ahorroMensual = nuevoAhorro;
    inputAhorro.value = "";
    sincronizar();
    mostrarMensaje(`Listo: ahora ahorrás ${formatearPesos(ahorroMensual)} por mes.`, "exito");
}

// Crea una meta nueva con los datos del formulario
function agregarMeta() {
    if (cargando) {
        mostrarMensaje("Esperá un momento: todavía se están cargando tus metas.", "error");
        return;
    }

    const nombre = normalizarTexto(inputNombre.value);
    const objetivo = parseFloat(inputObjetivo.value);
    const inicial = inputInicial.value === "" ? 0 : parseFloat(inputInicial.value);

    // Validaciones
    if (nombre === "") {
        mostrarMensaje("Escribí el nombre de la meta.", "error");
        return;
    }
    if (isNaN(objetivo) || objetivo <= 0) {
        mostrarMensaje("El monto que necesitás tiene que ser mayor a 0.", "error");
        return;
    }
    if (isNaN(inicial) || inicial < 0) {
        mostrarMensaje("Lo que ya tenés ahorrado no puede ser negativo.", "error");
        return;
    }
    // some: ¿ya existe una meta con ese nombre?
    if (metasDeAhorro.some((meta) => meta.nombre.toLowerCase() === nombre.toLowerCase())) {
        mostrarMensaje(`La meta "${nombre}" ya está en tu lista.`, "error");
        return;
    }

    const nuevaMeta = new MetaDeAhorro(proximoId, nombre, objetivo, inicial);
    proximoId++;

    if (inputPrioritaria.checked) {
        metasDeAhorro.unshift(nuevaMeta); // al principio: es la prioridad número 1
    } else {
        metasDeAhorro.push(nuevaMeta); // al final
    }

    // Limpiamos el formulario y los filtros para que se vea la meta nueva
    inputNombre.value = "";
    inputObjetivo.value = "";
    inputInicial.value = "";
    inputPrioritaria.checked = false;
    inputBuscar.value = "";
    selectFiltro.value = "todas";

    sincronizar();
    resaltarMeta(nuevaMeta.id);
    mostrarMensaje(`Se agregó la meta "${nombre}".`, "exito");

    // Si la meta vino de una idea, sacamos esa idea de la lista (?. por si no existe)
    contenedorIdeas.querySelector(`.chip[data-nombre="${nombre}"]`)?.remove();
}

// Suma dinero a una meta usando su método aportar() (MODIFICA el dato guardado).
// TRY / CATCH / FINALLY: si algo sale mal, lanzamos un error y el catch avisa al usuario.
function aportarAMeta(id, inputAporte) {
    try {
        const monto = parseFloat(inputAporte.value);
        const meta = metasDeAhorro.find((m) => m.id === id); // find: trae el objeto por su id

        if (meta === undefined) {
            throw new Error("esa meta ya no existe.");
        }
        if (isNaN(monto) || monto <= 0) {
            throw new Error("ingresá un monto mayor a 0.");
        }

        meta.aportar(monto);
        sincronizar();
        resaltarMeta(id);

        // TERNARIO en lugar de un if-else simple
        const texto = meta.estaCumplida()
            ? `¡Felicitaciones! Cumpliste la meta "${meta.nombre}".`
            : `Aportaste ${formatearPesos(monto)} a "${meta.nombre}". Llevás ${meta.calcularPorcentaje()}%.`;

        mostrarMensaje(texto, "exito");
    } catch (error) {
        mostrarMensaje(`No se pudo procesar el aporte: ${error.message}`, "error");
    } finally {
        // Se ejecuta SIEMPRE: haya salido bien o mal, dejamos el campo vacío
        inputAporte.value = "";
    }
}

// Quita una meta del array y del storage (BORRA el dato guardado)
function eliminarMeta(id) {
    const indice = metasDeAhorro.findIndex((meta) => meta.id === id); // findIndex: posición en el array

    // Si no la encuentra, findIndex devuelve -1 y no hacemos nada
    if (indice === -1) {
        return;
    }

    const [eliminada] = metasDeAhorro.splice(indice, 1); // destructuring de array: el primer elemento

    sincronizar();
    mostrarMensaje(`Se eliminó la meta "${eliminada.nombre}" correctamente.`, "aviso");
}

// Borra todo lo guardado en el storage y vuelve a los datos de ejemplo
function restablecerDatos() {
    if (cargando) {
        return;
    }

    localStorage.removeItem(CLAVE_METAS);
    localStorage.removeItem(CLAVE_AHORRO);

    metasDeAhorro = crearMetas(METAS_DE_EJEMPLO);
    ahorroMensual = AHORRO_INICIAL;
    proximoId = calcularProximoId(metasDeAhorro);

    inputBuscar.value = "";
    selectFiltro.value = "todas";
    selectOrden.value = "prioridad";

    sincronizar();
    mostrarMensaje("Se borraron tus datos guardados y se cargaron las metas de ejemplo.", "exito");
}


// =====================================================
// ASINCRONISMO
// =====================================================

// RECORDATORIO con setTimeout: unos segundos después de entrar,
// le mostramos al usuario la meta pendiente que tiene más cerca de cumplir.
function programarRecordatorio() {
    setTimeout(() => {
        const pendientes = metasDeAhorro.filter((meta) => !meta.estaCumplida());

        if (pendientes.length === 0) {
            textoRecordatorio.textContent = metasDeAhorro.length === 0
                ? "Todavía no cargaste metas. ¡Agregá la primera y empezá a ahorrar!"
                : "¡Cumpliste todas tus metas! Es un buen momento para ponerte una nueva.";
        } else {
            // La meta a la que le falta menos dinero
            const masCercana = [...pendientes].sort((a, b) => a.calcularFaltante() - b.calcularFaltante())[0];
            const { nombre } = masCercana;

            textoRecordatorio.textContent =
                `Te faltan ${formatearPesos(masCercana.calcularFaltante())} para cumplir "${nombre}". ` +
                `Ahorrando ${formatearPesos(ahorroMensual)} por mes, la cumplís en ${textoMeses(masCercana.calcularMesesRestantes(ahorroMensual))}.`;
        }

        recordatorio.classList.remove("oculto");
    }, DEMORA_RECORDATORIO);
}

// CARGA INICIAL con async/await dentro de try / catch / finally
async function iniciarSimulador() {
    cargando = true;
    actualizarVista(); // muestra "Cargando tus metas..."

    try {
        metasDeAhorro = await obtenerMetasGuardadas();
        mostrarMensaje(`Se cargaron ${metasDeAhorro.length} metas.`, "exito");
    } catch (error) {
        // Si la promesa se rechaza, avisamos y usamos las metas de ejemplo
        metasDeAhorro = crearMetas(METAS_DE_EJEMPLO);
        mostrarMensaje(`${error.message} Se cargaron las metas de ejemplo.`, "error");
    } finally {
        // Se ejecuta SIEMPRE: termine bien o mal la carga
        cargando = false;
        proximoId = calcularProximoId(metasDeAhorro);
        sincronizar();
        programarRecordatorio();
    }
}

// IDEAS DE METAS con async/await: se cargan cuando el usuario toca el botón
async function cargarIdeas() {
    btnIdeas.disabled = true;
    contenedorIdeas.innerHTML = `<p class="cargando"><span class="spinner"></span> Buscando ideas...</p>`;

    try {
        const ideas = await obtenerIdeasDeMetas();

        // Mostramos solo las que el usuario todavía no tiene
        const nuevas = ideas.filter(({ nombre }) =>
            !metasDeAhorro.some((meta) => meta.nombre.toLowerCase() === nombre.toLowerCase())
        );

        contenedorIdeas.innerHTML = nuevas.length === 0
            ? `<p class="texto-suave">Ya tenés todas las ideas en tu lista.</p>`
            : `<p class="texto-suave">Se cargaron ${nuevas.length} ideas. Tocá una para completar el formulario:</p>
               <div class="ideas">
                   ${nuevas.map(({ nombre, montoObjetivo }) => `
                       <button type="button" class="chip" data-nombre="${nombre}" data-monto="${montoObjetivo}">
                           ${nombre} · ${formatearPesos(montoObjetivo)}
                       </button>`).join("")}
               </div>`;
    } catch (error) {
        contenedorIdeas.innerHTML = `<p class="aviso-error">${error.message} Intentá de nuevo.</p>`;
    } finally {
        btnIdeas.disabled = false;
        btnIdeas.textContent = "Ver otras ideas";
    }
}

// Al tocar una idea, se completa el formulario para que el usuario la revise y la agregue
function usarIdea(boton) {
    const { nombre, monto } = boton.dataset; // destructuring del dataset del botón
    inputNombre.value = nombre;
    inputObjetivo.value = monto;
    inputInicial.focus();
    mostrarMensaje(`Completamos el formulario con "${nombre}". Revisalo y tocá "Agregar meta".`, "exito");
}


// =====================================================
// EVENTOS
// =====================================================

// CLICK en los botones del formulario y del ahorro mensual
btnAhorro.addEventListener("click", guardarAhorro);
btnAgregar.addEventListener("click", agregarMeta);
btnRestablecer.addEventListener("click", restablecerDatos);
btnIdeas.addEventListener("click", cargarIdeas);

// CLICK en el botón de cerrar el recordatorio
btnCerrarRecordatorio.addEventListener("click", () => {
    recordatorio.classList.add("oculto");
});

// CLICK en una idea de meta (también se crean dinámicamente: delegación de eventos)
contenedorIdeas.addEventListener("click", (evento) => {
    const chip = evento.target.closest(".chip");
    if (chip) {
        usarIdea(chip);
    }
});

// TECLADO: Enter en el input de ahorro o en el formulario
inputAhorro.addEventListener("keydown", (evento) => {
    if (evento.key === "Enter") {
        guardarAhorro();
    }
});

[inputNombre, inputObjetivo, inputInicial].forEach((input) => {
    input.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter") {
            agregarMeta();
        }
    });
});

// TECLADO: la lista se filtra mientras el usuario escribe en el buscador
inputBuscar.addEventListener("keyup", renderizarMetas);

// CHANGE: al elegir otro filtro u orden, se vuelve a dibujar la lista
selectFiltro.addEventListener("change", renderizarMetas);
selectOrden.addEventListener("change", renderizarMetas);

// CLICK en los botones de cada tarjeta (Aportar / Eliminar).
// Como las tarjetas se crean dinámicamente, escuchamos el click en el contenedor
// y revisamos qué botón se tocó (delegación de eventos).
contenedorMetas.addEventListener("click", (evento) => {
    const boton = evento.target;
    const id = parseInt(boton.dataset.id);

    if (boton.classList.contains("btn-eliminar")) {
        eliminarMeta(id);
    } else if (boton.classList.contains("btn-aportar")) {
        const inputAporte = boton.parentElement.querySelector(".input-aporte");
        aportarAMeta(id, inputAporte);
    }
});

// Enter dentro del input de aporte de una tarjeta
contenedorMetas.addEventListener("keydown", (evento) => {
    if (evento.key === "Enter" && evento.target.classList.contains("input-aporte")) {
        const boton = evento.target.parentElement.querySelector(".btn-aportar");
        aportarAMeta(parseInt(boton.dataset.id), evento.target);
    }
});


// =====================================================
// INICIO: arranca la carga asíncrona de las metas
// =====================================================
iniciarSimulador();
