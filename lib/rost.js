'use strict';
const net = require('node:net');

function validate({host, limit, interval}) {
  if (!net.isIPv4(host) || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host))
    throw new Error('Oppgi en privat IPv4-adresse.');
  if (!Number.isInteger(limit) || limit < 1 || limit > 99 ||
      !Number.isInteger(interval) || interval < 5 || interval > 120)
    throw new Error('Kontroller volumgrense og intervall.');
}

// One connection per job. Only one outstanding request, including during polling.
function session(host, port, work, timeout=2000) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({host, port});
    let buffer = '', pending, closed = false;
    const deadline = setTimeout(() => finish(new Error('TCP-tidsavbrudd')), timeout * 6);
    function finish(error, result) {
      if (closed) return;
      closed = true;
      clearTimeout(deadline);
      if (pending) {
        clearTimeout(pending.timer);
        pending.reject(error || new Error('Avbrutt'));
        pending = null;
      }
      // Let the peer release its client slot before draining the queue.
      if (error) socket.destroy();
      else socket.end();
      setTimeout(() => {
        socket.destroy();
        if (error) reject(error);
        else resolve(result);
      }, 150);
    }
    function ask(key, value='?') {
      return new Promise((ok, fail) => {
        if (pending || closed) return fail(new Error('TCP-forbindelsen er opptatt eller lukket'));
        const timer = setTimeout(() => finish(new Error('Mangler svar på -'+key+'.'+value)), timeout);
        pending = {key, timer, resolve:ok, reject:fail};
        socket.write('-'+key+'.'+value+'\r','ascii');
      });
    }
    socket.setNoDelay(true);
    socket.on('error', finish);
    socket.on('close', () => finish(new Error('Röst lukket forbindelsen')));
    socket.on('data', bytes => {
      buffer += bytes.toString('ascii');
      const lines = buffer.split(/[\r\n]/);
      buffer = lines.pop();
      if (buffer.length > 512) return finish(new Error('Ugyldig svarlengde'));
      for (const raw of lines) {
        const line = raw.trim();
        if (!pending || !line) continue;
        if (/^-e[.]/i.test(line)) return finish(new Error('Röst svarte '+line));
        const match = /^-([pimv])\.(\d{1,3})$/i.exec(line);
        if (!match || match[1].toLowerCase() !== pending.key) continue;
        const n = Number(match[2]);
        if (n > {p:1,i:9,m:1,v:100}[pending.key] || (pending.key==='i' && !n))
          return finish(new Error('Ugyldig verdi '+line));
        const request = pending;
        pending = null;
        clearTimeout(request.timer);
        request.resolve(n);
      }
    });
    socket.once('connect', () => Promise.resolve().then(() => work(ask))
      .then(value => finish(null,value), finish));
  });
}

class Rost {
  constructor(settings, port=50001, timeout=2000) {
    this.settings = settings;
    this.port = port;
    this.timeout = timeout;
    this.tail = Promise.resolve();
  }
  run(work) {
    const task = this.tail.then(async () => {
      const config = this.settings();
      validate(config);
      return session(config.host, this.port, ask => work(ask, config.limit), this.timeout);
    });
    this.tail = task.catch(() => {});
    return task;
  }
  status() {
    return this.run(async ask => {
      const p = await ask('p');
      if (!p) return {p};
      return {p, v:await ask('v'), i:await ask('i'), m:await ask('m')};
    });
  }
  write(key, value) {
    return this.run(async (ask, limit) => {
      if (key === 'v') {
        if (value !== 'd' && value !== 'u' &&
            (!Number.isInteger(value) || value < 0 || value > 100))
          throw new Error('Ugyldig volum');
        if (value === 'u' || value === 'd' || value > limit) {
          const current = await ask('v');
          // Both buttons request one percentage point relative to the live reading.
          if (value === 'd') value = Math.max(0, current - 1);
          if (value === 'u') value = current + 1;
          if (value > limit && value >= current)
            throw new Error('Volumgrense '+limit+' %');
          if (value === current) return {v:current};
        }
      } else if (!(Number.isInteger(value) && (key === 'i' ?
          value >= 1 && value <= 9 : ['p','m'].includes(key) && [0,1].includes(value)))) {
        throw new Error('Ugyldig kommando');
      }
      return {[key]:await ask(key, value)};
    });
  }
}
module.exports = {Rost, validate};
