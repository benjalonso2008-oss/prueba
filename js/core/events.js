(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});
  var listeners = {};

  BT.Events = {
    on: function (event, handler) {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(handler);
      return function unsubscribe() {
        listeners[event] = (listeners[event] || []).filter(function (fn) {
          return fn !== handler;
        });
      };
    },
    emit: function (event, payload) {
      var list = listeners[event] || [];
      for (var i = 0; i < list.length; i++) {
        list[i](payload);
      }
    }
  };
})(window);
