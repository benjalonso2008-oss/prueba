/**
 * Bus de eventos simple (pub/sub) para desacoplar la lógica de negocio de la interfaz.
 * Permite emitir notificaciones como `data:changed` para refrescar todas las vistas en vivo.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});
  var listeners = {};

  BT.Events = {
    /** Suscribe un callback a un evento y devuelve una función para cancelar la suscripción. */
    on: function (event, handler) {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(handler);
      return function unsubscribe() {
        listeners[event] = (listeners[event] || []).filter(function (fn) {
          return fn !== handler;
        });
      };
    },
    /** Dispara un evento enviando el payload a todos los suscriptores registrados. */
    emit: function (event, payload) {
      var list = listeners[event] || [];
      for (var i = 0; i < list.length; i++) {
        list[i](payload);
      }
    }
  };
})(window);
