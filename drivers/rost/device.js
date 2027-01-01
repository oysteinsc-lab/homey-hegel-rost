'use strict';
const Homey = require('homey');
const {Rost, validate} = require('../../lib/rost');

const inputs = require('../../app.json').capabilities.rost_input.values;

module.exports = class RostDevice extends Homey.Device {
  async onInit() {
    this.stopped = false;
    this.failures = 0;
    this.queue = Promise.resolve();
    if (!this.getStoreValue('migratedLimit020')) {
      const limit = this.getSetting('limit');
      if (limit === 30 || limit > 99)
        await this.setSettings({limit:limit === 30 ? 60 : 99});
      await this.setStoreValue('migratedLimit020',true);
    }
    for (const id of ['measure_rost_status','measure_rost_input','measure_rost_volume']) {
      if (!this.hasCapability(id)) await this.addCapability(id);
    }
    const options = this.getCapabilityOptions('volume_set') || {};
    if (options.step !== 0.01)
      await this.setCapabilityOptions('volume_set',{...options,step:0.01});
    this.client = new Rost(() => this.getSettings());
    const bind = (id, key, convert) => this.registerCapabilityListener(id,
      value => this.send(key, convert(value)));
    bind('onoff','p',Number);
    bind('volume_mute','m',Number);
    bind('volume_set','v',v => Math.round(v*100));
    bind('volume_down','v',() => 'd');
    bind('volume_up','v',() => 'u');
    bind('rost_input','i',Number);
    this.schedule(50);
  }
  schedule(delay) {
    if (this.timer) this.homey.clearTimeout(this.timer);
    if (this.stopped) return;
    this.timer = this.homey.setTimeout(() => {
      this.timer = null;
      this.refresh().catch(e => this.error(e.message));
    }, delay);
  }
  transact(work, poll=false) {
    const task = this.queue.then(async () => {
      if (this.stopped) throw new Error('Enheten er stoppet');
      try {
        const state = await work();
        const fields = {p:['onoff',Boolean],m:['volume_mute',Boolean],
          v:['volume_set',n=>n/100],i:['rost_input',String]};
        for (const [key,n] of Object.entries(state)) {
          const [cap,convert] = fields[key];
          const value = convert(n);
          if (this.getCapabilityValue(cap) !== value)
            await this.setCapabilityValue(cap,value);
        }
        {
          const powered = this.getCapabilityValue('onoff');
          const source = inputs.find(item => item.id === this.getCapabilityValue('rost_input'));
          const label = this.homey.__(powered === false ? {no:'Av',en:'Off'} :
            source ? source.title : {no:'Ukjent',en:'Unknown'});
          const level = this.getCapabilityValue('volume_set');
          const percent = Number.isFinite(level) ? Math.round(100*level) : null;
          const muted = this.getCapabilityValue('volume_mute');
          const values = {
            measure_rost_input: label,
            measure_rost_status: !powered || percent === null ? label :
              label + ' · ' + percent + ' %' + (muted ? ' · Mute' : '')
          };
          if (percent !== null) values.measure_rost_volume = percent;
          for (const [id,value] of Object.entries(values)) {
            if (this.getCapabilityValue(id) !== value) await this.setCapabilityValue(id,value);
          }
        }
        this.failures = 0;
        if (!this.getAvailable()) await this.setAvailable();
        return true;
      } catch (err) {
        if (poll && ++this.failures >= 3) await this.setUnavailable(err.message);
        throw err;
      } finally {
        this.schedule(poll ? this.getSetting('interval')*1000 : 1000);
      }
    });
    this.queue = task.catch(() => {});
    return task;
  }
  refresh() { return this.transact(() => this.client.status(),true); }
  send(key,value) { return this.transact(() => this.client.write(key,value)); }
  selectInput(source) { return this.send('i',Number(source)); }
  async onSettings({newSettings,changedKeys}) {
    validate(newSettings);
    const choice = newSettings.display_class;
    if (changedKeys.includes('display_class') && ['amplifier','other','speaker'].includes(choice) &&
        this.getClass() !== choice) await this.setClass(choice);
    this.schedule(1000);
  }
  async onDeleted() { this.stopped = true; this.schedule(0); }
  async onUninit() { this.stopped = true; this.schedule(0); }
};
