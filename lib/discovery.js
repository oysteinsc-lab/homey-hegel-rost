'use strict';
const {validate} = require('./rost');

// Only read a device description from the private IPv4 address that advertised it.
async function description(address, location) {
  const url = new URL(location);
  if (url.hostname !== address || url.protocol !== 'http:' || url.username || url.password)
    throw new Error('Invalid SSDP location');
  const response = await fetch(url, {redirect:'error',signal:AbortSignal.timeout(1800)});
  if (!response.ok) throw new Error('Description unavailable');
  let xml = '';
  const decoder = new TextDecoder();
  for await (const part of response.body) {
    xml += decoder.decode(part,{stream:true});
    if (xml.length > 131072) throw new Error('Description too large');
  }
  return xml + decoder.decode();
}

function identify(text) {
  const normalized = text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return /(?:^|[^a-z])(?:hegel[ _-]*)?ro(?:e)?st(?:[^a-z]|$)/.test(normalized) ||
    (/hegel/.test(normalized) && !/\bh\d{2,3}/.test(normalized));
}

async function discover(homey,read=description) {
  const found = new Map();
  const pending = new Map();
  for (const id of ['rost-raop','rost-airplay','rost-renderer']) {
    let results;
    try { results = homey.discovery.getStrategy(id).getDiscoveryResults(); }
    catch { continue; }
    for (const r of Object.values(results)) {
      const host = r.address;
      try { validate({host,limit:60,interval:10}); } catch { continue; }
      const h = r.headers || {};
      const hints = [r.name,r.fullname,r.host,r.txt?.am,r.txt?.model,h.server,h.usn].filter(Boolean).join(' ');
      if (identify(hints)) found.set(host,{host});
      if (id==='rost-renderer' && h.location) pending.set(host,h.location);
    }
  }
  await Promise.all([...pending].filter(([ip])=>!found.has(ip)).slice(0,24).map(async ([host,url])=>{
    try {
      const xml = await read(host,url);
      const hints = [...xml.matchAll(/<(?:\w+:)?(?:friendlyName|manufacturer|modelName|modelDescription)\b[^>]*>([^<]*)</gi)]
        .map(m=>m[1]).join(' ');
      if (identify(hints)) found.set(host,{host});
    } catch { /* Unreachable media renderers do not block manual pairing. */ }
  }));
  return [...found.values()];
}
module.exports = {discover,description};
