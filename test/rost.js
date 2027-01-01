'use strict';
const net = require('node:net');
const test = require('node:test');
const assert = require('node:assert/strict');
const {Rost,validate} = require('../lib/rost');
const config = {host:'10.0.0.10',limit:30,interval:10};

test('Röst over TCP',async t => {
  const state = {p:1,v:20,i:5,m:0};
  let silent=false, active=0, peak=0;
  const log=[];
  const server=net.createServer(socket=>{
    peak=Math.max(peak,++active);
    socket.on('close',()=>active--);
    socket.on('error',()=>{});
    let data='';
    socket.on('data',chunk=>{
      const frames=(data+chunk).split('\r');
      data=frames.pop();
      for (const line of frames) {
        log.push(line);
        if(silent) continue;
        const [,k,v]=/^-([pvim])\.(.+)$/.exec(line);
        if(v!=='?') state[k]=v==='d'?Math.max(0,state[k]-1):Number(v);
        socket.write((k==='v'?'-m.0\r':'')+'-'+k+'.');
        setTimeout(()=>socket.write(state[k]+'\r\n'),4);
      }
    });
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  t.after(()=>server.close());
  // Redirect only the test session to the loopback simulator.
  const dial=net.createConnection;
  net.createConnection=opts=>dial({...opts,host:'127.0.0.1'});
  t.after(()=>{net.createConnection=dial;});
  const client = new Rost(()=>config,server.address().port,250);
  await t.test('Fragmenterte svar og uventet mute-melding',async()=>{
    assert.deepEqual(await client.status(),state);
  });
  await t.test('Volum ned fra 20 til 19',async()=>{
    assert.deepEqual(await client.write('v','d'),{v:19});
    assert.deepEqual(log.slice(-2),['-v.?','-v.19']);
  });
  await t.test('Kø, volum opp, inngang og mute',async()=>{
    await Promise.all([client.write('v','u'),client.write('i',6),client.write('m',1)]);
    assert.deepEqual(state,{p:1,v:20,i:6,m:1});
    assert.equal(peak,1);
  });
  await t.test('Avviser økning over grensen og tillater reduksjon',async()=>{
    await assert.rejects(client.write('v',31),/Volumgrense/);
    state.v=40;
    await assert.rejects(client.write('v','u'),/Volumgrense/);
    await client.write('v',35);
    assert.equal(state.v,35);
    await client.write('v',19);
  });
  await t.test('Av og på',async()=>{
    await client.write('p',0);
    assert.deepEqual(await client.status(),{p:0});
    await client.write('p',1);
  });
  await t.test('Tidsavbrudd uten repetisjon av volumkommando',async()=>{
    silent=true;
    const n=log.length;
    await assert.rejects(client.write('v','d'),/Mangler svar/);
    silent=false;
    assert.equal(log.length,n+1);
    assert.deepEqual(await client.status(),state);
  });
  await t.test('Validering',async()=>{
    assert.throws(()=>validate({...config,host:'example.com'}));
    await assert.rejects(client.write('i',10));
    await assert.rejects(client.write('v',-1));
  });
  await t.test('Homey-adapteren konverterer volum begge veier',async()=>{
    const Module=require('node:module');
    const original=Module._load;
    Module._load=function(id,...args){return id==='homey'?{Device:class {}}:original.call(this,id,...args);};
    const Device=require('../drivers/rost/device');
    Module._load=original;
    const caps={},listeners={},store={},options={};
    const added=[];
    let deviceClass='speaker';

    const d=Object.assign(new Device(),{
      homey:{__:labels=>labels.no},
      getClass:()=>deviceClass,setClass:v=>{deviceClass=v;},
      getStoreValue:k=>store[k],setStoreValue:(k,v)=>{store[k]=v;},
      hasCapability:k=>added.includes(k),addCapability:k=>added.push(k),
      getCapabilityOptions:k=>options[k],setCapabilityOptions:(k,v)=>{options[k]=v;},
      setSettings:v=>Object.assign(config,v),
      getSettings:()=>config,getSetting:k=>config[k],getAvailable:()=>true,
      getCapabilityValue:k=>caps[k],setCapabilityValue:(k,v)=>{caps[k]=v;},
      registerCapabilityListener:(k,f)=>{listeners[k]=f;},schedule:()=>{}
    });
    await d.onInit();
    assert.equal(config.limit,60);
    assert.equal(options.volume_set.step,0.01);
    config.limit=30;
    await d.onInit();
    assert.equal(config.limit,30);
    assert.equal(deviceClass,'speaker');
    await d.onSettings({newSettings:{...config,display_class:'amplifier'},changedKeys:['display_class']});
    assert.equal(deviceClass,'amplifier');
    assert.deepEqual(added,['measure_rost_status','measure_rost_input','measure_rost_volume']);
    config.limit=60;
    d.client=client;
    await d.refresh();
    assert.equal(caps.volume_set,0.19);
    assert.equal(caps.measure_rost_volume,19);
    assert.equal(caps.measure_rost_status,'Optisk 2 · 19 % · Mute');
    await listeners.volume_mute(false);
    assert.equal(caps.measure_rost_status,'Optisk 2 · 19 %');
    await listeners.volume_set(0.18);
    assert.equal(state.v,18);
    assert.equal(caps.volume_set,0.18);
    await listeners.volume_down(true);
    assert.equal(caps.volume_set,0.17);
    assert.equal(caps.rost_input,'6');
    assert.equal(caps.measure_rost_input,'Optisk 2');
    await listeners.rost_input('5');
    assert.equal(caps.measure_rost_input,'Optisk 1');
    assert.equal(caps.measure_rost_status,'Optisk 1 · 17 %');
    assert.equal(caps.measure_rost_volume,17);
    await listeners.onoff(false);
    assert.equal(caps.measure_rost_status,'Av');
    assert.equal(caps.measure_rost_input,'Av');
    await listeners.onoff(true);
    assert.equal(caps.measure_rost_input,'Optisk 1');
  });
  await t.test('Volum 59–60, sperre ved 60, reduksjon over grense og null',async()=>{
    state.v=59;
    assert.deepEqual(await client.write('v','u'),{v:60});
    await assert.rejects(client.write('v','u'),/Volumgrense/);
    await assert.rejects(client.write('v',61),/Volumgrense/);
    state.v=72;
    assert.deepEqual(await client.write('v','d'),{v:71});
    state.v=0;
    assert.deepEqual(await client.write('v','d'),{v:0});
  });
  await t.test('Justerbar volumgrense til 99',async()=>{
    config.limit=99;
    state.v=98;
    assert.deepEqual(await client.write('v','u'),{v:99});
    await assert.rejects(client.write('v','u'),/Volumgrense/);
    assert.throws(()=>validate({...config,limit:100}));
  });
});

test('Pairing validates addresses, reads power and only lists confirmed devices',async()=>{
  const Module=require('node:module');
  const original=Module._load;
  Module._load=function(id,...args){return id==='homey'?{Driver:class {}}:original.call(this,id,...args);};
  let Driver;
  try {Driver=require('../drivers/rost/driver');} finally {Module._load=original;}
  const driver=new Driver();
  driver.getDevices=()=>[{getSetting:()=> '10.0.0.2'}];
  driver.homey=fakeDiscovery({'rost-raop':[{address:'10.0.0.2',name:'Rost Stue'},{address:'10.0.0.3',name:'Röst'}]});
  const h={};
  await driver.onPair({setHandler:(k,fn)=>{h[k]=fn;}});
  const run=Rost.prototype.run;
  const commands=[];
  Rost.prototype.run=async function(fn){return fn(k=>{commands.push(k);return 1;});};
  try {
    assert.deepEqual(await h.list_devices(),[]);
    assert.deepEqual(await h.discover(),[{host:'10.0.0.2',paired:true},{host:'10.0.0.3',paired:false}]);
    await assert.rejects(h.address('invalid'));
    await assert.rejects(h.address('10.0.0.2'));
    await h.address(' 10.0.0.3 ');
    assert.equal((await h.list_devices())[0].settings.host,'10.0.0.3');
    assert.deepEqual(commands,['p']);
    Rost.prototype.run=async()=>{throw new Error('offline');};
    await assert.rejects(h.address('10.0.0.4'));
    assert.deepEqual(await h.list_devices(),[]);
  } finally { Rost.prototype.run=run; }
});

const {discover,description} = require('../lib/discovery');
function fakeDiscovery(data) {
  return {discovery:{getStrategy:id=>({getDiscoveryResults:()=>data[id]||{}})}};
}
test('Bonjour combines duplicate results and ignores unrelated speakers',async()=>{
  const data={'rost-raop':[{address:'10.0.0.4',fullname:'ABCD@Rost Stue._raop._tcp.local'},{address:'10.0.0.5',name:'Frost'},{address:'10.0.0.6',txt:{am:'Hegel H390'}}],
    'rost-airplay':[{address:'10.0.0.4',txt:{model:'Hegel Röst'}},{address:'10.0.0.7',txt:{model:'Roest'}}]};
  assert.deepEqual(await discover(fakeDiscovery(data)),[{host:'10.0.0.4'},{host:'10.0.0.7'}]);
});
test('SSDP uses metadata even for renamed devices and tolerates missing descriptions',async()=>{
  const results=[2,3,4].map(n=>({address:'10.0.0.'+n,headers:{location:'http://10.0.0.'+n+'/desc'}}));
  const found=await discover(fakeDiscovery({'rost-renderer':results}),async host=>{
    if(host==='10.0.0.3') throw new Error('offline');
    return host==='10.0.0.2'?'<manufacturer>Hegel Music Systems</manufacturer><modelName>Röst</modelName>':'<modelName>TV</modelName>';
  });
  assert.deepEqual(found,[{host:'10.0.0.2'}]);
});
test('SSDP rejects off-device locations, invalid protocols and non-local hosts',async()=>{
  for (const url of ['http://10.0.0.4/info','ftp://10.0.0.3/info','http://name@10.0.0.3/info'])
    await assert.rejects(description('10.0.0.3',url),/Invalid SSDP/);
  assert.deepEqual(await discover(fakeDiscovery({'rost-raop':[{address:'203.0.113.1',name:'Hegel Röst'}]})),[]);
});
