/* admin.js — confirmaciones y menú móvil. Sin scripts en línea (la política de seguridad los bloquea). */
document.addEventListener('submit', function (evento) {
    var formulario = evento.target;
    var mensaje = formulario.getAttribute && formulario.getAttribute('data-confirm');
    if (mensaje && !window.confirm(mensaje)) evento.preventDefault();
});

document.addEventListener('DOMContentLoaded', function () {
    var boton = document.querySelector('.menu-toggle');
    var menu = document.getElementById('menu');
    if (!boton || !menu) return;

    boton.addEventListener('click', function () {
        var abierto = menu.classList.toggle('abierto');
        boton.setAttribute('aria-expanded', String(abierto));
    });
});
